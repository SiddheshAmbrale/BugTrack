import mongoose from 'mongoose'
import { env } from './config/env.js'
import { app } from './app.js'
try {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  app.listen(env.PORT, '127.0.0.1', () => console.log('BugTrack API listening on', env.PORT))
} catch (error) {
  console.error('Startup failed. Check MongoDB service and environment.', error.name)
  await mongoose.disconnect()
  process.exitCode = 1
}
