# BugTrack architecture

Use one npm lockfile for two private ES module workspaces. Keep operational scripts in database. Add source folders alongside their implementations.

```mermaid
flowchart LR
  React --> Axios --> Express --> Middleware --> Controller --> Service --> Mongoose --> MongoDB
```

Authentication handlers live in backend/src/controllers/auth.js. The project and issue HTTP handlers are colocated with their routes in backend/src/routes/api.js. The tracker and reports services implement workflow rules and scoped queries. Standalone MongoDB has the consistency limits described in known-limitations.md.

## Delivery sequence

1. Review workspace boundaries and local database access.
2. Separate backend/src/app.js from server.js so Supertest can exercise Express without starting the production listener. Validate environment and connect once before listening. Use Zod, bcryptjs, expiring HTTP-only JWT cookies, origin checks, restricted CORS, Helmet and login rate limits. Public registration excludes Admin.
3. Admins manage projects and developer assignments. Testers report and verify issues. Assigned developers resolve them. Middleware authenticates, services enforce membership and actions on each resource. Reference users and projects by ObjectId. Use an atomic per-project counter plus unique issue key. Reject archived writes and use conditional status updates to prevent stale transitions. Record actor and time in activities. Address partial failures between issue and activity writes on standalone MongoDB before accepting the workflow.

   Open → Assigned → In Progress → Resolved (notes required) → Ready for Testing → Closed. Failed verification requires a reason and goes to Reopened → In Progress.

4. Build frontend/src with React Router, auth context, a shared Axios client and feature folders for projects, issues, comments, dashboard, reports and profile. Use shared accessible forms and layout.
5. Trace a tester submission through validation and membership checks to MongoDB. Verify assignment, resolution, reopening, closure, filters, pagination and scoped totals and CSV exports against persisted records.
6. Test each module as built. Repeat integration tests, Vitest and React Testing Library checks, lint, audit and build. Permit test cleanup only on an explicitly verified local bugtrack_test connection. Never fall back to development.
7. Document evidence, screenshots and limitations. Review secrets and obtain approval before publishing.

The minimum demonstration is authenticated project membership through verified closure with comments, history and database evidence. Finish remaining core screens before optional board or search enhancements.

## Independent review

Explain why a hidden navigation link cannot enforce membership. Trace where a developer from another project would be denied and which test would prove no issue changed.
