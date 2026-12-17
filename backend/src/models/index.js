import mongoose from 'mongoose'
const { Schema } = mongoose
export const statuses = [
    'Open',
    'Assigned',
    'In Progress',
    'Resolved',
    'Ready for Testing',
    'Closed',
    'Reopened',
  ],
  priorities = ['Urgent', 'High', 'Medium', 'Low'],
  severities = ['Critical', 'Major', 'Minor', 'Trivial'],
  states = ['Active', 'On Hold', 'Completed', 'Archived']
const text = { type: String, required: true, trim: true },
  choice = (values) => ({ ...text, enum: values, default: values[0] }),
  ref = (model, required = true) => ({ type: Schema.Types.ObjectId, ref: model, required })
function model(name, fields, index) {
  const schema = new Schema(fields, { timestamps: true, optimisticConcurrency: true })
  if (index) schema.index(index)
  return mongoose.model(name, schema)
}
export const User = model('User', {
  name: text,
  email: { ...text, unique: true, lowercase: true },
  passwordHash: { ...text, select: false },
  role: choice(['Tester', 'Developer', 'Admin']),
  session: { type: Number, default: 0, select: false },
})
export const Project = model(
  'Project',
  {
    name: text,
    key: { ...text, unique: true, match: /^[A-Z][A-Z0-9]{1,9}$/ },
    description: String,
    status: choice(states),
    owner: ref('User'),
    members: [ref('User')],
  },
  { members: 1 },
)
export const Issue = model(
  'Issue',
  {
    code: { ...text, unique: true },
    project: ref('Project'),
    title: text,
    module: text,
    description: text,
    steps: text,
    expected: text,
    actual: text,
    environment: text,
    device: text,
    evidence: String,
    priority: choice(priorities),
    severity: choice(severities),
    status: choice(statuses),
    reporter: ref('User'),
    assignee: ref('User', false),
    resolution: String,
    archived: { type: Boolean, default: false },
  },
  { project: 1, archived: 1, updatedAt: -1 },
)
const event = { issue: ref('Issue'), author: ref('User'), message: text }
export const Comment = model('Comment', event, { issue: 1, createdAt: 1 }),
  Activity = model('Activity', event, { issue: 1, createdAt: -1 }),
  Counter = model('Counter', { _id: String, value: Number })
