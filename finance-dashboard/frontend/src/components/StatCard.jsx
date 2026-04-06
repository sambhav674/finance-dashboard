export default function StatCard({ title, value, accent = 'var(--blue)' }) {
  return (
    <div className="table-card" style={{ padding: '1rem 1.1rem', borderTop: `2px solid ${accent}` }}>
      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text2)', marginBottom: '0.3rem' }}>
        {title}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.28rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text)' }}>{value}</div>
    </div>
  );
}
