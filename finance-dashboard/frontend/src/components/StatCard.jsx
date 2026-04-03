export default function StatCard({ title, value, accent = 'var(--accent)' }) {
  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '1.25rem 1.35rem',
        borderTop: `2px solid ${accent}`,
      }}
    >
      <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
        {title}
      </div>
      <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.65rem', fontWeight: 800, letterSpacing: '-0.03em' }}>{value}</div>
    </div>
  );
}
