# Remaining work

- Local assessment build. Use localhost for both services so site cookies and the configured origin match. No public deployment, account recovery, email verification or administrative restore UI.
- Reports and exports read the matching set into memory. At larger scale use aggregation, streaming, indexed search and pagination for long histories.
- Standalone writes to issues, comments and activities are separate. A later failure can leave a missing activity. Membership checks and related writes can race. Use transactions on a replica set for production.
- Logout clears the current cookie. A copied signed token remains usable until expiration or password rotation. Rate limits use process memory.
- Only Archived hides projects. Completed and On Hold are descriptive. A project cannot remove a developer still assigned to an unarchived issue.
- Optional board, overdue flags, duplicate suggestions, keyboard quick search and checklist deferred. No external evidence uploads. Browser checks cover selected desktop workflows and a mobile width, not every device or accessibility combination.
- Independent review, Code0 chat sessions, GitHub Actions execution, license decision and public publishing remain pending.
