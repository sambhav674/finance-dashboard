import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const linkStyle = ({ isActive }) => ({
  display: 'block',
  padding: '0.6rem 1rem',
  borderRadius: 8,
  color: isActive ? 'var(--text)' : 'var(--text-muted)',
  background: isActive ? 'var(--accent-dim)' : 'transparent',
  fontWeight: isActive ? 600 : 500,
  textDecoration: 'none',
  border: '1px solid ' + (isActive ? 'rgba(99,102,241,0.35)' : 'transparent'),
});

export default function Layout() {
  const { user, logout, canDo } = useAuth();
  const initials = user?.name
    ? user.name
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '?';

  return (
    <div style={{ display: 'flex', minHeight: '100%' }}>
      <aside
        style={{
          width: 'var(--sidebar-w)',
          flexShrink: 0,
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          padding: '1.25rem 0.75rem',
        }}
      >
        <div style={{ padding: '0 0.75rem 1.5rem', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.15rem' }}>
          Safe Finance
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <NavLink to="/" end style={linkStyle}>
            Dashboard
          </NavLink>
          <NavLink to="/records" style={linkStyle}>
            Records
          </NavLink>
          {canDo('manageUsers') && (
            <NavLink to="/users" style={linkStyle}>
              Users
            </NavLink>
          )}
        </nav>
        <div style={{ marginTop: 'auto', paddingTop: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '0.5rem 0.75rem',
              borderRadius: 10,
              border: '1px solid var(--border)',
              marginBottom: 10,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'var(--accent-dim)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{user?.role}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            style={{
              width: '100%',
              padding: '0.55rem',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'transparent',
              color: 'var(--text-muted)',
              fontSize: '0.875rem',
            }}
          >
            Log out
          </button>
        </div>
      </aside>
      <main style={{ flex: 1, padding: '1.75rem 2rem', overflow: 'auto' }}>
        <Outlet />
      </main>
    </div>
  );
}
