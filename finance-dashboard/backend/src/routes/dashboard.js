import { Router } from 'express';
import db from '../models/db.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/summary', requireRole('viewer'), (req, res) => {
  const incomeRow = db
    .prepare(`SELECT COALESCE(SUM(amount), 0) as s FROM records WHERE is_deleted = 0 AND type = 'income'`)
    .get();
  const expenseRow = db
    .prepare(`SELECT COALESCE(SUM(amount), 0) as s FROM records WHERE is_deleted = 0 AND type = 'expense'`)
    .get();
  const countRow = db.prepare(`SELECT COUNT(*) as c FROM records WHERE is_deleted = 0`).get();

  const categoryRows = db
    .prepare(
      `SELECT category, type, SUM(amount) as total FROM records WHERE is_deleted = 0 GROUP BY category, type ORDER BY total DESC`
    )
    .all();

  const categoryMap = {};
  for (const r of categoryRows) {
    if (!categoryMap[r.category]) {
      categoryMap[r.category] = { category: r.category, income: 0, expense: 0 };
    }
    if (r.type === 'income') categoryMap[r.category].income = r.total;
    else categoryMap[r.category].expense = r.total;
  }
  const category_totals = Object.values(categoryMap).sort((a, b) => b.expense + b.income - (a.expense + a.income));

  const recent = db
    .prepare(
      `SELECT id, amount, type, category, date, notes, created_by, created_at FROM records WHERE is_deleted = 0 ORDER BY date DESC, id DESC LIMIT 10`
    )
    .all();

  const total_income = incomeRow.s;
  const total_expenses = expenseRow.s;

  return res.json({
    message: 'OK',
    data: {
      total_income,
      total_expenses,
      net_balance: total_income - total_expenses,
      total_records: countRow.c,
      category_totals,
      recent_activity: recent.map((r) => ({
        id: r.id,
        amount: r.amount,
        type: r.type,
        category: r.category,
        date: r.date,
        notes: r.notes ?? '',
        created_by: r.created_by,
        created_at: r.created_at,
      })),
    },
  });
});

router.get('/trends', requireRole('analyst'), (req, res) => {
  let months = parseInt(req.query.months, 10);
  if (Number.isNaN(months) || months < 1) months = 6;
  months = Math.min(24, months);

  const now = new Date();
  const series = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const key = `${y}-${m}`;
    const start = `${y}-${m}-01`;
    const lastDay = new Date(y, d.getMonth() + 1, 0).getDate();
    const end = `${y}-${m}-${String(lastDay).padStart(2, '0')}`;

    const inc = db
      .prepare(
        `SELECT COALESCE(SUM(amount),0) as s FROM records WHERE is_deleted = 0 AND type='income' AND date >= ? AND date <= ?`
      )
      .get(start, end);
    const exp = db
      .prepare(
        `SELECT COALESCE(SUM(amount),0) as s FROM records WHERE is_deleted = 0 AND type='expense' AND date >= ? AND date <= ?`
      )
      .get(start, end);

    series.push({
      month: key,
      label: d.toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
      income: inc.s,
      expenses: exp.s,
      net: inc.s - exp.s,
    });
  }

  return res.json({ message: 'OK', data: { months: series } });
});

router.get('/insights', requireRole('analyst'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT strftime('%Y-%m', date) as ym,
        SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
      FROM records WHERE is_deleted = 0 GROUP BY ym ORDER BY ym`
    )
    .all();

  if (!rows.length) {
    return res.json({
      message: 'OK',
      data: {
        avg_monthly_income: 0,
        avg_monthly_expenses: 0,
        highest_income_month: null,
        highest_expense_month: null,
      },
    });
  }

  const n = rows.length;
  const totalInc = rows.reduce((s, r) => s + r.income, 0);
  const totalExp = rows.reduce((s, r) => s + r.expense, 0);

  let hi = rows[0];
  let he = rows[0];
  for (const r of rows) {
    if (r.income > hi.income) hi = r;
    if (r.expense > he.expense) he = r;
  }

  return res.json({
    message: 'OK',
    data: {
      avg_monthly_income: totalInc / n,
      avg_monthly_expenses: totalExp / n,
      highest_income_month: { month: hi.ym, amount: hi.income },
      highest_expense_month: { month: he.ym, amount: he.expense },
    },
  });
});

export default router;
