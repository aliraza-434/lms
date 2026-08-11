const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
require('dotenv').config();

const models = require('./models');
const { sequelize, User, Course, Module, Lesson, Enrollment, ParentChild } = models;

const { authMiddleware, requireRole } = require('./middleware/auth');
const asyncHandler = require('./middleware/asyncHandler');

const app = express();
app.use(helmet());
app.use(cors());
app.use(bodyParser.json());
app.use(morgan('dev'));

// Rate limiter (basic)
const limiter = rateLimit({ windowMs: 1 * 60 * 1000, max: 200 });
app.use(limiter);

// Serve static frontend
app.use(express.static('public'));

const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const PORT = process.env.PORT || 4000;

async function init() {
  await sequelize.sync({ alter: true }); // safe for dev; in prod use migrations
  console.log('DB synced');
}
init().catch(console.error);

// Allowed roles
const ALLOWED_ROLES = ['admin','campus','instructor','student','parent'];

// --- Auth ---
app.post('/api/auth/register', asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'name, email, password required' });
  if (typeof email !== 'string' || !email.includes('@')) return res.status(400).json({ error: 'Invalid email' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be >= 6 characters' });

  const requestedRole = role && ALLOWED_ROLES.includes(role) ? role : 'student';

  // If creating admin or campus accounts, enforce that either there is no admin yet (bootstrap) or the requester is an admin.
  if (['admin', 'campus'].includes(requestedRole)) {
    const adminCount = await User.count({ where: { role: 'admin' } });
    if (adminCount > 0) {
      // Must be authenticated as admin
      const auth = req.headers.authorization;
      if (!auth || !auth.startsWith('Bearer ')) return res.status(403).json({ error: 'Only admins can create admin or campus accounts' });
      try {
        const payload = jwt.verify(auth.slice(7), JWT_SECRET);
        const creator = await User.findByPk(payload.id);
        if (!creator || creator.role !== 'admin') return res.status(403).json({ error: 'Only admins can create admin or campus accounts' });
      } catch (e) {
        return res.status(403).json({ error: 'Invalid admin token' });
      }
    }
    // If adminCount === 0, allow creating the first admin as bootstrap
  }

  const existing = await User.findOne({ where: { email } });
  if (existing) return res.status(409).json({ error: 'Email already registered' });
  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash: hash, role: requestedRole });
  const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));

app.post('/api/auth/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const user = await User.findOne({ where: { email } });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));

// --- Public course endpoints ---
app.get('/api/courses', asyncHandler(async (req, res) => {
  const courses = await Course.findAll({ include: [{ model: User, as: 'creator', attributes: ['id','name','email'] }] });
  res.json(courses);
}));

app.get('/api/courses/:id', asyncHandler(async (req, res) => {
  const course = await Course.findByPk(req.params.id, {
    include: [
      { model: Module, include: [Lesson] },
      { model: User, as: 'creator', attributes: ['id','name'] }
    ]
  });
  if (!course) return res.status(404).json({ error: 'Not found' });
  res.json(course);
}));

// --- Protected instructor/campus endpoints ---
app.post('/api/courses', authMiddleware, requireRole(['instructor','campus']), asyncHandler(async (req, res) => {
  const { title, description, visibility } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });
  const course = await Course.create({ title, description, visibility, createdBy: req.user.id });
  res.status(201).json(course);
}));

app.post('/api/courses/:courseId/modules', authMiddleware, requireRole(['instructor','campus']), asyncHandler(async (req, res) => {
  const course = await Course.findByPk(req.params.courseId);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  if (!req.body.title) return res.status(400).json({ error: 'title required' });
  const module = await Module.create({ title: req.body.title, order: req.body.order || 0, CourseId: course.id });
  res.status(201).json(module);
}));

app.post('/api/modules/:moduleId/lessons', authMiddleware, requireRole(['instructor','campus']), asyncHandler(async (req, res) => {
  const module = await Module.findByPk(req.params.moduleId);
  if (!module) return res.status(404).json({ error: 'Module not found' });
  if (!req.body.title) return res.status(400).json({ error: 'title required' });
  const lesson = await Lesson.create({
    title: req.body.title,
    contentType: req.body.contentType || 'text',
    content: req.body.content || '',
    ModuleId: module.id
  });
  res.status(201).json(lesson);
}));

// --- Enrollment ---
app.post('/api/courses/:id/enroll', authMiddleware, asyncHandler(async (req, res) => {
  const course = await Course.findByPk(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const [enrollment, created] = await Enrollment.findOrCreate({
    where: { UserId: req.user.id, CourseId: course.id },
    defaults: { status: 'active' }
  });
  res.json({ enrollment, created });
}));

// --- Parent <-> Child endpoints ---
// Link a child to the authenticated parent (by child email or id)
app.post('/api/parents/children', authMiddleware, requireRole('parent'), asyncHandler(async (req, res) => {
  const { childEmail, childId } = req.body;
  let child;
  if (childId) child = await User.findByPk(childId);
  else if (childEmail) child = await User.findOne({ where: { email: childEmail } });
  if (!child) return res.status(404).json({ error: 'Child user not found' });
  // Create mapping
  const exists = await ParentChild.findOne({ where: { parentId: req.user.id, childId: child.id } });
  if (exists) return res.status(409).json({ error: 'Already linked' });
  const link = await ParentChild.create({ parentId: req.user.id, childId: child.id });
  res.status(201).json({ link });
}));

// Unlink
app.delete('/api/parents/children/:childId', authMiddleware, requireRole('parent'), asyncHandler(async (req, res) => {
  const childId = parseInt(req.params.childId, 10);
  const row = await ParentChild.findOne({ where: { parentId: req.user.id, childId } });
  if (!row) return res.status(404).json({ error: 'Link not found' });
  await row.destroy();
  res.json({ ok: true });
}));

// Get children for parent
app.get('/api/parents/children', authMiddleware, requireRole('parent'), asyncHandler(async (req, res) => {
  const children = await req.user.getChildren({ attributes: ['id','name','email','role'] });
  res.json(children);
}));

// User enrollments (view own or admin view)
app.get('/api/users/:id/enrollments', authMiddleware, asyncHandler(async (req, res) => {
  const targetId = parseInt(req.params.id, 10);
  if (req.user.role !== 'admin' && req.user.id !== targetId && req.user.role !== 'parent') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  // If parent, allow viewing their child's enrollments only if linked
  if (req.user.role === 'parent' && req.user.id !== targetId) {
    const isLinked = await ParentChild.findOne({ where: { parentId: req.user.id, childId: targetId } });
    if (!isLinked) return res.status(403).json({ error: 'Forbidden' });
  }
  const enrollments = await Enrollment.findAll({ where: { UserId: targetId }, include: [{ model: Course }, { model: User, attributes: ['id','name','email','role'] }] });
  res.json(enrollments);
}));

// --- Simple user endpoints ---
app.get('/api/me', authMiddleware, asyncHandler(async (req, res) => {
  res.json({ id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role });
}));

// --- Admin report example ---
app.get('/api/admin/reports/enrollments', authMiddleware, requireRole('admin'), asyncHandler(async (req, res) => {
  const rows = await Enrollment.findAll({ include: [{ model: User, attributes: ['id','name','email','role'] }, { model: Course }] });
  res.json(rows);
}));

// 404 handler
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Central error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`LMS listening on http://localhost:${PORT}`);
});
