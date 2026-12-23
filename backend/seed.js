require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

(async () => {
  await db.initDb();
  const [deps] = await db.query('SELECT * FROM departments');
  const adminHash = await bcrypt.hash('admin123', 10);
  await db.query(
    "INSERT IGNORE INTO users (name,email,password,role) VALUES ('Administrator','admin@campus.com',?,'admin')",
    [adminHash]
  );
  const staffHash = await bcrypt.hash('secret~+removed', 10);
  for (const d of deps) {
    const email = d.name.split(' ')[0].toLowerCase() + '@campus.com';
    await db.query(
      "INSERT IGNORE INTO users (name,email,password,role,department_id) VALUES (?,?,?,'staff',?)",
      [d.name + ' Staff', email, staffHash, d.id]
    );
    console.log('Staff:', email);
  }
  console.log('Admin: admin@campus.com');
  process.exit();
})();