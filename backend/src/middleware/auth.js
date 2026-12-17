import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/index.js'
import { check } from '../validators/index.js'
const options = {
  httpOnly: true,
  sameSite: 'strict',
  secure: env.NODE_ENV === 'production',
  path: '/',
}
export function session(res, user) {
  if (!user) return res.clearCookie('session', options)
  res.cookie(
    'session',
    jwt.sign({ sub: user.id, v: user.session }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN }),
    options,
  )
}
export async function authenticate(req, res, next) {
  let token
  try {
    token = jwt.verify(req.cookies.session, env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    return next(Object.assign(new Error('Sign in again'), { status: 401 }))
  }
  req.user = await User.findOne({ _id: token.sub, session: token.v })
  check(req.user, 401, 'Session expired')
  next()
}
export const allow =
  (...roles) =>
  (req, res, next) => {
    check(roles.includes(req.user.role), 403, 'Insufficient permissions')
    next()
  }
