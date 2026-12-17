import { test, after, before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import mongoose from 'mongoose'
import crypto from 'node:crypto'
Object.assign(process.env, {
  NODE_ENV: 'test',
  PORT: '5000',
  CLIENT_URL: 'http://localhost:5173',
  JWT_SECRET: crypto.randomBytes(32).toString('hex'),
  JWT_EXPIRES_IN: '1h',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/bugtrack_test',
})
const { app } = await import('../src/app.js')
const { User, Issue, Project, Activity, Counter, Comment } = await import('../src/models/index.js')
const key = 'T' + crypto.randomBytes(4).toString('hex').toUpperCase()
const accounts = [],
  agents = Array.from({ length: 4 }, () => request.agent(app))
const call = (n, method, path, body) =>
  agents[n][method]('/api/v1/' + path)
    .set('Origin', process.env.CLIENT_URL)
    .send(body)
const post = (n, path, body) => call(n, 'post', path, body),
  patch = (n, path, body) => call(n, 'patch', path, body),
  get = (n, path) => call(n, 'get', path)
let project, path, issue
before(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 4000 })
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
})
after(async () => {
  if (mongoose.connection.name === 'bugtrack_test' && mongoose.connection.host === '127.0.0.1') {
    const ids = await Issue.distinct('_id', { project })
    if (project) {
      for (const m of [Comment, Activity]) await m.deleteMany({ issue: { $in: ids } })
      await Issue.deleteMany({ project })
      await Project.deleteOne({ _id: project })
      await Counter.deleteOne({ _id: key })
    }
    await User.deleteMany({ _id: { $in: accounts } })
  }
  await mongoose.disconnect()
})
test('authentication, registration and roles', async () => {
  await get(0, 'projects').expect(401)
  for (const n of [0, 1, 2, 3]) {
    const data = {
      email: key + n + '@example.test',
      name: 'QA ' + n,
      password: 'samplepass',
      role: n === 2 ? 'Developer' : 'Tester',
    }
    await post(n, 'auth/register', { ...data, role: 'Admin' }).expect(400)
    const r = await post(n, 'auth/register', data).expect(201)
    accounts.push(r.body.data._id)
    assert(!r.text.includes('passwordHash'))
    if (!n) {
      await post(n, 'auth/register', data).expect(409)
      await User.updateOne({ _id: accounts[0] }, { role: 'Admin' })
      await post(n, 'auth/login', { email: data.email, password: 'wrongpass' }).expect(401)
      await post(n, 'auth/login', { email: data.email, password: data.password }).expect(200)
    }
  }
})
test('project membership and duplicates', async () => {
  const data = { name: key, key, members: accounts.slice(1, 3) }
  await post(1, 'projects', data).expect(403)
  project = (await post(0, 'projects', data).expect(201)).body.data._id
  await post(0, 'projects', data).expect(409)
  await get(3, 'projects/' + project).expect(404)
  await get(1, 'projects/bad').expect(400)
})
test('validation, parallel issue creation and isolation', async () => {
  const fields = {
    project,
    title: '=sample, "test"',
    module: key,
    steps: key,
    expected: key,
    actual: key,
    environment: key,
    description: key,
    device: key,
    severity: 'Major',
    priority: 'High',
  }
  for (const change of [{ steps: '' }, { severity: 'bad' }, { priority: 'bad' }])
    await post(1, 'issues', { ...fields, ...change }).expect(400)
  await post(3, 'issues', fields).expect(404)
  const results = await Promise.all([1, 2].map(() => post(1, 'issues', fields).expect(201)))
  issue = results[0].body.data
  path = 'issues/' + issue._id
  assert.notEqual(issue.code, results[1].body.data.code)
  await get(1, path).expect(200)
  await get(3, path).expect(404)
})
test('assignment, resolution, reopening and verification', async () => {
  await patch(0, path + '/assign', { assignee: accounts[1] }).expect(400)
  await patch(0, path + '/assign', { assignee: accounts[2] }).expect(200)
  const move = (n, status, extra = {}) => patch(n, path + '/status', { status, ...extra })
  await move(2, 'Closed').expect(400)
  await move(1, 'In Progress').expect(403)
  for (const end of ['Reopened', 'Closed']) {
    await move(2, 'In Progress').expect(200)
    await move(2, 'Resolved').expect(400)
    await move(2, 'Resolved', { resolution: 'fixed' }).expect(200)
    await move(2, 'Ready for Testing').expect(200)
    await move(2, 'Reopened', { reason: 'bad' }).expect(403)
    await move(1, 'Reopened').expect(400)
    await move(1, end, { reason: 'retry' }).expect(200)
  }
  await post(2, path + '/comments', { message: 'checked' }).expect(201)
  assert.equal((await get(1, path + '/comments')).body.data.length, 1)
  assert((await get(1, path + '/activity')).body.data.length >= 11)
})
test('reports, paging, search and archives', async () => {
  const query = '?project=' + project
  const r = await get(
    1,
    'issues' + query + '&q=sample&limit=1&page=2&severity=Major&priority=High',
  ).expect(200)
  assert.equal(r.body.data.total, 2)
  assert.equal(r.body.data.items.length, 1)
  assert.equal((await get(1, 'dashboard/stats' + query)).body.data.status.Closed, 1)
  assert((await get(1, 'reports/export' + query)).text.includes("'=sample"))
  await patch(0, path + '/archive', {}).expect(200)
  await get(1, path).expect(404)
  await patch(0, 'projects/' + project + '/archive', {}).expect(200)
  assert.equal((await get(1, 'issues' + query)).body.data.total, 0)
})
test('origin, invalid sessions, profile, password rotation and logout', async () => {
  await request(app).post('/api/v1/auth/logout').expect(403)
  await request(app).get('/api/v1/auth/me').set('Cookie', 'session=invalid').expect(401)
  await patch(1, 'users/me', { role: 'Admin' }).expect(400)
  await patch(1, 'users/me', { name: 'Updated' }).expect(200)
  await patch(1, 'auth/password', { current: 'wrongpass', password: 'nextsample' }).expect(400)
  await patch(1, 'auth/password', { current: 'samplepass', password: 'nextsample' }).expect(200)
  await get(1, 'auth/me').expect(200)
  await post(1, 'auth/logout', {}).expect(200)
  await get(1, 'auth/me').expect(401)
})
