# Inspecting MongoDB

Use `npm run db:verify` for read-only counts. The counts include archived documents. Use `mongosh "mongodb://127.0.0.1:27017/bugtrack"` for the following checks. Never print hashes or share private user records.

```js
show dbs
use bugtrack
show collections
db.users.find({}, { password: 0, passwordHash: 0, session: 0 })
db.projects.find().pretty()
db.issues.find().pretty()
db.comments.find().pretty()
db.activities.find().pretty()
db.issues.countDocuments()
db.issues.find({ status: "Open" })
db.issues.find({ priority: "High" })
db.users.findOne({email:"tester@example.test"},{name:1,role:1})
db.projects.findOne({key:"WEB"},{members:1,name:1})
const issue = db.issues.findOne({code:"WEB-006"})
db.issues.findOne({_id:issue._id},{status:1,assignee:1,reporter:1,archived:1})
db.users.findOne({_id:issue.assignee},{name:1})
db.comments.find({issue:issue._id})
db.activities.find({issue:issue._id}).sort({createdAt:1})
db.issues.find({archived:true},{code:1})
db.projects.find({status:"Archived"},{key:1})
```

Substitute the registered email, new project key and reported code to verify your own workflow. Rerun the findOne by ID after each update. Archive hides issues from API lists and direct lookup. Project archive hides its children without changing them. Seed only once on a fresh development database. It does not delete or roll back partial inserts.
