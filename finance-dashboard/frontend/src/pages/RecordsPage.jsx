import { useCallback, useEffect, useMemo, useState } from 'react';
import client from '../api/client.js';
import ConfirmModal from '../components/ConfirmModal.jsx';
import RecordModal from '../components/RecordModal.jsx';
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

export default function RecordsPage() {
  const { user, canDo } = useAuth();
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [filters, setFilters] = useState({ type: '', category: '', from: '', to: '' });
  const [categories, setCategories] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState({ open: false, mode: 'create', record: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const query = useMemo(
    () => ({
      page,
      limit,
      ...(filters.type && { type: filters.type }),
      ...(filters.category && { category: filters.category }),
      ...(filters.from && { from: filters.from }),
      ...(filters.to && { to: filters.to }),
    }),
    [page, limit, filters]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await client.get('/records', { params: query });
      const list = data.data.records || [];
      setRecords(list);
      setTotal(data.data.pagination?.total ?? 0);
      setCategories((prev) => {
        const next = new Set(prev);
        list.forEach((r) => next.add(r.category));
        return next;
      });
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to load records');
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const clearFilters = () => {
    setFilters({ type: '', category: '', from: '', to: '' });
    setPage(1);
  };

  const canEditRow = (r) => {
    if (!canDo('edit')) return false;
    if (user?.role === 'admin') return true;
    return r.created_by === user?.id;
  };

  const canDeleteRow = () => canDo('delete');

  const saveRecord = async (payload) => {
    try {
      if (modal.mode === 'edit' && modal.record) {
        await client.put(`/records/${modal.record.id}`, payload);
      } else {
        await client.post('/records', payload);
      }
      setModal({ open: false, mode: 'create', record: null });
      load();
    } catch (e) {
      alert(e.response?.data?.error + (e.response?.data?.details?.length ? ': ' + e.response.data.details.join(', ') : ''));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await client.delete(`/records/${deleteTarget.id}`);
      setDeleteTarget(null);
      load();
    } catch (e) {
      alert(e.response?.data?.error || 'Delete failed');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: '1.75rem' }}>Records</h1>
        {canDo('create') && (
          <button
            type="button"
            onClick={() => setModal({ open: true, mode: 'create', record: null })}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: 8,
              border: 'none',
              background: 'var(--accent)',
              color: '#fff',
              fontWeight: 600,
            }}
          >
            Add record
          </button>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          alignItems: 'flex-end',
          marginBottom: '1.25rem',
          padding: '1rem',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
        }}
      >
        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Type
          <select
            value={filters.type}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, type: e.target.value }));
            }}
            style={{
              display: 'block',
              marginTop: 4,
              padding: '0.45rem 0.55rem',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
              minWidth: 120,
            }}
          >
            <option value="">All</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </label>
        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Category
          <select
            value={filters.category}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, category: e.target.value }));
            }}
            style={{
              display: 'block',
              marginTop: 4,
              padding: '0.45rem 0.55rem',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
              minWidth: 140,
            }}
          >
            <option value="">All</option>
            {[...categories].sort().map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          From
          <input
            type="date"
            value={filters.from}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, from: e.target.value }));
            }}
            style={{
              display: 'block',
              marginTop: 4,
              padding: '0.45rem 0.55rem',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
            }}
          />
        </label>
        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          To
          <input
            type="date"
            value={filters.to}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, to: e.target.value }));
            }}
            style={{
              display: 'block',
              marginTop: 4,
              padding: '0.45rem 0.55rem',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--bg)',
              color: 'var(--text)',
            }}
          />
        </label>
        <button
          type="button"
          onClick={clearFilters}
          style={{
            padding: '0.45rem 0.85rem',
            borderRadius: 8,
            border: '1px solid var(--border)',
            background: 'transparent',
            color: 'var(--text-muted)',
          }}
        >
          Clear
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
                  <th>Date</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td>{r.category}</td>
                    <td>
                      <TypeBadge type={r.type} />
                    </td>
                    <td style={{ fontWeight: 600 }}>{formatMoney(r.amount)}</td>
                    <td style={{ maxWidth: 180, color: 'var(--text-muted)', fontSize: '0.85rem' }}>{r.notes || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {canEditRow(r) && (
                          <button
                            type="button"
                            onClick={() => setModal({ open: true, mode: 'edit', record: r })}
                            style={{
                              padding: '0.25rem 0.5rem',
                              fontSize: '0.8rem',
                              borderRadius: 6,
                              border: '1px solid var(--border)',
                              background: 'transparent',
                              color: 'var(--text)',
                            }}
                          >
                            Edit
                          </button>
                        )}
                        {canDeleteRow() && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            style={{
                              padding: '0.25rem 0.5rem',
                              fontSize: '0.8rem',
                              borderRadius: 6,
                              border: '1px solid rgba(239,68,68,0.4)',
                              background: 'transparent',
                              color: 'var(--red)',
                            }}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.75rem 1rem',
              borderTop: '1px solid var(--border)',
            }}
          >
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages} · {total} records
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  opacity: page <= 1 ? 0.4 : 1,
                }}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  opacity: page >= totalPages ? 0.4 : 1,
                }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      <RecordModal
        open={modal.open}
        mode={modal.mode}
        initial={modal.record}
        onClose={() => setModal({ open: false, mode: 'create', record: null })}
        onSubmit={saveRecord}
      />
      <ConfirmModal
        open={!!deleteTarget}
        title="Delete record"
        message="This will soft-delete the record. Continue?"
        confirmLabel="Delete"
        danger
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
