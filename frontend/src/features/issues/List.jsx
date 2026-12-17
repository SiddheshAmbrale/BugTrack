import { Link, useSearchParams } from 'react-router-dom'
import {
  useAuth,
  Empty,
  Load,
  Options,
  Tag,
  date,
  statuses,
  severities,
  priorities,
} from '../../components/common'
import { useData } from '../../services/api'
export function Table({ rows, compact = false }) {
  if (!rows.length) return <Empty>No issues found</Empty>
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Title</th>
            {!compact && (
              <>
                <th>Project</th>
                <th>Severity</th>
              </>
            )}
            <th>Priority</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i._id}>
              <td>
                <Link to={'/issues/' + i._id}>{i.code}</Link>
              </td>
              <td>
                <Link className="title" to={'/issues/' + i._id}>
                  {i.title}
                </Link>
              </td>
              {!compact && (
                <>
                  <td>{i.project.key}</td>
                  <td>
                    <Tag value={i.severity} />
                  </td>
                </>
              )}
              <td>
                <Tag value={i.priority} />
              </td>
              <td>
                <Tag value={i.status} />
              </td>
              <td>{i.assignee?.name || 'Unassigned'}</td>
              <td>{date(i.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export function List({ mine = false }) {
  const [params, set] = useSearchParams(),
    projects = useData('/projects'),
    { report } = useAuth()
  const query = new URLSearchParams(params)
  if (mine && !query.has('mine')) query.set('mine', 'assigned')
  const state = useData('/issues?' + query),
    page = Number(query.get('page') || 1)
  const people = [
    ...new Map(
      (projects.data || [])
        .flatMap((p) => p.members)
        .filter((u) => u.role === 'Developer')
        .map((u) => [u._id, u]),
    ).values(),
  ]
  function change(name, value) {
    const next = new URLSearchParams(query)
    next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    set(next, { replace: true })
  }
  return (
    <section>
      <div className="filters">
        {mine && (
          <select
            aria-label="My work"
            value={query.get('mine')}
            onChange={(e) => change('mine', e.target.value)}
          >
            {['assigned', 'reported', 'pending', 'recent'].map((x) => (
              <option key={x} value={x}>
                {x[0].toUpperCase() + x.slice(1)}
              </option>
            ))}
          </select>
        )}
        <input
          aria-label="Search issues"
          placeholder="Search ID or title…"
          value={query.get('q') || ''}
          onChange={(e) => change('q', e.target.value)}
        />
        {Object.entries({
          project: projects.data || [],
          status: statuses,
          severity: severities,
          priority: priorities,
          assignee: people,
        }).map(([k, items]) => (
          <select
            key={k}
            aria-label={k}
            value={query.get(k) || ''}
            onChange={(e) => change(k, e.target.value)}
          >
            <option value="">Any {k}</option>
            <Options items={items} />
          </select>
        ))}
        <select
          aria-label="Sort"
          value={query.get('sort') || 'updatedAt'}
          onChange={(e) => change('sort', e.target.value)}
        >
          <option value="updatedAt">Last updated</option>
          <option value="createdAt">Newest first</option>
        </select>
        <button className="ghost" onClick={() => set({})}>
          Clear filters
        </button>
        {report && <Link to="/report">+ Report bug</Link>}
      </div>
      <Load state={state}>
        {({ items, total }) => (
          <>
            <Table rows={items} />
            <div className="bar">
              <small>
                {total} issues · Page {page}
              </small>
              <div>
                <button disabled={page <= 1} onClick={() => change('page', page - 1)}>
                  Previous
                </button>{' '}
                <button disabled={page * 10 >= total} onClick={() => change('page', page + 1)}>
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </Load>
    </section>
  )
}
