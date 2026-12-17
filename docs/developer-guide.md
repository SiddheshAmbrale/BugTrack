# Understanding BugTrack

## Trace a report

In frontend/src/features/issues/Report.jsx, required HTML fields feed a shared Form. Axios sends JSON and cookies. Express checks origin, authenticates, then checks the route role. The route handler validates the body with Zod, calls tracker.create and returns HTTP 201. The service checks project membership, increments the counter, saves the Mongoose issue and records activity in MongoDB. React Router navigates to Details, which fetches the populated issue, comments and history.

## Interview practice

1. **Why MERN?** React renders interactive forms. Node runs Express. Mongoose maps JavaScript objects to MongoDB documents.
2. **Why split app and server?** Supertest imports app without opening a permanent listening port. Server waits for connectivity and indexes.
3. **What does a component own?** List owns filter controls while Table renders reusable rows.
4. **How do hooks work here?** useState retains data between renders. useEffect fetches on URL changes and ignores late responses after cleanup.
5. **Why Context?** Auth shares the current identity and capabilities without threading them through every page.
6. **Why Router?** Links and parameters identify screens. Search parameters retain filters across navigation.
7. **Why Axios?** One instance sets credentials, timeout, base URL and error handling.
8. **What is middleware?** A function before a handler that rejects requests or calls next.
9. **Who checks authorization?** allow checks roles. access verifies membership against the database. A hidden link alone changes no API permissions.
10. **Why hash passwords?** bcrypt compares a candidate to a salted one-way hash. Login never needs a stored plaintext password.
11. **What expires?** JWT signature and expiry are checked on requests. A password change increments the session generation. Logout clears the browser cookie.
12. **What limits cross-site writes?** Strict cookies and the exact Origin check. Helmet sets response headers.
13. **Why strict input objects?** They reject undeclared fields such as role on profile updates.
14. **What are references?** ObjectIds connect related documents. Populate fetches selected names for display.
15. **Why indexes?** Unique indexes arbitrate simultaneous duplicate inserts. Compound indexes help filter and sort issue lists.
16. **Why avoid count plus one?** Parallel reporters can read the same count. Atomic increment allocates different numbers.
17. **What stops illegal transitions?** The service checks the transition table, actor and required notes before saving.
18. **How does pagination work?** Skip (page minus one) times limit after stable sorting. Count matches separately.
19. **What happens on errors?** Express 5 forwards rejected handlers. The error middleware translates conflicts and hides internal details.
20. **Why separate environment files?** Vite exposes public configuration. JWT signing material belongs exclusively on the server.
21. **How are tests isolated?** The API suite forces bugtrack_test and verifies host and database before deleting its own fixture IDs.
22. **What if activity insertion fails?** The issue can already be saved. A replica set and transaction could make both writes atomic.

## Independent tasks

Change an empty state and its assertion. Add a title minimum in both Report and the issue validator and test rejection. Inspect the POST response in DevTools without sharing cookies. Query the generated code using the database guide. Explain why an unrelated tester receives 404.
