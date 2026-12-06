import { useCallback, useEffect, useState } from 'react';
import api, { errMsg, money, CATEGORIES } from '../api';

const today = () => new Date().toISOString().slice(0, 10);
const blank = { type: 'expense', amount: '', category: 'Food', description: '', date: today() };

export default function Transactions() {
  const [list, setList] = useState({ data: [], total: 0, pages: 1 });
  const [filters, setFilters] = useState({ type: '', category: '', search: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    const params = { page, limit: 8 };
    Object.entries(filters).forEach(([k, v]) => v && (params[k] = v));
    api.get('/transactions', { params }).then((r) => setList(r.data)).catch((e) => setErr(errMsg(e)));
  }, [filters, page]);

  useEffect(load, [load]);

  const setType = (type) => setForm({ ...form, type, category: CATEGORIES[type][0] });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!(Number(form.amount) > 0)) return setErr('Amount 0 se zyada hona chahiye');
    if (!form.date) return setErr('Date chuniye');
    try {
      if (editId) await api.put('/transactions/' + editId, form);
      else await api.post('/transactions', form);
      setForm(blank);
      setEditId(null);
      load();
    } catch (e2) {
      setErr(errMsg(e2));
    }
  };

  const edit = (t) => {
    setEditId(t._id);
    setForm({ type: t.type, amount: t.amount, category: t.category, description: t.description, date: t.date.slice(0, 10) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (id) => {
    if (!window.confirm('Is transaction ko delete karein?')) return;
    try {
      await api.delete('/transactions/' + id);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const exportCsv = async () => {
    try {
      const r = await api.get('/transactions/export', { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transactions.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const f = (k) => (e) => {
    setPage(1);
    setFilters({ ...filters, [k]: e.target.value });
  };

  return (
    <>
      <div className="row between">
        <h1>Transactions</h1>
        <button className="btn ghost" onClick={exportCsv}>CSV report download</button>
      </div>
      {err && <div className="alert">{err}</div>}

      <form className="card form-grid" onSubmit={submit} noValidate>
        <h2 className="span-all">{editId ? 'Transaction badlein' : 'Nayi transaction'}</h2>
        <label>Type
          <select value={form.type} onChange={(e) => setType(e.target.value)}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>
        <label>Amount (₹)<input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
        <label>Category
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES[form.type].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Date<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        <label className="span-all">Description<input maxLength={200} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <div className="span-all row">
          <button className="btn">{editId ? 'Update karein' : 'Transaction add karein'}</button>
          {editId && <button type="button" className="btn ghost" onClick={() => { setEditId(null); setForm(blank); }}>Cancel</button>}
        </div>
      </form>

      <section className="card filters">
        <input placeholder="Description me search…" value={filters.search} onChange={f('search')} />
        <select value={filters.type} onChange={f('type')}>
          <option value="">Sab types</option><option value="income">Income</option><option value="expense">Expense</option>
        </select>
        <select value={filters.category} onChange={f('category')}>
          <option value="">Sab categories</option>
          {[...new Set([...CATEGORIES.expense, ...CATEGORIES.income])].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="date" value={filters.from} onChange={f('from')} title="Se" />
        <input type="date" value={filters.to} onChange={f('to')} title="Tak" />
      </section>

      <section className="card table-wrap">
        {list.data.length === 0 ? (
          <p className="muted">Koi transaction nahi mili. Upar se pehli transaction add karein.</p>
        ) : (
          <table>
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th className="num">Amount</th><th></th></tr></thead>
            <tbody>
              {list.data.map((t) => (
                <tr key={t._id}>
                  <td>{t.date.slice(0, 10)}</td>
                  <td>{t.category}</td>
                  <td>{t.description || '—'}</td>
                  <td className={'num ' + (t.type === 'income' ? 'pos' : 'neg')}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</td>
                  <td className="actions">
                    <button className="link" onClick={() => edit(t)}>Edit</button>
                    <button className="link danger" onClick={() => remove(t._id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="row between">
          <span className="muted">Total: {list.total}</span>
          <div className="row">
            <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Pichhla</button>
            <span>{page} / {list.pages || 1}</span>
            <button className="btn ghost" disabled={page >= list.pages} onClick={() => setPage(page + 1)}>Agla</button>
          </div>
        </div>
      </section>
    </>
  );
}
