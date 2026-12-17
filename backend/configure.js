import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const target = new URL('.env', import.meta.url)
if (!existsSync(target)) {
  const config = readFileSync(new URL('.env.example', import.meta.url), 'utf8')
  writeFileSync(
    target,
    config
      .replace('replace_with_secure_secret', randomBytes(48).toString('hex'))
      .replace(
        'DEMO_PASSWORD=replace_for_demo',
        'DEMO_PASSWORD=' + randomBytes(12).toString('hex'),
      ),
    { flag: 'wx', mode: 0o600 },
  )
  console.log('Generated backend/.env. Keep it private.')
}
