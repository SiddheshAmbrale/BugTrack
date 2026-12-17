# Persistence

| Collection | Key fields                                                                    | Relationships                                                |
| ---------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------ |
| users      | unique lowercase email, name, role, hidden bcrypt hash and session generation | identity                                                     |
| projects   | unique immutable key, name, description, status                               | owner and indexed members reference users                    |
| issues     | unique code, report fields, workflow state, archived                          | project, reporter and optional developer reference documents |
| counters   | project key as _id, value                                                     | atomic increment supplies next code                          |
| activities | message, timestamps                                                           | issue and author                                             |
| comments   | message, timestamps                                                           | issue and author                                             |

See [models](../backend/src/models/index.js) for required fields, enums and timestamps. Issue lists index project, archive flag and latest update. Events index issue and time. Optimistic concurrency rejects stale saves. Counter gaps after failed inserts are acceptable. Search uses escaped literal substring matching. Standalone MongoDB provides no cross-document transaction here.
