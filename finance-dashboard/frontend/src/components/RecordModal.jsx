import { useEffect, useState } from 'react';

const empty = {
  amount: '',
  type: 'expense',
  category: '',
  date: new Date().toISOString().slice(0, 10),
  notes: '',
};

export default function RecordModal({ open, mode, initial, onClose, onSubmit }) {
  const [form, setForm] = useState(empty);

  useEffect(() => {
    if (open) {
      if (mode === 'edit' && initial) {
        setForm({
          amount: String(initial.amount),
          type: initial.type,
          category: initial.category,
          date: initial.date,
          notes: initial.notes ?? '',
        });
      } else {
        setForm({ ...empty, date: new Date().toISOString().slice(0, 10) });
      }
    }
  }, [open, mode, initial]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      amount: Number(form.amount),
      type: form.type,
      category: form.category.trim(),
      date: form.date,
      notes: form.notes.trim() || undefined,
    });
  };

  return (
    <div role="presentation" className="modal-overlay" onClick={onClose}>
      <div role="dialog" className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{mode === 'edit' ? 'Edit record' : 'Add record'}</h3>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <label className="form-group">
            <span className="form-label">Amount</span>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            />
          </label>
          <label className="form-group">
            <span className="form-label">Type</span>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
            >
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </label>
          <label className="form-group">
            <span className="form-label">Category</span>
            <input
              required
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            />
          </label>
          <label className="form-group">
            <span className="form-label">Date</span>
            <input
              required
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
          </label>
          <label className="form-group">
            <span className="form-label">Notes</span>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3}
              style={{ resize: 'vertical' }}
            />
          </label>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {mode === 'edit' ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
