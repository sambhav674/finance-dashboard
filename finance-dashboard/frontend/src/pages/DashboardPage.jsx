import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import client from '../api/client.js';
import StatCard from '../components/StatCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatMoney } from '../utils/money.js';

function TypeBadge({ type }) {
  const isInc = type === 'income';
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '0.15rem 0.45rem',
        borderRadius: 6,
        fontSize: '0.7rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        background: isInc ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
        color: isInc ? 'var(--green)' : 'var(--red)',
      }}
    >
      {type}
    </span>
  );
}

export default function DashboardPage() {
  const { canDo } = useAuth();
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await client.get('/dashboard/summary');
        if (!cancelled) setSummary(s.data.data);
        if (canDo('trends')) {
          const t = await client.get('/dashboard/trends', { params: { months: 6 } });
          if (!cancelled) setTrends(t.data.data.months);
        }
      } catch (e) {
        if (!cancelled) setErr(e.response?.data?.error || 'Failed to load dashboard');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canDo]);

  const barData = useMemo(() => {
    if (!summary?.category_totals?.length) return [];
    return [...summary.category_totals]
      .map((c) => ({ name: c.category, expense: c.expense || 0 }))
      .filter((d) => d.expense > 0)
      .sort((a, b) => b.expense - a.expense)
      .slice(0, 8);
  }, [summary]);

  const chartData = useMemo(() => {
    if (!trends?.length) return [];
    return trends.map((m) => ({
      name: m.label,
      income: m.income,
      expenses: m.expenses,
    }));
  }, [trends]);

  if (err) {
    return <p style={{ color: 'var(--red)' }}>{err}</p>;
  }
  if (!summary) {
    return <p style={{ color: 'var(--text-muted)' }}>Loading…</p>;
  }

  return (
    <div>
      <h1 style={{ margin: '0 0 1.5rem', fontSize: '1.75rem' }}>Dashboard</h1>

      <div className="stat-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        <StatCard title="Total Income" value={formatMoney(summary.total_income)} accent="var(--green)" />
        <StatCard title="Total Expenses" value={formatMoney(summary.total_expenses)} accent="var(--red)" />
        <StatCard title="Net Balance" value={formatMoney(summary.net_balance)} accent="var(--accent)" />
        <StatCard title="Total Records" value={String(summary.total_records)} accent="var(--amber)" />
      </div>

      {canDo('trends') && chartData.length > 0 && (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '1.25rem',
            marginBottom: 24,
          }}
        >
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem' }}>Income vs expenses (6 months)</h2>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22c55e" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={{ stroke: 'var(--border)' }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={{ stroke: 'var(--border)' }} />
                <Tooltip
                  contentStyle={{
                    background: '#18181f',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v) => formatMoney(v)}
                />
                <Area type="monotone" dataKey="income" stroke="#22c55e" fill="url(#gInc)" strokeWidth={2} name="Income" />
                <Area type="monotone" dataKey="expenses" stroke="#ef4444" fill="url(#gExp)" strokeWidth={2} name="Expenses" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {barData.length > 0 && (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '1.25rem',
            marginBottom: 24,
          }}
        >
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem' }}>Top spending categories</h2>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={barData} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={100} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: '#18181f',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v) => formatMoney(v)}
                />
                <Bar dataKey="expense" fill="#6366f1" radius={[0, 4, 4, 0]} name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '1.25rem' }}>
        <h2 style={{ margin: '0 0 1rem', fontSize: '1rem' }}>Recent activity</h2>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Type</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {(summary.recent_activity || []).map((r) => (
                <tr key={r.id}>
                  <td>{r.date}</td>
                  <td>{r.category}</td>
                  <td>
                    <TypeBadge type={r.type} />
                  </td>
                  <td style={{ fontWeight: 600 }}>{formatMoney(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
