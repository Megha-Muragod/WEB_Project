require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { auth } = require('./auth');

const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

const PORT = process.env.PORT || 5000;

const STATUSES = [
  'Submitted',
  'Assigned',
  'In Progress',
  'Resolved'
];

// Improved error handler
const fail = (res, e) => {
  console.error('DATABASE / SERVER ERROR:', e);
  res.status(500).json({
    message: 'Server error',
    error: process.env.NODE_ENV === 'development'
      ? e.message
      : undefined
  });
};

// ---------- AUTH ----------

// STUDENT REGISTRATION
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    const cleanName =
      typeof name === 'string' ? name.trim() : '';

    const cleanEmail =
      typeof email === 'string'
        ? email.trim().toLowerCase()
        : '';

    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({
        message: 'All fields are required'
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters'
      });
    }

    const [existing] = await db.query(
      'SELECT id FROM users WHERE email = ?',
      [cleanEmail]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: 'Email already registered'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'student')`,
      [cleanName, cleanEmail, hashedPassword]
    );

    return res.status(201).json({
      message: 'Registration successful. Please login.'
    });

  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Email already registered'
      });
    }

    fail(res, e);
  }
});

// STUDENT LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    const cleanEmail =
      typeof email === 'string'
        ? email.trim().toLowerCase()
        : '';

    if (!cleanEmail || !password) {
      return res.status(400).json({
        message: 'Email and password are required'
      });
    }

    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [cleanEmail]
    );

    if (
      !rows.length ||
      !(await bcrypt.compare(password, rows[0].password))
    ) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing in .env');
    }

    const u = rows[0];

    const user = {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      department_id: u.department_id
    };

    const token = jwt.sign(
      user,
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      token,
      user
    });

  } catch (e) {
    fail(res, e);
  }
});

// ---------- DEPARTMENTS ----------

app.get('/api/departments', auth(), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM departments ORDER BY name'
    );

    res.json(rows);

  } catch (e) {
    fail(res, e);
  }
});

// ---------- STUDENT ----------

// SUBMIT COMPLAINT
app.post('/api/complaints', auth(['student']), async (req, res) => {
  try {
    const {
      title,
      category,
      location,
      description
    } = req.body || {};

    if (!title || !category || !location || !description) {
      return res.status(400).json({
        message: 'All fields are required'
      });
    }

    const [r] = await db.query(
      `INSERT INTO complaints
       (complaint_code, student_id, title, category, location, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        'TMP' + Date.now(),
        req.user.id,
        title,
        category,
        location,
        description
      ]
    );

    const code = 'CMP' + (1000 + r.insertId);

    await db.query(
      'UPDATE complaints SET complaint_code = ? WHERE id = ?',
      [code, r.insertId]
    );

    res.json({
      message: 'Complaint submitted',
      complaint_code: code
    });

  } catch (e) {
    fail(res, e);
  }
});

// VIEW MY COMPLAINTS
app.get('/api/complaints/my', auth(['student']), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, d.name AS department,
       (SELECT COUNT(*) FROM feedback f
        WHERE f.complaint_id = c.id) AS has_feedback
       FROM complaints c
       LEFT JOIN departments d ON d.id = c.department_id
       WHERE c.student_id = ?
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json(rows);

  } catch (e) {
    fail(res, e);
  }
});

// STUDENT FEEDBACK
app.post('/api/feedback', auth(['student']), async (req, res) => {
  try {
    const {
      complaint_id,
      rating,
      comments
    } = req.body || {};

    const numRating = Number(rating);

    if (
      !complaint_id ||
      !Number.isInteger(numRating) ||
      numRating < 1 ||
      numRating > 5
    ) {
      return res.status(400).json({
        message: 'Valid complaint and rating (1-5) are required'
      });
    }

    const [c] = await db.query(
      `SELECT id FROM complaints
       WHERE id = ? AND student_id = ? AND status = 'Resolved'`,
      [complaint_id, req.user.id]
    );

    if (!c.length) {
      return res.status(400).json({
        message: 'Feedback allowed only for your resolved complaints'
      });
    }

    const [f] = await db.query(
      'SELECT id FROM feedback WHERE complaint_id = ?',
      [complaint_id]
    );

    if (f.length) {
      return res.status(409).json({
        message: 'Feedback already given'
      });
    }

    await db.query(
      `INSERT INTO feedback
       (complaint_id, student_id, rating, comments)
       VALUES (?, ?, ?, ?)`,
      [
        complaint_id,
        req.user.id,
        numRating,
        comments || ''
      ]
    );

    res.json({
      message: 'Thank you for your feedback'
    });

  } catch (e) {
    fail(res, e);
  }
});

// ---------- ADMIN ----------

// VIEW ALL COMPLAINTS
app.get('/api/complaints', auth(['admin']), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, u.name AS student_name,
       d.name AS department
       FROM complaints c
       JOIN users u ON u.id = c.student_id
       LEFT JOIN departments d ON d.id = c.department_id
       ORDER BY c.created_at DESC`
    );

    res.json(rows);

  } catch (e) {
    fail(res, e);
  }
});

// ASSIGN DEPARTMENT
app.put('/api/complaints/:id/assign', auth(['admin']), async (req, res) => {
  try {
    const { department_id } = req.body || {};

    if (!department_id) {
      return res.status(400).json({
        message: 'Select a department'
      });
    }

    const [r] = await db.query(
      `UPDATE complaints
       SET department_id = ?, status = 'Assigned'
       WHERE id = ?`,
      [department_id, req.params.id]
    );

    if (!r.affectedRows) {
      return res.status(404).json({
        message: 'Complaint not found'
      });
    }

    res.json({
      message: 'Complaint assigned'
    });

  } catch (e) {
    fail(res, e);
  }
});

// ADMIN STATISTICS
app.get('/api/stats', auth(['admin']), async (req, res) => {
  try {
    const [[s]] = await db.query(
      `SELECT COUNT(*) AS total,
       COALESCE(SUM(status = 'Submitted'), 0) AS submitted,
       COALESCE(SUM(status = 'Assigned'), 0) AS assigned,
       COALESCE(SUM(status = 'In Progress'), 0) AS in_progress,
       COALESCE(SUM(status = 'Resolved'), 0) AS resolved
       FROM complaints`
    );

    const [[r]] = await db.query(
      'SELECT AVG(rating) AS avg_rating FROM feedback'
    );

    res.json({
      total: Number(s.total),
      submitted: Number(s.submitted),
      assigned: Number(s.assigned),
      in_progress: Number(s.in_progress),
      resolved: Number(s.resolved),
      pending: Number(s.total) - Number(s.resolved),
      avg_rating: r.avg_rating
        ? Number(r.avg_rating).toFixed(1)
        : 'N/A'
    });

  } catch (e) {
    fail(res, e);
  }
});

// ---------- STAFF ----------

// VIEW ASSIGNED COMPLAINTS
app.get('/api/complaints/assigned', auth(['staff']), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, u.name AS student_name,
       d.name AS department
       FROM complaints c
       JOIN users u ON u.id = c.student_id
       LEFT JOIN departments d ON d.id = c.department_id
       WHERE c.department_id = ?
       ORDER BY c.created_at DESC`,
      [req.user.department_id]
    );

    res.json(rows);

  } catch (e) {
    fail(res, e);
  }
});

// ---------- STATUS UPDATE ----------

app.put('/api/complaints/:id/status', auth(['admin', 'staff']), async (req, res) => {
  try {
    const { status } = req.body || {};

    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        message: 'Invalid status'
      });
    }

    let sql = 'UPDATE complaints SET status = ? WHERE id = ?';

    const params = [
      status,
      req.params.id
    ];

    if (req.user.role === 'staff') {
      sql += ' AND department_id = ?';
      params.push(req.user.department_id);
    }

    const [r] = await db.query(sql, params);

    if (!r.affectedRows) {
      return res.status(404).json({
        message: 'Complaint not found for you'
      });
    }

    res.json({
      message: 'Status updated'
    });

  } catch (e) {
    fail(res, e);
  }
});

// ---------- SERVER START ----------

db.initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log('================================');
      console.log('Backend successfully started!');
      console.log(`Backend URL: http://localhost:${PORT}`);
      console.log('================================');
    });
  })
  .catch((e) => {
    console.error('Database initialization failed:', e);
    process.exit(1);
  });
