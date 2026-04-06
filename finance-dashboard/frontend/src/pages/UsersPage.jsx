import { useCallback, useEffect, useState } from 'react';
import client from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

function RoleBadge({ role }) {
  return <span className={`role-badge ${role}`}>{role}</span>;
}

function StatusBadge({ status }) {
  return <span className={`status-dot ${status}`}>{status}</span>;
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
    <div className="page-enter">
      <div className="records-header">
        <h1 className="records-title">Users</h1>
        <button type="button" onClick={() => setAddOpen(true)} className="btn-primary">
          Add user
        </button>
      </div>

      {error && <p style={{ color: 'var(--expense)' }}>{error}</p>}
      {loading ? (
        <p style={{ color: 'var(--text2)' }}>Loading…</p>
      ) : (
        <div className="table-card">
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
                    <td className="td-amount">{u.name}</td>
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
                          <span className="pagination-info">—</span>
                        ) : (
                          <>
                            <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)}>
                              <option value="viewer">viewer</option>
                              <option value="analyst">analyst</option>
                              <option value="admin">admin</option>
                            </select>
                            <button type="button" onClick={() => changeStatus(u.id, u.status === 'active' ? 'inactive' : 'active')} className="btn-outline btn-sm">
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
        <div role="presentation" className="modal-overlay" onClick={() => setAddOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add user</h3>
              <button type="button" className="modal-close" onClick={() => setAddOpen(false)}>×</button>
            </div>
            <form onSubmit={createUser}>
              <label className="form-group">
                <span className="form-label">Name</span>
                <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </label>
              <label className="form-group">
                <span className="form-label">Email</span>
                <input required type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </label>
              <label className="form-group">
                <span className="form-label">Password</span>
                <input required type="password" minLength={6} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
              </label>
              <label className="form-group">
                <span className="form-label">Role</span>
                <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                  <option value="viewer">viewer</option>
                  <option value="analyst">analyst</option>
                  <option value="admin">admin</option>
                </select>
              </label>
              <div className="modal-footer">
                <button type="button" onClick={() => setAddOpen(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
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
