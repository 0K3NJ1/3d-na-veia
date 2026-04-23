const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

console.log('Testing login for:', email);
console.log('Password from env:', password);

db.get("SELECT password FROM users WHERE email = ?", [email], async (err, row) => {
  if (err) {
    console.error('Error:', err);
  } else if (!row) {
    console.error('User not found in DB');
  } else {
    const isValid = await bcrypt.compare(password, row.password);
    console.log('Is password valid?', isValid);
  }
  db.close();
});
