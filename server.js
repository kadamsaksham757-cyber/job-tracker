const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'jobapp',
  password: process.env.DB_PASS,
  database: process.env.DB_NAME || 'jobtracker'
});

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('JWT_SECRET is not set');
  process.exit(1);
}

const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Login required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hash]
    );
    res.json({ message: 'User registered' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = jwt.sign({ id: user.id, name: user.name }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ message: 'Login successful', token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/jobs', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM jobs WHERE user_id = ? ORDER BY id DESC',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/jobs', auth, async (req, res) => {
  try {
    const { company, role, status, applied_date, notes } = req.body;
    if (!company || !role) {
      return res.status(400).json({ error: 'Company and role are required' });
    }
    const st = status || 'Applied';
    if (!STATUSES.includes(st)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const [result] = await pool.query(
      'INSERT INTO jobs (user_id, company, role, status, applied_date, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, company, role, st, applied_date || null, notes || null]
    );
    res.json({ message: 'Job added', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/jobs/:id', auth, async (req, res) => {
  try {
    const { company, role, status, applied_date, notes } = req.body;
    if (!company || !role) {
      return res.status(400).json({ error: 'Company and role are required' });
    }
    const st = status || 'Applied';
    if (!STATUSES.includes(st)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const [result] = await pool.query(
      'UPDATE jobs SET company = ?, role = ?, status = ?, applied_date = ?, notes = ? WHERE id = ? AND user_id = ?',
      [company, role, st, applied_date || null, notes || null, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json({ message: 'Job updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/jobs/:id', auth, async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM jobs WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json({ message: 'Job deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.listen(3000, () => console.log('JobTrackr running on port 3000'));
