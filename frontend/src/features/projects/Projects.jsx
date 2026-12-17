import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Folder, ArrowUpRight } from 'lucide-react'
import { useAuth, Form, Field, Load, Empty, Tag, date } from '../../components/common'
import api, { useData } from '../../services/api'
export function Projects() {
  const [q, set] = useState(''),
    state = useData('/projects' + (q.trim() ? '?q=' + encodeURIComponent(q) : '')),
    { admin } = useAuth()
  return (
    <>
      <div className="bar">
        <input
          aria-label="Search projects"
          placeholder="Search projects…"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        {admin && (
          <Link className="btn" to="/projects/new">
            + New project
          </Link>
        )}
      </div>
      <Load state={state}>
        {(rows) =>
          rows.length ? (
            <div className="cards">
              {rows.map((p) => (
                <Link key={p._id} to={'/projects/' + p._id}>
                  <section>
                    <div className="bar">
                      <Folder />
                      <Tag value={p.status} />
                    </div>
                    <small>{p.key}</small>
                    <h2>
                      {p.name} <ArrowUpRight size={16} />
                    </h2>
                    <p>{p.description}</p>
                    <small>
                      {p.members.length} members · {date(p.createdAt)}
                    </small>
                  </section>
                </Link>
              ))}
            </div>
          ) : (
            <Empty>No matching projects. Ask an admin for membership.</Empty>
          )
        }
      </Load>
    </>
  )
}
export function Project({ edit = false }) {
  const { id } = useParams(),
    go = useNavigate(),
    { admin } = useAuth(),
    p = useData(id && '/projects/' + id),
    users = useData(edit && '/users'),
    stats = useData(!edit && '/dashboard/stats?project=' + id)
  function render(project) {
    if (edit)
      return (
        <section>
          <Load state={users}>
            {(people) => (
              <Form
                submit="Save project"
                action={async (data, fd) => {
                  data.members = fd.getAll('members')
                  const result = id
                    ? await api.patch('/projects/' + id, data)
                    : await api.post('/projects', data)
                  go('/projects/' + result._id)
                }}
              >
                <Field label="Project name" name="name" value={project.name} />
                {!id && (
                  <Field
                    label="Project key"
                    name="key"
                    pattern="[A-Z][A-Z0-9]{1,9}"
                    help="2–10 uppercase letters or digits, starting with a letter"
                  />
                )}
                <Field
                  label="Description"
                  name="description"
                  area
                  optional
                  value={project.description}
                />
                <Field
                  label="Status"
                  name="status"
                  items={['Active', 'On Hold', 'Completed']}
                  value={project.status || 'Active'}
                />
                <fieldset>
                  <legend>Members</legend>
                  {people
                    .filter((u) => u.role !== 'Admin')
                    .map((u) => (
                      <label className="check" key={u._id}>
                        <input
                          type="checkbox"
                          name="members"
                          value={u._id}
                          defaultChecked={project.members?.some((m) => m._id === u._id)}
                        />
                        {u.name} · {u.role}
                      </label>
                    ))}
                </fieldset>
              </Form>
            )}
          </Load>
        </section>
      )
    return (
      <section>
        <div className="bar">
          <h2>
            {project.key} · {project.name}
          </h2>
          <Tag value={project.status} />
        </div>
        <p>{project.description}</p>
        <p>Owner · {project.owner.name}</p>
        <p>Members · {project.members.map((m) => m.name).join(', ') || 'None'}</p>
        <Load state={stats}>
          {(data) => (
            <div className="metrics">
              {Object.entries(data.status).map(([k, n]) => (
                <section key={k}>
                  {k}
                  <strong>{n}</strong>
                </section>
              ))}
            </div>
          )}
        </Load>
        <div className="bar">
          <Link to={'/issues?project=' + id}>View issues →</Link>
          {admin && (
            <>
              <Link to="edit">Edit project & members</Link>
              <Form
                danger
                submit="Archive project"
                action={async () => {
                  await api.patch('/projects/' + id + '/archive', {})
                  go('/projects')
                }}
              />
            </>
          )}
        </div>
      </section>
    )
  }
  return id ? <Load state={p}>{render}</Load> : render({})
}
export function Team() {
  const state = useData('/users')
  return (
    <section>
      <p>Manage membership from each project's edit screen.</p>
      <Load state={state}>
        {(rows) =>
          rows.map((u) => (
            <div className="row" key={u._id}>
              <strong>{u.name}</strong>
              <span>{u.email}</span>
              <Tag value={u.role} />
            </div>
          ))
        }
      </Load>
    </section>
  )
}
