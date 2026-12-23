require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

(async () => {
  const hash = await bcrypt.hash('staff123', 10);
  await db.query("UPDATE users SET password=? WHERE role='staff'", [hash]);
  console.log('Staff passwords reset to staff123');
  process.exit();
})();