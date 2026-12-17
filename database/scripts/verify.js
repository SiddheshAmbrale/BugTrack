if (db.getName() !== 'bugtrack') throw new Error('Expected bugtrack')
if (db.runCommand({ ping: 1 }).ok !== 1) throw new Error('Ping failed')
print('Connected to bugtrack on MongoDB ' + db.version())
const names = db.getCollectionNames()
for (const name of ['users', 'projects', 'issues', 'comments', 'activities', 'counters']) {
  print(name + ': ' + (names.includes(name) ? db.getCollection(name).countDocuments() : 'absent'))
}
