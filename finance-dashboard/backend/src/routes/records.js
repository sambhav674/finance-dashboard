import { Router } from 'express';
import db from '../models/db.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

const createSchema = {
  amount: { required: true, type: 'number', min: 0.0001 },
  type: { required: true, type: 'string', enum: ['income', 'expense'] },
  category: { required: true, type: 'string', minLength: 1, maxLength: 80 },
  date: { required: true, type: 'string', minLength: 1, maxLength: 32 },
  notes: { required: false, type: 'string', maxLength: 500 },
};

const updateSchema = {
  amount: { required: false, type: 'number', min: 0.0001 },
  type: { required: false, type: 'string', enum: ['income', 'expense'] },
  category: { required: false, type: 'string', minLength: 1, maxLength: 80 },
  date: { required: false, type: 'string', minLength: 1, maxLength: 32 },
  notes: { required: false, type: 'string', maxLength: 500 },
};

function mapRecord(row) {
  if (!row) return null;
  return {
    id: row.id,
    amount: row.amount,
    type: row.type,
    category: row.category,
    date: row.date,
    notes: row.notes ?? '',
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

router.get('/', requireRole('viewer'), (req, res) => {
  const { type, category, from, to, page = '1', limit = '20' } = req.query;
  const p = Math.max(1, parseInt(page, 10) || 1);
  const lim = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const offset = (p - 1) * lim;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (type && ['income', 'expense'].includes(type)) {
    conditions.push('type = ?');
    params.push(type);
  }
  if (category && String(category).trim()) {
    conditions.push('category = ?');
    params.push(String(category).trim());
  }
  if (from) {
    conditions.push('date >= ?');
    params.push(String(from));
  }
  if (to) {
    conditions.push('date <= ?');
    params.push(String(to));
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRow = db.prepare(`SELECT COUNT(*) as c FROM records ${where}`).get(...params);
  const total = countRow.c;

  const rows = db
    .prepare(
      `SELECT * FROM records ${where} ORDER BY date DESC, id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, lim, offset);

  return res.json({
    message: 'OK',
    data: {
      records: rows.map(mapRecord),
      pagination: { page: p, limit: lim, total },
    },
  });
});

router.get('/:id', requireRole('viewer'), (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  const row = db.prepare('SELECT * FROM records WHERE id = ? AND is_deleted = 0').get(id);
  if (!row) {
    return res.status(404).json({ error: 'Record not found' });
  }
  return res.json({ message: 'OK', data: { record: mapRecord(row) } });
});

router.post('/', requireRole('analyst'), validate(createSchema), (req, res) => {
  const { amount, type, category, date, notes } = req.body;
  const info = db
    .prepare(
      `INSERT INTO records (amount, type, category, date, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(Number(amount), type, String(category).trim(), String(date).trim(), notes != null ? String(notes) : null, req.user.id);
  const row = db.prepare('SELECT * FROM records WHERE id = ?').get(info.lastInsertRowid);
  return res.status(201).json({ message: 'Record created', data: { record: mapRecord(row) } });
});

router.put('/:id', requireRole('analyst'), validate(updateSchema), (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  const existing = db.prepare('SELECT * FROM records WHERE id = ? AND is_deleted = 0').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Record not found' });
  }
  if (req.user.role === 'analyst' && existing.created_by !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden', details: ['You can only edit your own records'] });
  }

  const updates = [];
  const vals = [];
  const b = req.body;
  if (b.amount !== undefined) {
    updates.push('amount = ?');
    vals.push(Number(b.amount));
  }
  if (b.type !== undefined) {
    updates.push('type = ?');
    vals.push(b.type);
  }
  if (b.category !== undefined) {
    updates.push('category = ?');
    vals.push(String(b.category).trim());
  }
  if (b.date !== undefined) {
    updates.push('date = ?');
    vals.push(String(b.date).trim());
  }
  if (b.notes !== undefined) {
    updates.push('notes = ?');
    vals.push(b.notes != null ? String(b.notes) : null);
  }
  if (!updates.length) {
    return res.status(400).json({ error: 'No fields to update' });
  }
  updates.push("updated_at = datetime('now')");
  vals.push(id);
  db.prepare(`UPDATE records SET ${updates.join(', ')} WHERE id = ?`).run(...vals);
  const row = db.prepare('SELECT * FROM records WHERE id = ?').get(id);
  return res.json({ message: 'Record updated', data: { record: mapRecord(row) } });
});

router.delete('/:id', requireRole('admin'), (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  const existing = db.prepare('SELECT id FROM records WHERE id = ? AND is_deleted = 0').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Record not found' });
  }
  db.prepare(`UPDATE records SET is_deleted = 1, updated_at = datetime('now') WHERE id = ?`).run(id);
  return res.json({ message: 'Record deleted' });
});

export default router;
