import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { env } from '../backend/src/config/env.js'
import { User, Project, priorities, severities } from '../backend/src/models/index.js'
import { create, assign, transition, comment } from '../backend/src/services/tracker.js'
if (
  env.NODE_ENV !== 'development' ||
  env.MONGODB_URI !== 'mongodb://127.0.0.1:27017/bugtrack' ||
  !(process.env.DEMO_PASSWORD?.length >= 12)
)
  throw Error('Requires local development and DEMO_PASSWORD of 12+ characters')
await mongoose.connect(env.MONGODB_URI)
try {
  const users = []
  for (const [name, role, alias] of [
    ['Avery Park', 'Admin', 'admin'],
    ['Kai Lee', 'Developer', 'dev'],
    ['Lina Shah', 'Developer', 'dev2'],
    ['Jules Reed', 'Tester', 'tester'],
    ['Maya Ellis', 'Tester', 'tester2'],
  ]) {
    const email = alias + '@example.test'
    if (await User.exists({ email }))
      throw Error('Demo account already exists. Stopping without deleting data.')
    users.push(
      await User.create({
        name,
        email,
        role,
        passwordHash: await bcrypt.hash(process.env.DEMO_PASSWORD, 12),
      }),
    )
  }
  const [admin, d1, d2, t1, t2] = users
  for (const [key, name, feature] of [
    ['WEB', 'E-commerce Web Portal', 'product'],
    ['HR', 'Employee Management', 'employee'],
    ['SUP', 'Customer Support Dashboard', 'ticket'],
  ]) {
    const p = await Project.create({
      key,
      name,
      description: 'Demo workspace for ' + feature + ' workflows',
      owner: admin.id,
      members: users.slice(1).map((u) => u._id),
    })
    const titles = [
      'Search opens the wrong ' + feature,
      'Duplicate tabs on ' + feature + ' details',
      'Invalid email accepted on ' + feature + ' form',
      'Stale ' + feature + ' count after refresh',
      'Pagination resets in ' + feature + ' list',
      'Save creates duplicate ' + feature + ' records',
      'Missing ' + feature + ' details on mobile',
    ]
    for (const [n, title] of titles.entries()) {
      const tester = n % 2 ? t1 : t2,
        dev = n % 2 ? d1 : d2
      const i = await create(tester, {
        project: p.id,
        title,
        module: feature + ' management',
        description: 'Demo report · ' + title,
        steps:
          'Open ' +
          name +
          ' and ' +
          [
            'select the second search result',
            'open details twice',
            'submit an incomplete address',
            'refresh after creating a record',
            'filter on page two',
            'double-click Save',
            'resize details to 360px',
          ][n],
        expected: [
          'Second result opens',
          'One tab',
          'Validation error',
          'Updated total',
          'Page retained',
          'One record',
          'All fields visible',
        ][n],
        actual: title,
        priority: priorities[n % 4],
        severity: severities[(n + key.length) % 4],
        device: 'Chrome',
        environment: 'Staging',
      })
      if (n) await assign(i, p, admin, dev.id)
      for (const [index, status] of [
        'In Progress',
        'Resolved',
        'Ready for Testing',
        n === 6 ? 'Reopened' : 'Closed',
      ].entries())
        if (n >= index + 2)
          await transition(i, index === 3 ? tester : dev, {
            status,
            resolution: 'Updated ' + feature + ' handling and added regression check.',
            reason: 'Still reproducible at 360px',
          })
      await comment(i, tester, 'Demo · Reproduced on the staging build.')
    }
  }
  console.log('Created 5 fictional users and 21 demo issues')
} finally {
  await mongoose.disconnect()
}
