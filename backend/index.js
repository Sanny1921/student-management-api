// CSP201 Assignment 1 - Student Management System API
// Single-file backend (per project decision): app setup, models, routes all live here.

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.FRONTEND_URL || true }));

const SALT_ROUNDS = 12;
const TOKEN_TTL = '2h';

// ---------- Mongoose models ----------

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'student'], default: 'student' },
  },
  { timestamps: true }
);

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    age: { type: Number, required: true, min: 1, max: 120 },
    marks: { type: Number, required: true, min: 0, max: 100 },
    city: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
const Student = mongoose.model('Student', studentSchema);

// ---------- Auth helpers and middleware ----------

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_TTL,
  });
}

function validPassword(password) {
  // bcrypt only uses the first 72 bytes; reject anything outside 8-72 bytes up front.
  if (typeof password !== 'string') return false;
  const bytes = Buffer.byteLength(password, 'utf8');
  return bytes >= 8 && bytes <= 72;
}

// Verifies the Bearer JWT, then re-reads the user from MongoDB on every request
// so role changes and deleted accounts take effect immediately.
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  const user = await User.findById(payload.sub);
  if (!user) {
    return res.status(401).json({ error: 'Account no longer exists' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// ---------- Auth routes ----------

// Register. New accounts default to the student role. Admin registration is
// disabled unless ADMIN_INVITE_CODE is set, and then requires that code, so
// nobody on the public demo can grant themselves admin access.
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, inviteCode } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email and password are required' });
    }
    if (!validPassword(password)) {
      return res.status(400).json({ error: 'Password must be 8-72 bytes' });
    }
    let assignedRole = 'student';
    if (role === 'admin') {
      if (!process.env.ADMIN_INVITE_CODE) {
        return res.status(403).json({ error: 'Admin registration is disabled' });
      }
      if (inviteCode !== process.env.ADMIN_INVITE_CODE) {
        return res.status(403).json({ error: 'Invalid admin invite code' });
      }
      assignedRole = 'admin';
    }
    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'Email is already registered' });
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ name, email, passwordHash, role: assignedRole });
    res.status(201).json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login. Returns a JWT valid for 2 hours.
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }
    const user = await User.findOne({ email: String(email).toLowerCase() });
    // Same response for unknown email and wrong password: do not leak which failed.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    res.json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Current user, from the token. Handy for the frontend session restore.
app.get('/api/auth/me', authenticate, (req, res) => {
  const { _id, name, email, role } = req.user;
  res.json({ user: { id: _id, name, email, role } });
});

// ---------- Routes ----------

// Health check: reports API and database status.
app.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState; // 1 = connected
  res.json({ status: 'ok', database: dbState === 1 ? 'connected' : 'disconnected' });
});

// ---------- Student CRUD ----------

const STUDENT_FIELDS = ['name', 'email', 'age', 'marks', 'city', 'department'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Picks only the six student fields from a request body; unknown fields are ignored.
function pickStudentFields(body) {
  const out = {};
  for (const key of STUDENT_FIELDS) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  return out;
}

// Validates student data. partial=true allows a subset of fields (PUT).
// Returns an error message string, or null when valid.
function validateStudent(data, partial) {
  for (const key of STUDENT_FIELDS) {
    if (!partial && data[key] === undefined) return `${key} is required`;
  }
  const strings = ['name', 'email', 'city', 'department'];
  for (const key of strings) {
    if (data[key] !== undefined && (typeof data[key] !== 'string' || !data[key].trim())) {
      return `${key} must be a non-empty string`;
    }
  }
  if (data.email !== undefined && !EMAIL_RE.test(data.email)) return 'email must be a valid email address';
  if (data.age !== undefined && (!Number.isInteger(data.age) || data.age < 1 || data.age > 120)) {
    return 'age must be an integer between 1 and 120';
  }
  if (data.marks !== undefined && (typeof data.marks !== 'number' || data.marks < 0 || data.marks > 100)) {
    return 'marks must be a number between 0 and 100';
  }
  return null;
}

function studentJson(s) {
  return { id: s._id, name: s.name, email: s.email, age: s.age, marks: s.marks, city: s.city, department: s.department };
}

function duplicateEmail(err) {
  return err && err.code === 11000;
}

// List students. Both roles may read. Filters, sorting and pagination arrive in the next milestone.
app.get('/api/students', authenticate, async (req, res) => {
  const students = await Student.find().sort({ createdAt: -1 });
  res.json({ students: students.map(studentJson) });
});

// View one student. Both roles may read.
app.get('/api/students/:id', authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: 'Student not found' });
  }
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json({ student: studentJson(student) });
});

// Add a student. Admin only.
app.post('/api/students', authenticate, requireAdmin, async (req, res) => {
  const data = pickStudentFields(req.body || {});
  const invalid = validateStudent(data, false);
  if (invalid) return res.status(400).json({ error: invalid });
  try {
    const student = await Student.create(data);
    res.status(201).json({ student: studentJson(student) });
  } catch (err) {
    if (duplicateEmail(err)) return res.status(409).json({ error: 'A student with this email already exists' });
    res.status(400).json({ error: 'Invalid student data' });
  }
});

// Update a student. Admin only. Accepts any subset of the six fields.
app.put('/api/students/:id', authenticate, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: 'Student not found' });
  }
  const data = pickStudentFields(req.body || {});
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ error: 'At least one student field is required' });
  }
  const invalid = validateStudent(data, true);
  if (invalid) return res.status(400).json({ error: invalid });
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json({ student: studentJson(student) });
  } catch (err) {
    if (duplicateEmail(err)) return res.status(409).json({ error: 'A student with this email already exists' });
    res.status(400).json({ error: 'Invalid student data' });
  }
});

// Delete a student. Admin only.
app.delete('/api/students/:id', authenticate, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: 'Student not found' });
  }
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json({ deleted: true, id: student._id });
});

// TODO (day 4): filters, sort and pagination on GET /api/students

// ---------- Start ----------

const PORT = process.env.PORT || 4000;

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`API listening on port ${PORT}`));
}

// `node index.js seed-admin` creates the first admin from ADMIN_EMAIL /
// ADMIN_PASSWORD env vars. Refuses to overwrite an existing account.
async function seedAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment first.');
    process.exit(1);
  }
  if (!validPassword(ADMIN_PASSWORD)) {
    console.error('ADMIN_PASSWORD must be 8-72 bytes.');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const email = ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    console.error(`Refusing to overwrite existing account: ${email}`);
    process.exit(1);
  }
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);
  await User.create({ name: 'Admin', email, passwordHash, role: 'admin' });
  console.log(`Admin created: ${email}`);
  await mongoose.disconnect();
}

if (require.main === module) {
  const command = process.argv[2];
  if (command === 'seed-admin') {
    seedAdmin();
  } else {
    start().catch((err) => {
      console.error('Failed to start:', err.message);
      process.exit(1);
    });
  }
}

module.exports = { app, User, Student, authenticate, requireAdmin, validateStudent };
