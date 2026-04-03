import bcrypt from 'bcryptjs';
import db from './db.js';

const demoEmails = ['admin@demo.com', 'analyst@demo.com', 'viewer@demo.com'];

function randomDayInMonth(year, monthIndex) {
  const last = new Date(year, monthIndex + 1, 0).getDate();
  const day = 1 + Math.floor(Math.random() * last);
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

console.log('Seeding database...');

db.exec('DELETE FROM records');
db.prepare(`DELETE FROM users WHERE email IN (${demoEmails.map(() => '?').join(',')})`).run(...demoEmails);

const hash = (p) => bcrypt.hashSync(p, 10);

const adminIns = db
  .prepare(`INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, 'admin', 'active')`)
  .run('Demo Admin', 'admin@demo.com', hash('admin123'));
const adminId = adminIns.lastInsertRowid;

const analystIns = db
  .prepare(`INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, 'analyst', 'active')`)
  .run('Demo Analyst', 'analyst@demo.com', hash('analyst123'));
const analystId = analystIns.lastInsertRowid;

db.prepare(`INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, 'viewer', 'active')`).run(
  'Demo Viewer',
  'viewer@demo.com',
  hash('viewer123')
);

const insertRecord = db.prepare(
  `INSERT INTO records (amount, type, category, date, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)`
);

const expenseCats = ['Food', 'Rent', 'Transport', 'Utilities', 'Entertainment', 'Healthcare', 'Shopping'];
const now = new Date();
let count = 0;

for (let mo = 5; mo >= 0; mo--) {
  const d = new Date(now.getFullYear(), now.getMonth() - mo, 1);
  const y = d.getFullYear();
  const m = d.getMonth();

  insertRecord.run(85000 + mo * 1500, 'income', 'Salary', randomDayInMonth(y, m), 'Monthly salary', analystId);
  count++;

  if (mo % 2 === 0) {
    insertRecord.run(11000 + mo * 400, 'income', 'Freelance', randomDayInMonth(y, m), 'Side project', adminId);
    count++;
  }

  for (let i = 0; i < 5; i++) {
    const cat = expenseCats[(mo + i) % expenseCats.length];
    const amt = 700 + mo * 80 + i * 120 + Math.floor(Math.random() * 350);
    insertRecord.run(amt, 'expense', cat, randomDayInMonth(y, m), '', i % 2 === 0 ? analystId : adminId);
    count++;
  }

  insertRecord.run(3200 + mo * 150, 'expense', 'Food', randomDayInMonth(y, m), 'Groceries', analystId);
  count++;
}

while (count < 42) {
  const d = new Date(now.getFullYear(), now.getMonth() - (count % 6), 1);
  insertRecord.run(450 + count * 25, 'expense', 'Shopping', randomDayInMonth(d.getFullYear(), d.getMonth()), 'Misc', analystId);
  count++;
}

console.log(`Done. ${count} records, 3 demo users.`);
process.exit(0);
