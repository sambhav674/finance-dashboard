import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

export default function Layout() {
  const { user, logout, canDo } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const initials = user?.name
    ? user.name
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '?';

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">⬡</div>
        <NavLink to="/" end data-label="Dashboard" className={({ isActive }) => `nav-icon-btn${isActive ? ' active' : ''}`}>
          ⊞
        </NavLink>
        <NavLink to="/records" data-label="Records" className={({ isActive }) => `nav-icon-btn${isActive ? ' active' : ''}`}>
          ◈
        </NavLink>
        {canDo('manageUsers') && (
          <NavLink to="/users" data-label="Users" className={({ isActive }) => `nav-icon-btn${isActive ? ' active' : ''}`}>
            ◉
          </NavLink>
        )}
        <div className="sidebar-spacer" />
        <div className="sidebar-avatar">{initials}</div>
        <button type="button" onClick={logout} className="btn-outline btn-sm logout-btn">
          ↩
        </button>
      </aside>
      <div className="main-shell">
        <header className="page-header">
          <div className="header-date">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
          <div className="header-right">
            <button
              type="button"
              className="header-icon-btn"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <div className="header-icon-btn" aria-hidden>🔔</div>
            <div className="header-user">
              <div className="sidebar-avatar">{initials}</div>
              <div className="header-user-info">
                <div className="header-user-name">{user?.name}</div>
                <div className="header-user-email">{user?.email}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
