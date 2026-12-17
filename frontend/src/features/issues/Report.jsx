import { useParams, useNavigate } from 'react-router-dom'
import api, { useData } from '../../services/api'
import { Field, Form, Load, Empty, severities, priorities } from '../../components/common'
export const labels = {
  module: 'Module or feature',
  description: 'Description',
  steps: 'Steps to reproduce',
  expected: 'Expected result',
  actual: 'Actual result',
  environment: 'Environment',
  device: 'Browser or device',
  evidence: 'Evidence reference (optional)',
}
export function Report() {
  const { id } = useParams(),
    go = useNavigate(),
    state = useData(id ? '/issues/' + id : '/projects')
  return (
    <section>
      <Load state={state}>
        {(data) => {
          if (!id && !data.length) return <Empty>Join a project before reporting an issue.</Empty>
          const item = id ? data : {}
          return (
            <Form
              styleName="grid"
              submit={id ? 'Save changes' : 'Submit bug'}
              action={async (fields) => {
                const issue = id
                  ? await api.patch('/issues/' + id, fields)
                  : await api.post('/issues', fields)
                go('/issues/' + issue._id)
              }}
            >
              {!id && <Field label="Project" name="project" items={data} />}
              <Field label="Bug title" name="title" value={item.title} />
              <Field
                label="Severity"
                name="severity"
                items={severities}
                value={item.severity}
                help="How much does the bug affect users?"
              />
              <Field
                label="Priority"
                name="priority"
                items={priorities}
                value={item.priority}
                help="How soon should the team fix it?"
              />
              {Object.entries(labels).map(([k, label]) => (
                <Field
                  key={k}
                  label={label}
                  name={k}
                  optional={k === 'evidence'}
                  area={['description', 'steps', 'expected', 'actual'].includes(k)}
                  value={item[k]}
                />
              ))}
            </Form>
          )
        }}
      </Load>
    </section>
  )
}
