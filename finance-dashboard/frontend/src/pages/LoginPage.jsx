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
    <div className="auth-page">
      <div className="tile" style={{ width: 60, height: 60, top: '12%', left: '8%' }} />
      <div className="tile" style={{ width: 30, height: 30, top: '25%', left: '18%' }} />
      <div className="tile" style={{ width: 80, height: 80, top: '15%', right: '10%' }} />
      <div className="tile" style={{ width: 40, height: 40, top: '40%', right: '20%' }} />
      <div className="tile" style={{ width: 50, height: 50, top: '60%', left: '5%' }} />
      <div className="tile" style={{ width: 25, height: 25, top: '70%', right: '8%' }} />

      

      <div className="auth-hero">
        <h1>Safe Finance</h1>
        <p>Track smarter. Spend wiser. Live better</p>
        <form onSubmit={onSubmit} style={{ width: '100%', display: 'contents' }}>
          {error && <div className="auth-error">{error}</div>}
          <div className="auth-form-row">
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Email" />
            <button type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Log in'}</button>
          </div>
          <div className="auth-password-row">
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Password"
            />
          </div>
        </form>
        <div className="demo-pills">
          {[
            { label: 'Admin', email: 'admin@demo.com', pass: 'admin123' },
            { label: 'Analyst', email: 'analyst@demo.com', pass: 'analyst123' },
            { label: 'Viewer', email: 'viewer@demo.com', pass: 'viewer123' },
          ].map((d) => (
            <button key={d.label} type="button" onClick={() => fillDemo(d.email, d.pass)} className="demo-pill">
              {d.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
