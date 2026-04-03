import { useCallback, useEffect, useState } from 'react';
import client from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

function RoleBadge({ role }) {
  const colors = {
    admin: 'rgba(99,102,241,0.2)',
    analyst: 'rgba(245,158,11,0.2)',
    viewer: 'rgba(255,255,255,0.08)',
  };
  const fg = { admin: 'var(--accent)', analyst: 'var(--amber)', viewer: 'var(--text-muted)' };
  return (
    <span
      style={{
        padding: '0.2rem 0.5rem',
        borderRadius: 6,
        fontSize: '0.7rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        background: colors[role] || colors.viewer,
        color: fg[role] || fg.viewer,
      }}
    >
      {role}
    </span>
  );
}

function StatusBadge({ status }) {
  const active = status === 'active';
  return (
    <span
      style={{
        padding: '0.2rem 0.5rem',
        borderRadius: 6,
        fontSize: '0.7rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        background: active ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
        color: active ? 'var(--green)' : 'var(--red)',
      }}
    >
      {status}
    </span>
  );
}

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'viewer' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await client.get('/users');
      setUsers(data.data.users || []);
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await client.post('/users', {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      setAddOpen(false);
      setForm({ name: '', email: '', password: '', role: 'viewer' });
      load();
    } catch (err) {
      alert(err.response?.data?.error + (err.response?.data?.details?.length ? ': ' + err.response.data.details.join(', ') : ''));
    }
  };

  const changeRole = async (id, role) => {
    try {
      await client.patch(`/users/${id}/role`, { role });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update role');
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await client.patch(`/users/${id}/status`, { status });
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.75rem' }}>Users</h1>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          style={{
            padding: '0.55rem 1rem',
            borderRadius: 8,
            border: 'none',
            background: 'var(--accent)',
            color: '#fff',
            fontWeight: 600,
          }}
        >
          Add user
        </button>
      </div>

      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}
      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading…</p>
      ) : (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <RoleBadge role={u.role} />
                    </td>
                    <td>
                      <StatusBadge status={u.status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        {u.id === me?.id ? (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>—</span>
                        ) : (
                          <>
                            <select
                              value={u.role}
                              onChange={(e) => changeRole(u.id, e.target.value)}
                              style={{
                                padding: '0.35rem 0.5rem',
                                borderRadius: 8,
                                border: '1px solid var(--border)',
                                background: 'var(--bg)',
                                color: 'var(--text)',
                                fontSize: '0.8rem',
                              }}
                            >
                              <option value="viewer">viewer</option>
                              <option value="analyst">analyst</option>
                              <option value="admin">admin</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => changeStatus(u.id, u.status === 'active' ? 'inactive' : 'active')}
                              style={{
                                padding: '0.35rem 0.65rem',
                                borderRadius: 8,
                                border: '1px solid var(--border)',
                                background: 'transparent',
                                color: 'var(--text-muted)',
                                fontSize: '0.8rem',
                              }}
                            >
                              {u.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {addOpen && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 16,
          }}
          onClick={() => setAddOpen(false)}
        >
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '1.5rem',
              width: '100%',
              maxWidth: 420,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ margin: '0 0 1rem' }}>Add user</h2>
            <form onSubmit={createUser}>
              <label style={{ display: 'block', marginBottom: '0.65rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Name
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 4,
                    padding: '0.55rem',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text)',
                  }}
                />
              </label>
              <label style={{ display: 'block', marginBottom: '0.65rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Email
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 4,
                    padding: '0.55rem',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text)',
                  }}
                />
              </label>
              <label style={{ display: 'block', marginBottom: '0.65rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Password
                <input
                  required
                  type="password"
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 4,
                    padding: '0.55rem',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text)',
                  }}
                />
              </label>
              <label style={{ display: 'block', marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Role
                <select
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 4,
                    padding: '0.55rem',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text)',
                  }}
                >
                  <option value="viewer">viewer</option>
                  <option value="analyst">analyst</option>
                  <option value="admin">admin</option>
                </select>
              </label>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'transparent',
                    color: 'var(--text)',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: 8,
                    border: 'none',
                    background: 'var(--accent)',
                    color: '#fff',
                    fontWeight: 600,
                  }}
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
