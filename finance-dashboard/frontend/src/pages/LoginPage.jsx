import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (ready && isAuthenticated) return <Navigate to="/" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      const det = err.response?.data?.details;
      setError(det?.length ? `${msg}: ${det.join(', ')}` : msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (em, pw) => {
    setEmail(em);
    setPassword(pw);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'var(--bg)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          padding: '2rem',
        }}
      >
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.5rem', marginBottom: '0.25rem', textAlign: 'center' }}>
          Safe Finance
        </div>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>Sign in to continue</p>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: '1.25rem' }}>
          {[
            { label: 'Admin', email: 'admin@demo.com', pass: 'admin123' },
            { label: 'Analyst', email: 'analyst@demo.com', pass: 'analyst123' },
            { label: 'Viewer', email: 'viewer@demo.com', pass: 'viewer123' },
          ].map((d) => (
            <button
              key={d.label}
              type="button"
              onClick={() => fillDemo(d.email, d.pass)}
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: 999,
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                color: 'var(--text-muted)',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              {d.label}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit}>
          {error && (
            <div style={{ marginBottom: 12, padding: '0.6rem 0.75rem', borderRadius: 8, background: 'rgba(239,68,68,0.12)', color: 'var(--red)', fontSize: '0.85rem' }}>
              {error}
            </div>
          )}
          <label style={{ display: 'block', marginBottom: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                display: 'block',
                width: '100%',
                marginTop: 6,
                padding: '0.65rem 0.75rem',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                color: 'var(--text)',
              }}
            />
          </label>
          <label style={{ display: 'block', marginBottom: '1.25rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                display: 'block',
                width: '100%',
                marginTop: 6,
                padding: '0.65rem 0.75rem',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                color: 'var(--text)',
              }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.7rem',
              borderRadius: 8,
              border: 'none',
              background: 'var(--accent)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.95rem',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Signing in…' : 'Log in'}
          </button>
        </form>
      </div>
    </div>
  );
}
