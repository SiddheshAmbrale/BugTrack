import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { z } from 'zod'
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true })
export const env = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']),
    PORT: z.coerce.number().int().min(1).max(65535),
    MONGODB_URI: z.string().startsWith('mongodb://'),
    CLIENT_URL: z.url(),
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z.string().regex(/^\d+[mhd]$/),
  })
  .parse(process.env)
