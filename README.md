# BugTrack

BugTrack is a local MERN application for reporting, assigning and verifying software defects. It keeps reproduction instructions, decisions, comments and status changes together so testers and developers can trace a fix back to the original report.

![Overview of the fictional demo workspace](docs/screenshots/02-dashboard.png)

## What each role can do

| Role      | Responsibilities                                                                                    |
| --------- | --------------------------------------------------------------------------------------------------- |
| Admin     | Manage projects and membership, browse users, edit, assign and archive issues, oversee verification |
| Tester    | Report, comment, verify and reopen within assigned projects                                         |
| Developer | Investigate assigned bugs, post technical notes, resolve and send to testing                        |

All roles have profiles, scoped dashboards, issue search, combined filters, pagination, My Issues, reports and CSV export. Severity measures impact. Priority measures urgency.

## Run locally

Use Node 22.23.1 or compatible Node 22.12+, npm, MongoDB Community 8 and mongosh. On Windows use the [Community MSI](https://www.mongodb.com/try/download/community) with the MongoDB service option and install [mongosh](https://www.mongodb.com/try/download/shell) separately. Add their executable directories to PATH and reopen PowerShell. Check `Get-Service MongoDB`. If stopped, use an authorized administrator terminal to run `Start-Service MongoDB`.

On a **fresh checkout** from the repository root run

```powershell
npm.cmd run setup
npm.cmd run db:verify
npm.cmd run seed
npm.cmd run dev
```

Setup uses npm ci and generates backend/.env only when absent. Keep the JWT secret and generated DEMO_PASSWORD private. Frontend defaults match frontend/.env.example. Use localhost for both HTTP origins. If changing ports update CLIENT_URL and VITE_API_BASE_URL together. Never expose secrets through Vite.

The existing development workspace is already seeded. Skip seed on subsequent runs. The fictional demo contains three active projects, 21 issues, comments and workflow history. Seed refuses duplicate demo accounts. All five accounts use the local DEMO_PASSWORD value in backend/.env.

| Role          | Email                                     |
| ------------- | ----------------------------------------- |
| Administrator | admin@example.test                        |
| Developers    | dev@example.test, dev2@example.test       |
| Testers       | tester@example.test, tester2@example.test |

Open [BugTrack](http://localhost:5173) and check [API health](http://localhost:5000/api/v1/health). To start separately use npm run dev:frontend and npm run dev:backend. Inspect data with `mongosh "mongodb://127.0.0.1:27017/bugtrack"` and the [database queries](database/README.md).

## Design and repository

```mermaid
flowchart LR
  React --> Axios --> Express --> Auth --> Validation --> Services --> Mongoose --> MongoDB
```

- frontend/src contains React Router, Context, Axios, Lucide, Recharts, CSS and feature components built with Vite.
- backend/src contains Express routes, request handlers, authorization, Zod input validation, bcryptjs, JWT cookie sessions, Mongoose models and lifecycle services.
- database contains demo seeding and verification. Users and projects link to issues through ObjectIds. Comments and activities reference issues and authors. Counters provide atomic identifiers.
- docs contains [architecture](docs/architecture.md), [schema](docs/database-schema.md), [API reference](docs/api-documentation.md), [Postman](docs/BugTrack.postman_collection.json), [screenshots](docs/screenshots), [demo](docs/demo.md) and [developer guide](docs/developer-guide.md).
- .github/workflows/ci.yml describes the proposed Linux CI run. Remote execution is pending.

## Quality checks

Run `npm test` with local MongoDB running, or `npm run test:backend` and `npm run test:frontend` separately. Supertest uses bugtrack_test with scoped cleanup. Vitest and React Testing Library use jsdom. Use `npm run lint`, `npm run format` and `npm run build` for ESLint, Prettier and production output. See [recorded results](docs/test-results.md) and [cases](docs/test-cases.md).

The separate Edge walkthrough in frontend/browser.mjs captures demo screenshots when run from the repository root with both servers live. Only use on fictional data. It overwrites the screenshot files. Its optional BUGTRACK_E2E=yes mode creates and archives a QA project in the running local demo, outside npm test.

## Assessment and disclosure

Codex assisted with planning, implementation, tests, debugging and documentation. The [Code0 log](docs/code0-experience.md) contains five planned exercises. No Code0 suggestions or independent developer contributions are claimed. Complete the exercises, record what was accepted or rejected and separately review [assessment evidence](docs/assessment-checklist.md). See [limitations](docs/known-limitations.md) for future improvements including transactions and scalable reporting. License choice and public release await approval.
