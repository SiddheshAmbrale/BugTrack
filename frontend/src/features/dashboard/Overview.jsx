import { Link } from 'react-router-dom'
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { base, useData } from '../../services/api'
import { Load, useAuth } from '../../components/common'
import { Timeline } from '../issues/Details'
import { Table } from '../issues/List'
function Chart({ name, values }) {
  const data = Object.entries(values).map(([label, count]) => ({ label, count }))
  return (
    <section>
      <h2>{name}</h2>
      <ResponsiveContainer width="100%" height={Math.max(195, data.length * 30)}>
        <BarChart layout="vertical" data={data}>
          <CartesianGrid horizontal={false} stroke="#edf0f6" />
          <XAxis type="number" allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="label"
            width={name === 'Assignee' ? 145 : 112}
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <Tooltip />
          <Bar
            dataKey="count"
            fill={name === 'Severity' ? '#168878' : '#4265bd'}
            radius={[0, 4, 4, 0]}
            barSize={15}
          />
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}
export function Overview({ reports = false }) {
  const [project, setProject] = useState(''),
    projects = useData('/projects'),
    query = project ? '?project=' + project : '',
    state = useData((reports ? '/reports/issues' : '/dashboard/stats') + query),
    { report, user } = useAuth()
  return (
    <>
      <div className="bar">
        {reports ? (
          <>
            <select
              aria-label="Report project"
              value={project}
              onChange={(e) => setProject(e.target.value)}
            >
              <option value="">All projects</option>
              <Options items={projects.data || []} />
            </select>
            <a className="btn" href={base + '/reports/export' + query}>
              Export CSV
            </a>
          </>
        ) : (
          <>
            <span>Welcome back, {user.name}</span>
            {report && (
              <Link className="btn" to="/report">
                + Report bug
              </Link>
            )}
          </>
        )}
      </div>
      <Load state={state}>
        {(d) => (
          <>
            <div className="metrics">
              {Object.entries(
                reports
                  ? { Open: d.status.Open, Resolved: d.status.Resolved, Closed: d.status.Closed }
                  : {
                      Projects: d.projects,
                      'Total issues': d.total,
                      Open: d.status.Open,
                      'In progress': d.status['In Progress'],
                      'High priority': d.priority.High,
                      'Assigned to me': d.assigned,
                    },
              ).map(([k, v]) => (
                <section key={k}>
                  {k}
                  <strong>{v}</strong>
                </section>
              ))}
            </div>
            <div className="split">
              <Chart name="Status" values={d.status} />
              <Chart name="Severity" values={d.severity} />
              {reports && (
                <>
                  <Chart name="Priority" values={d.priority} />
                  <Chart name="Project" values={d.project} />
                  <Chart name="Assignee" values={d.assignee} />
                </>
              )}
            </div>
            {!reports && (
              <>
                <section>
                  <div className="bar">
                    <h2>Recent issues</h2>
                    <Link to="/issues">View all →</Link>
                  </div>
                  <Table compact rows={d.recent} />
                </section>
                <section>
                  <h2>Recent activity</h2>
                  <Timeline items={d.activity} />
                </section>
              </>
            )}
          </>
        )}
      </Load>
    </>
  )
}
import { useState } from 'react'
import { Options } from '../../components/common'
