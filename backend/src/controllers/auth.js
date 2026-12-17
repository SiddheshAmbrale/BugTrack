import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { rateLimit } from 'express-rate-limit'
import { User } from '../models/index.js'
import { login, registration, password, check, short, id, pick } from '../validators/index.js'
import { session, authenticate, allow } from '../middleware/auth.js'
export const auth = Router()
export const send = (res, data, status = 200) => res.status(status).json({ success: true, data })
const throttle = rateLimit({
  windowMs: 600000,
  limit: 40,
  message: { success: false, message: 'Too many attempts' },
})
const profile = ({ _id, name, email, role }) => ({ _id, name, email, role })
auth.post('/auth/register', throttle, async (req, res) => {
  const { password, ...fields } = registration.parse(req.body)
  const user = await User.create({ ...fields, passwordHash: await bcrypt.hash(password, 12) })
  session(res, user)
  send(res, profile(user), 201)
})
auth.post('/auth/login', throttle, async (req, res) => {
  const { email, password } = login.parse(req.body)
  const user = await User.findOne({ email }).select('+passwordHash +session')
  check(
    user && (await bcrypt.compare(password, user.passwordHash)),
    401,
    'Incorrect email or password',
  )
  session(res, user)
  send(res, profile(user))
})
auth.post('/auth/logout', (req, res) => {
  session(res)
  send(res, null)
})
auth.use(authenticate)
auth.get('/auth/me', (req, res) => send(res, profile(req.user)))
auth.patch('/auth/password', throttle, async (req, res) => {
  const data = password.parse(req.body),
    u = await User.findById(req.user.id).select('+passwordHash +session')
  check(await bcrypt.compare(data.current, u.passwordHash), 400, 'Incorrect current password')
  u.passwordHash = await bcrypt.hash(data.password, 12)
  u.session++
  await u.save()
  session(res, u)
  send(res, null)
})
auth.patch('/users/me', async (req, res) => {
  req.user.name = pick({ name: short }, req.body).name
  await req.user.save()
  send(res, profile(req.user))
})
auth.get('/users', allow('Admin'), async (req, res) =>
  send(res, await User.find().sort({ name: 1 })),
)
auth.get('/users/:id', allow('Admin'), async (req, res) => {
  const user = await User.findById(id.parse(req.params.id))
  check(user, 404, 'User not found')
  send(res, user)
})
