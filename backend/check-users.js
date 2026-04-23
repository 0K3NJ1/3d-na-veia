const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.all("SELECT id, email, role, length(password) as pass_len FROM users", [], (err, rows) => {
  if (err) {
    console.error('Error reading users:', err);
  } else {
    console.log('Users in DB:');
    console.table(rows);
  }
  db.close();
});
