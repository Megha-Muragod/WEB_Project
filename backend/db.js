const mysql = require('mysql2/promise');
require('dotenv').config();

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  port: Number(process.env.DB_PORT) || 3306,
  allowPublicKeyRetrieval: true,
};

const pool = mysql.createPool({
  ...DB_CONFIG,
  database: process.env.DB_NAME || 'smart_campus',
  waitForConnections: true,
  connectionLimit: 10,
});

async function initDb() {
  const dbName = process.env.DB_NAME || 'smart_campus';
  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await conn.query(`USE \`${dbName}\``);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS departments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('student', 'admin', 'staff') NOT NULL DEFAULT 'student',
        department_id INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS complaints (
        id INT AUTO_INCREMENT PRIMARY KEY,
        complaint_code VARCHAR(20) NOT NULL UNIQUE,
        student_id INT NOT NULL,
        department_id INT NULL,
        title VARCHAR(200) NOT NULL,
        category VARCHAR(100) NOT NULL,
        location VARCHAR(200) NOT NULL,
        description TEXT NOT NULL,
        status ENUM('Submitted', 'Assigned', 'In Progress', 'Resolved') NOT NULL DEFAULT 'Submitted',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS feedback (
        id INT AUTO_INCREMENT PRIMARY KEY,
        complaint_id INT NOT NULL UNIQUE,
        student_id INT NOT NULL,
        rating INT NOT NULL,
        comments TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
        FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    const defaultDepartments = [
      'Electrical',
      'Water Supply',
      'Network & Wi-Fi',
      'Housekeeping',
      'Furniture',
      'General Maintenance',
    ];
    for (const dept of defaultDepartments) {
      await conn.query('INSERT IGNORE INTO departments (name) VALUES (?)', [dept]);
    }
  } finally {
    await conn.end();
  }
}
async function testConnection() {
  const connection = await pool.getConnection();

  try {
    const [rows] = await connection.query(
      'SELECT DATABASE() AS database_name'
    );

    console.log('MySQL connected successfully:', rows[0]);
  } finally {
    connection.release();
  }
}

module.exports = pool;
module.exports.initDb = initDb;
module.exports.testConnection = testConnection;