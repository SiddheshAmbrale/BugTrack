import { Router } from 'express'
import { z } from 'zod'
import { auth, send } from '../controllers/auth.js'
import { allow } from '../middleware/auth.js'
import { Project, Issue, Activity, Comment, statuses } from '../models/index.js'
import * as v from '../validators/index.js'
import * as t from '../services/tracker.js'
import { stats, csv } from '../services/reports.js'
export const api = Router()
api.use(auth)
const admin = allow('Admin')
api.get('/projects', async ({ user, query }, res) => {
  const where = t.scope(user)
  if (query.q) where.$or = [{ name: v.search(query.q) }, { key: v.search(query.q) }]
  send(res, await Project.find(where).populate('members owner', 'name role').sort({ name: 1 }))
})
api.get('/projects/:id', async ({ user, params }, res) =>
  send(res, await (await t.access(user, params.id)).populate('members owner', 'name role')),
)
api.post('/projects', admin, async ({ body, user }, res) => {
  const data = v.project.parse(body)
  await t.validateMembers(data.members || [])
  send(res, await Project.create({ ...data, owner: user.id }), 201)
})
for (const action of ['', '/members', '/archive'])
  api.patch('/projects/:id' + action, admin, async ({ body, user, params }, res) => {
    const p = await t.access(user, params.id)
    const data =
      action === '/archive'
        ? { status: 'Archived' }
        : action === '/members'
          ? v.pick({ members: v.members }, body)
          : v.project.omit({ key: true }).partial().parse(body)
    if (data.members) await t.validateMembers(data.members, p)
    Object.assign(p, data)
    send(res, await p.save())
  })
api.get('/issues', async ({ user, query }, res) => {
  const { where, page, limit, sort } = await t.query(user, query)
  send(res, {
    total: await Issue.countDocuments(where),
    items: await t.populate(
      Issue.find(where)
        .sort({ [sort]: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ),
  })
})
api.post('/issues', allow('Tester', 'Admin'), async ({ body, user }, res) =>
  send(res, await t.create(user, v.issue.parse(body)), 201),
)
api.use('/issues/:id', async (req, res, next) => {
  Object.assign(res.locals, await t.lookup(req.user, req.params.id))
  next()
})
api.get('/issues/:id', async (req, res) => send(res, await t.populate(res.locals.i)))
api.patch('/issues/:id', admin, async ({ body, user }, res) => {
  const { i } = res.locals,
    data = v.issue.omit({ project: true }).partial().parse(body)
  const fields = Object.keys(data).filter((k) => i[k] !== data[k])
  v.check(fields.length, 400, 'No changes')
  const message = fields
    .map((k) => (['priority', 'severity'].includes(k) ? k + ': ' + i[k] + ' → ' + data[k] : k))
    .join(', ')
  Object.assign(i, data)
  send(res, await t.record(i, user, 'Updated ' + message))
})
api.patch('/issues/:id/assign', admin, async ({ body, user }, res) =>
  send(
    res,
    await t.assign(res.locals.i, res.locals.p, user, v.pick({ assignee: v.id }, body).assignee),
  ),
)
api.patch('/issues/:id/status', async ({ body, user }, res) =>
  send(
    res,
    await t.transition(
      res.locals.i,
      user,
      v.pick(
        { status: z.enum(statuses), reason: v.long.optional(), resolution: v.long.optional() },
        body,
      ),
    ),
  ),
)
api.patch('/issues/:id/archive', admin, async ({ user }, res) => {
  const { i } = res.locals
  i.archived = true
  send(res, await t.record(i, user, 'Archived'))
})
for (const [path, model] of [
  ['activity', Activity],
  ['comments', Comment],
])
  api.get('/issues/:id/' + path, async (req, res) =>
    send(
      res,
      await model
        .find({ issue: res.locals.i.id })
        .sort({ createdAt: -1 })
        .populate('author', 'name'),
    ),
  )
api.post('/issues/:id/comments', async ({ user, body }, res) =>
  send(res, await t.comment(res.locals.i, user, v.pick({ message: v.long }, body).message), 201),
)
api.get(['/dashboard/stats', '/reports/issues'], async ({ user, query }, res) =>
  send(res, await stats(user, query)),
)
api.get('/reports/export', async ({ user, query }, res) =>
  res.attachment('issues.csv').send(await csv(user, query)),
)
