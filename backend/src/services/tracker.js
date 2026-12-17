import { Project, Issue, Activity, User, Counter, Comment } from '../models/index.js'
import { check, id, filters, search, long } from '../validators/index.js'
export const scope = (u) => ({
  status: { $ne: 'Archived' },
  ...(u.role === 'Admin' ? {} : { members: u._id }),
})
export async function access(u, key) {
  const p = await Project.findOne({ ...scope(u), _id: id.parse(key) })
  check(p, 404, 'Project unavailable')
  return p
}
export async function validateMembers(ids, p) {
  check(
    new Set(ids).size === ids.length &&
      (await User.countDocuments({ _id: { $in: ids } })) === ids.length,
    400,
    'Invalid members',
  )
  if (p)
    check(
      !(await Issue.exists({
        project: p.id,
        archived: false,
        assignee: { $exists: true, $nin: ids },
      })),
      409,
      'Reassign active issues before removing a developer',
    )
}
export async function lookup(u, key) {
  const i = await Issue.findOne({ _id: id.parse(key), archived: false })
  check(i, 404, 'Issue unavailable')
  return { i, p: await access(u, i.project.toString()) }
}
export async function record(i, u, message) {
  await i.save()
  await Activity.create({ issue: i.id, author: u.id, message })
  return i
}
export async function create(u, fields) {
  const p = await access(u, fields.project)
  const counter = await Counter.findByIdAndUpdate(
    p.key,
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' },
  )
  return record(
    new Issue({
      ...fields,
      code: p.key + '-' + String(counter.value).padStart(3, '0'),
      reporter: u.id,
    }),
    u,
    'Reported issue',
  )
}
export const transitions = {
  Assigned: ['In Progress'],
  'In Progress': ['Resolved'],
  Resolved: ['Ready for Testing'],
  'Ready for Testing': ['Closed', 'Reopened'],
  Reopened: ['In Progress'],
}
export function transition(i, u, { status, reason, resolution }) {
  check(transitions[i.status]?.includes(status), 400, 'Invalid status transition')
  const verification = i.status === 'Ready for Testing'
  check(
    u.role === 'Admin' ||
      (verification ? u.role === 'Tester' : u.role === 'Developer' && i.assignee?.equals(u._id)),
    403,
    'Not authorized for this step',
  )
  let detail = ''
  if (status === 'Resolved') {
    i.resolution = long.parse(resolution)
    detail = ': ' + i.resolution
  }
  if (status === 'Reopened') detail = ': ' + long.parse(reason)
  const message = i.status + ' → ' + status + detail
  i.status = status
  return record(i, u, message)
}
export async function assign(i, p, u, key) {
  const dev = await User.findOne({ _id: id.parse(key), role: 'Developer' })
  check(
    dev && p.members.some((m) => m.equals(dev._id)) && i.status !== 'Closed',
    400,
    'Choose a project developer on an active issue',
  )
  i.assignee = dev.id
  if (i.status === 'Open') i.status = 'Assigned'
  return record(i, u, 'Assigned to ' + dev.name + ' · ' + i.status)
}
export async function comment(i, u, message) {
  const data = await Comment.create({ issue: i.id, author: u.id, message })
  await Activity.create({ issue: i.id, author: u.id, message: 'Added a comment' })
  return data
}
export async function query(u, input) {
  const {
    q,
    mine,
    page = 1,
    limit = 10,
    sort = 'updatedAt',
    project,
    ...values
  } = filters.parse(input)
  const ids = await Project.distinct('_id', { ...scope(u), ...(project ? { _id: project } : {}) })
  const where = { ...values, archived: false, project: { $in: ids } }
  if (q) where.$or = [{ code: search(q) }, { title: search(q) }]
  if (mine === 'assigned') where.$and = [{ assignee: u.id }]
  if (mine === 'reported') where.reporter = u.id
  if (['pending', 'recent'].includes(mine))
    where.$and = [{ $or: [{ reporter: u.id }, { assignee: u.id }] }]
  if (mine === 'pending') where.$and.push({ status: { $ne: 'Closed' } })
  return { where, page, limit, sort, ids }
}
export const populate = (q) =>
  q.populate([
    { path: 'assignee reporter', select: 'name' },
    { path: 'project', select: 'name key' },
  ])
