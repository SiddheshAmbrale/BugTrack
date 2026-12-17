import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookies from 'cookie-parser'
import mongoose from 'mongoose'
import { env } from './config/env.js'
import { api } from './routes/api.js'
export const app = express()
app.use(
  helmet(),
  cors({ origin: env.CLIENT_URL, credentials: true }),
  cookies(),
  express.json({ limit: '64kb' }),
)
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (!['GET', 'HEAD'].includes(req.method) && req.headers.origin !== env.CLIENT_URL)
    return res.status(403).json({ success: false, message: 'Invalid origin' })
  if (mongoose.connection.readyState !== 1)
    return res.status(503).json({ success: false, message: 'Database unavailable' })
  next()
})
app.get('/api/v1/health', (req, res) => res.json({ success: true, data: 'ready' }))
app.use('/api/v1', api)
app.use((req, res) => res.status(404).json({ success: false, message: 'Not found' }))
app.use((err, req, res, next) => {
  const status =
    err.code === 11000 || err.name === 'VersionError'
      ? 409
      : err.name === 'ZodError' || err.name === 'ValidationError'
        ? 400
        : err.status || 500
  if (status >= 500) console.error(err.name, err.code)
  const message =
    status >= 500
      ? 'Service error'
      : status === 409
        ? 'Duplicate email, project key or concurrent update'
        : err.issues?.map((x) => x.path.join('.') + ' ' + x.message).join(', ') ||
          (err.type ? 'Invalid request body' : err.message)
  res.status(status).json({ success: false, message })
})
