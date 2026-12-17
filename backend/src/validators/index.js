import { z } from 'zod'
import { statuses, priorities, severities, states } from '../models/index.js'
export const id = z.string().regex(/^[a-f0-9]{24}$/),
  short = z.string().trim().min(1).max(160),
  long = z.string().trim().min(1).max(5000)
const pass = z
  .string()
  .min(8)
  .refine((s) => Buffer.byteLength(s) <= 72, 'Maximum 72 bytes')
export const login = z.strictObject({ email: z.email().max(254).toLowerCase(), password: pass }),
  registration = login.extend({ name: short, role: z.enum(['Tester', 'Developer']) }),
  password = z.strictObject({ current: pass, password: pass })
export const members = z.array(id).max(500),
  project = z.strictObject({
    name: short,
    key: z.string().regex(/^[A-Z][A-Z0-9]{1,9}$/),
    description: z.string().max(5000).optional(),
    members: members.optional(),
    status: z.enum(states.slice(0, 3)).optional(),
  })
export const issue = z.strictObject({
  project: id,
  title: short,
  module: short,
  description: long,
  steps: long,
  expected: long,
  actual: long,
  environment: short,
  device: short,
  evidence: z.string().max(500).optional(),
  severity: z.enum(severities),
  priority: z.enum(priorities),
})
export const filters = z
  .strictObject({
    project: id,
    assignee: id,
    q: short,
    status: z.enum(statuses),
    priority: z.enum(priorities),
    severity: z.enum(severities),
    mine: z.enum(['assigned', 'reported', 'pending', 'recent']),
    sort: z.enum(['createdAt', 'updatedAt']),
    page: z.coerce.number().int().positive().max(100000),
    limit: z.coerce.number().int().min(1).max(100),
  })
  .partial()
export function check(ok, status = 400, message = 'Invalid request') {
  if (!ok) throw Object.assign(new Error(message), { status })
}
export const pick = (schema, body) => z.strictObject(schema).parse(body)
export const search = (value) =>
  new RegExp(short.parse(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
