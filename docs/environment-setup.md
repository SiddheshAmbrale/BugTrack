# Phase 1 inspection

Windows build 26300, Windows PowerShell 5.1.26100.10248. The BugTrack desktop folder was empty and outside Git. Initialized main. Personal path omitted for publication.

| Tool              | Observed version |
| ----------------- | ---------------- |
| Node              | 22.23.1          |
| npm               | 10.9.8           |
| Git               | 2.55.0.windows.2 |
| VS Code x64       | 1.151.0          |
| winget            | 1.30.320         |
| MongoDB Community | 8.0.3            |
| mongosh           | 2.3.2            |

GitHub CLI absent from PATH, optional for submission. If desired run `winget install --id GitHub.cli --exact` with approval and verify in a new terminal with `gh --version`.

Windows restricted sandbox logging. VS Code inventory and winget worked outside it. Initial inventory lacked frigga.code0. See the Code0 log for follow-up.

MongoDB service running on loopback port 27017. Ports 5000 and 5173 had no TCP listeners. Ping returned ok 1 and collection list was empty. npm run db:verify reported all six collections absent despite a shell log permission warning.

Repeat with `Get-Service MongoDB` and `mongosh "mongodb://127.0.0.1:27017/bugtrack"`. Run `db.runCommand({ping:1})` and `show collections`. Connecting alone does not create records.

Environment examples are templates. Generate the local secret during backend setup. Never put secrets in VITE variables.
Final setup used Node 22.23.1, npm 10.9.8 with npm 11 via npx for lockfile generation, and Code0 2.3.4. Run npm run setup on a new checkout. See README for complete instructions.
