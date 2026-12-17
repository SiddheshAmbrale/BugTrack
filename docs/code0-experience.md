# Code0 activity log

Code0 2.3.4 indexed BugTrack at commit `c369dd8` using the installed extension's local indexer. Its catalog contained 52 files, 47 symbols and 116 dependency edges. Codex queried the symbol catalog and checked the implementation and tests. Code0 chat was unavailable, so the questions below are review questions. No prompts were submitted to Code0 chat and no AI suggestions are attributed to it.

All six backend tests passed against `bugtrack_test` with additional assertions applied in memory. All eight frontend tests passed with `npm.cmd run test:frontend`. The extra assertions and browser check described below were one-time checks. The application and committed tests are unchanged.

## 1. Architecture and project membership

**Can an outsider create a bug or see counts by supplying a project ID?**

The index located `create`, `access` and `query` in [tracker.js](../backend/src/services/tracker.js) and `stats` in [reports.js](../backend/src/services/reports.js). Both paths use the same project scope. A nonmember received HTTP 404 when creating an issue. After two successful member reports, the nonmember's filtered dashboard returned zero projects and zero issues.

Keep the shared scope. Checking the project picker alone would leave direct API requests unchecked.

## 2. React report form

**Can a rapid second submission slip through, and can keyboard users correct invalid fields?**

[Report](../frontend/src/features/issues/Report.jsx) uses the shared [Form and Field components](../frontend/src/components/common.jsx). Two submit events triggered one action. The test also found the API failure text, which the component renders as an alert.

In headless Edge with a mock tester and one project, pressing Enter on the empty form focused Project. After selecting a project and tabbing to Bug title, Enter kept focus on the empty title. Typing a title and pressing Tab reached Severity. Keep the synchronous lock and native validation. Screen reader announcements were not tested.

## 3. Registration validation

**Can registration grant Admin rights or expose internal error details?**

The index located authentication middleware, but the role restriction is in the [registration schema](../backend/src/validators/index.js). Four Admin requests returned HTTP 400 and created no accounts. Responses contained only `success` and `message`, with no stack, password hash or dependency path markers. Subsequent valid registrations saved the requested Tester or Developer role.

Keep validation at registration. Checking the stored role alongside the response catches accidental writes on rejected requests.

## 4. MongoDB numbering and history

**Do simultaneous reports receive distinct codes and matching activity?**

The indexed `create` and `record` functions separate counter allocation from issue and activity writes. Two concurrent requests returned HTTP 201 with distinct codes. Each issue had exactly one matching `Reported issue` activity.

Keep the atomic counter increment. The successful run provides no guarantee of gapless numbering or rollback if the activity write fails.

## 5. Reopening coverage

**What happens when a tester gives a whitespace-only reason?**

The [existing API suite](../backend/tests/api.test.js) checks a missing reason and a developer attempting verification. The indexed `transition` function validates the trimmed reason before changing status. In both verification cycles, three spaces returned HTTP 400. The stored status remained `Ready for Testing` and the activity count stayed unchanged.

A useful permanent regression test would assert both stored values after rejection. Checking only the HTTP status could miss a partial update.
