import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../models/db.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate, requireRole('admin'));

function userPublic(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const createUserSchema = {
  name: { required: true, type: 'string', minLength: 1, maxLength: 120 },
  email: { required: true, type: 'email' },
  password: { required: true, type: 'string', minLength: 6, maxLength: 200 },
  role: { required: true, type: 'string', enum: ['viewer', 'analyst', 'admin'] },
};

const patchRoleSchema = {
  role: { required: true, type: 'string', enum: ['viewer', 'analyst', 'admin'] },
};

const patchStatusSchema = {
  status: { required: true, type: 'string', enum: ['active', 'inactive'] },
};

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, name, email, role, status, created_at, updated_at FROM users ORDER BY id').all();
  return res.json({ message: 'OK', data: { users: rows } });
});

router.post('/', validate(createUserSchema), (req, res) => {
  const { name, email, password, role } = req.body;
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'User exists', details: ['Email already registered'] });
  }
  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare(`INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, 'active')`)
    .run(name.trim(), email.trim().toLowerCase(), hash, role);
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  return res.status(201).json({ message: 'User created', data: { user: userPublic(row) } });
});

router.patch('/:id/role', validate(patchRoleSchema), (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  if (id === req.user.id) {
    return res.status(400).json({ error: 'Cannot change own role', details: ['Use another admin account'] });
  }
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!row) {
    return res.status(404).json({ error: 'User not found' });
  }
  db.prepare(`UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?`).run(req.body.role, id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  return res.json({ message: 'Role updated', data: { user: userPublic(updated) } });
});

router.patch('/:id/status', validate(patchStatusSchema), (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  if (id === req.user.id) {
    return res.status(400).json({ error: 'Cannot deactivate yourself', details: ['Use another admin account'] });
  }
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!row) {
    return res.status(404).json({ error: 'User not found' });
  }
  db.prepare(`UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(req.body.status, id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  return res.json({ message: 'Status updated', data: { user: userPublic(updated) } });
});

export default router;
