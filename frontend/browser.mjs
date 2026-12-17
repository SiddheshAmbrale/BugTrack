import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import dotenv from 'dotenv'
import assert from 'node:assert/strict'
dotenv.config({ path: 'backend/.env', quiet: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.setDefaultTimeout(15000)
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
const url = 'http://localhost:5173'
const text = (s) => page.getByText(s, { exact: true }).first(),
  click = (s) => text(s).click(),
  field = (s, v) => page.getByLabel(s, { exact: true }).fill(v),
  button = (s) => page.getByRole('button', { name: s, exact: true }).click()
const dir = 'docs/screenshots/'
mkdirSync(dir, { recursive: true })
async function shot(name) {
  await page.waitForTimeout(700)
  await page.screenshot({ path: dir + name + '.png' })
}
async function login(name) {
  await field('Email address', name + '@example.test')
  await field('Password', process.env.DEMO_PASSWORD)
  await button('Sign in')
  await text('Recent issues').waitFor()
}
try {
  await page.goto(url)
  await text('Welcome back').waitFor()
  await shot('01-login')
  await login('admin')
  await shot('02-dashboard')
  await click('Projects')
  await text('E-commerce Web Portal').waitFor()
  await shot('03-projects')
  await click('All Issues')
  await page.locator('tbody tr').first().waitFor()
  await shot('04-all-issues')
  await click('Report Bug')
  await text('Bug title').waitFor()
  await shot('05-report-bug')
  await click('All Issues')
  await page.getByLabel('status', { exact: true }).selectOption('Closed')
  await page.locator('tbody a').first().click()
  await text('Reported issue').waitFor()
  await shot('06-bug-details')
  await page.locator('#history').scrollIntoViewIfNeeded()
  await shot('07-activity-history')
  await click('Reports')
  await text('Assignee').waitFor()
  await shot('08-reports')
  const verification = await browser.newPage({ viewport: { width: 760, height: 370 } })
  const { execFileSync } = await import('node:child_process')
  const output = execFileSync(
    'mongosh.exe',
    ['mongodb://127.0.0.1:27017/bugtrack', '--quiet', '--file', 'database/scripts/verify.js'],
    { encoding: 'utf8' },
  )
  await verification.setContent(
    '<title>MongoDB verification</title><pre style="padding:24px;font:18px/1.6 monospace"></pre>',
  )
  await verification.locator('pre').evaluate((el, out) => (el.textContent = out), output)
  await verification.screenshot({ path: dir + '09-mongodb-verification.png' })
  await verification.close()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth)
  await page.setViewportSize({ width: 1440, height: 1000 })
  console.log('Eight screens and mobile report width checked')
  if (process.env.BUGTRACK_E2E === 'yes') {
    const key = process.env.RESUME_QA || 'QA' + Date.now().toString().slice(-7),
      name = 'QA workflow ' + key
    await click('Projects')
    if (!process.env.RESUME_QA) {
      await click('+ New project')
      await field('Project name', name)
      await page.locator('input[name=key]').fill(key)
      for (const who of ['Kai Lee', 'Jules Reed']) await page.getByLabel(new RegExp(who)).check()
      await button('Save project')
      await text('View issues →').waitFor()
    }
    await button('Logout')
    await login('tester')
    await click('Report Bug')
    await page.locator('select[name=project]').selectOption({ label: name })
    for (const s of [
      'Bug title',
      'Module or feature',
      'Description',
      'Steps to reproduce',
      'Expected result',
      'Actual result',
      'Environment',
      'Browser or device',
    ])
      await field(s, name)
    for (const [label, v] of [
      ['Severity', 'Major'],
      ['Priority', 'High'],
    ])
      await page.locator('select[name=' + label.toLowerCase() + ']').selectOption(v)
    await button('Submit bug')
    await text('Reported issue').waitFor()
    const issue = page.url()
    async function switchTo(role) {
      await button('Logout')
      await login(role)
      await page.goto(issue)
      await text('Reported issue').waitFor()
    }
    await switchTo('admin')
    await page.locator('[name=assignee]').selectOption({ label: 'Kai Lee' })
    await button('Assign')
    await text('Assigned').waitFor()
    for (const end of ['Reopened', 'Closed']) {
      await switchTo('dev')
      await button('Move to In Progress')
      await field('Resolution notes', 'QA fix')
      await button('Move to Resolved')
      await button('Move to Ready for Testing')
      await text('Ready for Testing').waitFor()
      await switchTo('tester')
      if (end === 'Reopened') await field('Reopening reason', 'QA regression')
      await button('Move to ' + end)
      await text(end).waitFor()
    }
    await switchTo('admin')
    page.on('dialog', (dialog) => dialog.accept())
    await button('Archive issue')
    await page.waitForURL('**/issues')
    await click('Projects')
    await page.getByText(name, { exact: false }).first().click()
    await button('Archive project')
    await page.waitForURL('**/projects')
    console.log('Verified and archived', key)
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(page.url(), (await page.locator('body').innerText()).slice(0, 500), errors)
  throw e
} finally {
  await browser.close()
}
