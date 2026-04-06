import { useCallback, useEffect, useMemo, useState } from 'react';
import client from '../api/client.js';
import ConfirmModal from '../components/ConfirmModal.jsx';
import RecordModal from '../components/RecordModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatMoney } from '../utils/money.js';

function TypeBadge({ type }) {
  const isInc = type === 'income';
  return <span className={`type-badge ${isInc ? 'income' : 'expense'}`}>{type}</span>;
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
    <div className="page-enter">
      <div className="records-header">
        <h1 className="records-title">Records</h1>
        {canDo('create') && (
          <button type="button" onClick={() => setModal({ open: true, mode: 'create', record: null })} className="btn-primary">
            Add record
          </button>
        )}
      </div>
      <div className="filters-bar">
        <label className="filter-group">
          <span className="filter-label">Type</span>
          <select
            value={filters.type}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, type: e.target.value }));
            }}
          >
            <option value="">All</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </label>
        <label className="filter-group">
          <span className="filter-label">Category</span>
          <select
            value={filters.category}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, category: e.target.value }));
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
        <label className="filter-group">
          <span className="filter-label">From</span>
          <input
            type="date"
            value={filters.from}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, from: e.target.value }));
            }}
          />
        </label>
        <label className="filter-group">
          <span className="filter-label">To</span>
          <input
            type="date"
            value={filters.to}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, to: e.target.value }));
            }}
          />
        </label>
        <button type="button" onClick={clearFilters} className="btn-clear">
          Clear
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
                    <td className="td-amount">{formatMoney(r.amount)}</td>
                    <td className="td-notes">{r.notes || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {canEditRow(r) && (
                          <button type="button" onClick={() => setModal({ open: true, mode: 'edit', record: r })} className="btn-outline btn-sm">
                            Edit
                          </button>
                        )}
                        {canDeleteRow() && (
                          <button type="button" onClick={() => setDeleteTarget(r)} className="btn-danger">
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
          <div className="pagination-bar">
            <span className="pagination-info">
              Page {page} of {totalPages} · {total} records
            </span>
            <div className="pagination-btns">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="page-btn"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="page-btn"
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
