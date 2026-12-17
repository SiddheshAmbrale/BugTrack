import { Link, useParams, useNavigate } from 'react-router-dom'
import { Field, Form, Load, Tag, useAuth, Empty } from '../../components/common'
import api, { useData } from '../../services/api'
import { labels } from './Report'
export function Timeline({ items }) {
  return items.length ? (
    items.map((a) => (
      <article key={a._id}>
        <b>{a.author.name}</b>{' '}
        {a.issue?.code && <Link to={'/issues/' + a.issue._id}>{a.issue.code}</Link>}
        <p>{a.message}</p>
        <small>{new Date(a.createdAt).toLocaleString()}</small>
      </article>
    ))
  ) : (
    <Empty />
  )
}
export function Details() {
  const { id } = useParams(),
    go = useNavigate(),
    { user, admin } = useAuth(),
    path = '/issues/' + id,
    state = useData(path),
    comments = useData(path + '/comments'),
    activity = useData(path + '/activity'),
    project = useData(admin && state.data && '/projects/' + state.data.project._id)
  const save = async (action, data) => {
    await api.patch(path + '/' + action, data)
    state.reload()
    activity.reload()
  }
  return (
    <Load state={state}>
      {(i) => {
        const next =
          {
            Assigned: ['In Progress'],
            Reopened: ['In Progress'],
            'In Progress': ['Resolved'],
            Resolved: ['Ready for Testing'],
            'Ready for Testing': ['Closed', 'Reopened'],
          }[i.status] || []
        const canMove =
          admin ||
          (i.status === 'Ready for Testing' ? user.role === 'Tester' : i.assignee?._id === user._id)
        return (
          <div className="detail">
            <div>
              <section>
                <div className="bar">
                  <Link to={'/projects/' + i.project._id}>
                    {i.project.name} / {i.code}
                  </Link>
                  <Tag value={i.status} />
                </div>
                <h2>{i.title}</h2>
                <Tag value={i.severity} /> <Tag value={i.priority} />
                <p>
                  Reported by {i.reporter.name} · {new Date(i.createdAt).toLocaleString()}
                </p>
                <small>Updated {new Date(i.updatedAt).toLocaleString()}</small>
                {Object.entries({ ...labels, resolution: 'Resolution notes' }).map(
                  ([k, label]) =>
                    i[k] && (
                      <article key={k}>
                        <b>{label}</b>
                        <p>{i[k]}</p>
                      </article>
                    ),
                )}
                {admin && (
                  <div className="bar">
                    <Link to="edit">Edit issue</Link>
                    <Form
                      danger
                      submit="Archive issue"
                      action={async () => {
                        await api.patch(path + '/archive', {})
                        go('/issues')
                      }}
                    />
                  </div>
                )}
              </section>
              <section>
                <h2>Comments</h2>
                <Form
                  submit="Add comment"
                  action={async (data, fd, f) => {
                    await api.post(path + '/comments', data)
                    f.reset()
                    comments.reload()
                    activity.reload()
                  }}
                >
                  <Field area label="Message" name="message" />
                </Form>
                <Load state={comments}>{(items) => <Timeline items={items} />}</Load>
              </section>
            </div>
            <div>
              <section>
                <h2>Workflow</h2>
                <p>Assigned to {i.assignee?.name || 'nobody'}</p>
                {admin && i.status !== 'Closed' && (
                  <Load state={project}>
                    {(p) => (
                      <Form submit="Assign" action={(data) => save('assign', data)}>
                        <Field
                          label="Developer"
                          name="assignee"
                          items={p.members.filter((u) => u.role === 'Developer')}
                        />
                      </Form>
                    )}
                  </Load>
                )}
                {canMove &&
                  next.map((status) => (
                    <Form
                      key={status}
                      submit={'Move to ' + status}
                      action={(data) => save('status', { ...data, status })}
                    >
                      {status === 'Resolved' && (
                        <Field name="resolution" label="Resolution notes" area />
                      )}
                      {status === 'Reopened' && (
                        <Field name="reason" label="Reopening reason" area />
                      )}
                    </Form>
                  ))}
              </section>
              <section id="history">
                <h2>Activity history</h2>
                <Load state={activity}>{(items) => <Timeline items={items} />}</Load>
              </section>
            </div>
          </div>
        )
      }}
    </Load>
  )
}
