import { Issue, Activity, Project, statuses, priorities, severities } from '../models/index.js'
import { query, populate } from './tracker.js'
export async function stats(u, input) {
  const { where, ids } = await query(u, input)
  const items = await populate(
    Issue.find(where)
      .sort({ updatedAt: -1 })
      .select('status severity priority assignee reporter project title code updatedAt'),
  ).lean()
  const activity = await Activity.find({ issue: { $in: items.map((x) => x._id) } })
    .sort({ createdAt: -1 })
    .limit(8)
    .populate('author', 'name')
    .populate('issue', 'code')
  function counts(keys, get) {
    const map = new Map(keys.map((k) => [k, 0]))
    for (const item of items) {
      const k = get(item)
      map.set(k, (map.get(k) || 0) + 1)
    }
    return Object.fromEntries(map)
  }
  return {
    total: items.length,
    projects: ids.length,
    assigned: items.filter((i) => String(i.assignee?._id) === u.id).length,
    status: counts(statuses, (i) => i.status),
    severity: counts(severities, (i) => i.severity),
    priority: counts(priorities, (i) => i.priority),
    project: counts(
      (await Project.find({ _id: { $in: ids } })).map((p) => p.key),
      (i) => i.project.key,
    ),
    assignee: counts([], (i) =>
      i.assignee ? i.assignee.name + ' · ' + String(i.assignee._id).slice(-6) : 'Unassigned',
    ),
    recent: items.slice(0, 6),
    activity,
  }
}
export async function csv(u, input) {
  const { where } = await query(u, input)
  const rows = await populate(Issue.find(where))
  function quote(value) {
    const s = String(value ?? '')
    return '"' + (/^\s*[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
  }
  return [
    'ID,Title,Project,Status,Priority,Severity,Assignee',
    ...rows.map((i) =>
      [i.code, i.title, i.project.name, i.status, i.priority, i.severity, i.assignee?.name]
        .map(quote)
        .join(','),
    ),
  ].join('\r\n')
}
