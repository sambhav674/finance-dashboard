import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import client from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatMoney } from '../utils/money.js';

export default function DashboardPage() {
  const { canDo } = useAuth();
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [insights, setInsights] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await client.get('/dashboard/summary');
        if (!cancelled) setSummary(s.data.data);

        if (canDo('trends')) {
          const [t, i] = await Promise.all([
            client.get('/dashboard/trends', { params: { months: 6 } }),
            client.get('/dashboard/insights'),
          ]);
          if (!cancelled) {
            setTrends(t.data.data.months);
            setInsights(i.data.data);
          }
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

  const assetLiabilityData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: 'Assets', value: summary.total_income },
      { name: 'Liabilities', value: summary.total_expenses },
    ];
  }, [summary]);

  if (err) return <p style={{ color: 'var(--expense)' }}>{err}</p>;
  if (!summary) return <p style={{ color: 'var(--text2)' }}>Loading…</p>;

  const balancePct = summary.total_income
    ? Math.abs((summary.net_balance / summary.total_income) * 100)
    : 0;

  const tooltipStyle = {
    contentStyle: {
      background: '#0f0f20',
      border: '1px solid rgba(59,130,246,0.2)',
      borderRadius: 12,
      color: '#eeeeff',
      fontFamily: 'Inter',
      fontSize: 13,
      boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
    },
    labelStyle: { color: '#8888aa', marginBottom: 4 },
    formatter: (v) => formatMoney(v),
  };

  return (
    <div className="page-enter">
      {/* ── Portfolio summary card ── */}
      <div className="portfolio-card">
        <div className="portfolio-header">
          <h2 className="portfolio-title">Overall Portfolio</h2>
        </div>
        <div className="portfolio-stats">
          <div className="portfolio-stat">
            <span className="portfolio-stat-label">My Balance</span>
            <span className={`portfolio-stat-pct ${summary.net_balance >= 0 ? 'up' : 'down'}`}>
              {summary.net_balance >= 0 ? '▲' : '▼'} {balancePct.toFixed(0)}%
            </span>
            <span className="portfolio-stat-value">{formatMoney(summary.net_balance)}</span>
          </div>
          <div className="portfolio-stat">
            <span className="portfolio-stat-label">Total Income</span>
            <span className="portfolio-stat-pct up">▲</span>
            <span className="portfolio-stat-value">{formatMoney(summary.total_income)}</span>
          </div>
          <div className="portfolio-stat">
            <span className="portfolio-stat-label">Total Expenses</span>
            <span className="portfolio-stat-pct down">▼</span>
            <span className="portfolio-stat-value">{formatMoney(summary.total_expenses)}</span>
          </div>
          <div className="portfolio-stat">
            <span className="portfolio-stat-label">Total Records</span>
            <span className="portfolio-stat-pct up">▲</span>
            <span className="portfolio-stat-value">{summary.total_records}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div>
          {/* ── Trends: Income vs Expenses area chart ── */}
          {canDo('trends') && chartData.length > 0 && (
            <div className="chart-card">
              <div className="chart-header">
                <h2 className="chart-title">Income vs Expenses</h2>
                <div className="time-pills">
                  <button className="time-pill active" type="button">6M</button>
                </div>
              </div>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22c55e" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#44445a', fontSize: 11, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#44445a', fontSize: 11, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                    <Tooltip {...tooltipStyle} />
                    <Area type="monotone" dataKey="income" stroke="#22c55e" strokeWidth={2} fill="url(#incomeGrad)" dot={false} />
                    <Area type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} fill="url(#expenseGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── Insights card (analyst+ only) ── */}
          {canDo('insights') && insights && (
            <div className="chart-card" style={{ marginTop: 20 }}>
              <div className="chart-header">
                <h2 className="chart-title">Monthly Insights</h2>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '16px 24px',
                  padding: '12px 4px 4px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ color: 'var(--text2)', fontSize: 12 }}>Avg monthly income</span>
                  <span style={{ fontSize: 20, fontWeight: 600, color: '#22c55e' }}>
                    {formatMoney(insights.avg_monthly_income)}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ color: 'var(--text2)', fontSize: 12 }}>Avg monthly expenses</span>
                  <span style={{ fontSize: 20, fontWeight: 600, color: '#ef4444' }}>
                    {formatMoney(insights.avg_monthly_expenses)}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ color: 'var(--text2)', fontSize: 12 }}>Highest income month</span>
                  <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--text1, #eeeeff)' }}>
                    {insights.highest_income_month?.month ?? '—'}
                  </span>
                  {insights.highest_income_month && (
                    <span style={{ fontSize: 13, color: '#22c55e' }}>
                      {formatMoney(insights.highest_income_month.amount)}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ color: 'var(--text2)', fontSize: 12 }}>Highest expense month</span>
                  <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--text1, #eeeeff)' }}>
                    {insights.highest_expense_month?.month ?? '—'}
                  </span>
                  {insights.highest_expense_month && (
                    <span style={{ fontSize: 13, color: '#ef4444' }}>
                      {formatMoney(insights.highest_expense_month.amount)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Assets vs Liabilities bar chart ── */}
          <div className="chart-card" style={{ marginTop: 20 }}>
            <div className="chart-header">
              <h2 className="chart-title">Assets vs Liabilities</h2>
            </div>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={assetLiabilityData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="assetGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22c55e" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#22c55e" stopOpacity={0.4} />
                    </linearGradient>
                    <linearGradient id="liabGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity={0.4} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#44445a', fontSize: 11, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#44445a', fontSize: 11, fontFamily: 'Inter' }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} isAnimationActive={true}>
                    {assetLiabilityData.map((entry, index) => (
                      <Cell key={index} fill={index === 0 ? 'url(#assetGrad)' : 'url(#liabGrad)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ── Recent activity ── */}
          <div className="table-card" style={{ marginTop: 20, padding: 16 }}>
            <h2 className="chart-title">Recent Activity</h2>
            <div className="activity-list">
              {(summary.recent_activity || []).map((r) => (
                <div className="activity-row" key={r.id}>
                  <div className={`activity-icon ${r.type}`}>{r.type === 'income' ? '↗' : '↘'}</div>
                  <div className="activity-info">
                    <div className="activity-name">{r.category}</div>
                    <div className="activity-date">{r.date}</div>
                  </div>
                  <div className={`activity-amount ${r.type}`}>{formatMoney(r.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right sidebar: spending snapshot ── */}
        <div className="info-card">
          <div className="info-card-header">
            <div className="info-card-icon">◎</div>
            <div>
              <div className="info-card-name">Spending snapshot</div>
              <div className="info-card-amount">{formatMoney(summary.total_expenses)}</div>
            </div>
          </div>
          <div className="info-card-divider" />
          <div className="info-stat-row"><span>Total Income</span><span>{formatMoney(summary.total_income)}</span></div>
          <div className="info-stat-row"><span>Total Expenses</span><span>{formatMoney(summary.total_expenses)}</span></div>
          <div className="info-stat-row"><span>Net Balance</span><span>{formatMoney(summary.net_balance)}</span></div>
          <div className="info-card-divider" />
          {barData.slice(0, 5).map((item) => (
            <div className="info-stat-row" key={item.name}>
              <span>{item.name}</span>
              <span>{formatMoney(item.expense)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}