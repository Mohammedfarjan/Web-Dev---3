import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Legend, CartesianGrid } from 'recharts';
import api, { errMsg, money, thisMonth } from '../api';

const COLORS = ['#0f766e', '#c2410c', '#1d4ed8', '#a21caf', '#ca8a04', '#be123c', '#4d7c0f', '#475569', '#0e7490'];

export default function Dashboard() {
  const [month, setMonth] = useState(thisMonth());
  const [s, setS] = useState(null);
  const [b, setB] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([api.get('/analytics/summary', { params: { month } }), api.get('/budgets', { params: { month } })])
      .then(([a, c]) => {
        setS(a.data);
        setB(c.data);
        setErr('');
      })
      .catch((e) => setErr(errMsg(e)));
  }, [month]);

  if (err) return <div className="alert">{err}</div>;
  if (!s) return <p className="center muted">Loading…</p>;

  const pct = b && b.amount > 0 ? Math.min(100, Math.round((b.spent / b.amount) * 100)) : 0;
  const over = b && b.amount > 0 && b.spent > b.amount;

  return (
    <>
      <div className="row between">
        <h1>Dashboard</h1>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>

      <section className="stats">
        <div className="stat"><span className="muted">Income</span><strong className="pos">{money(s.income)}</strong></div>
        <div className="stat"><span className="muted">Expense</span><strong className="neg">{money(s.expense)}</strong></div>
        <div className="stat"><span className="muted">Balance</span><strong>{money(s.balance)}</strong></div>
      </section>

      <section className="card">
        <div className="row between">
          <h2>Monthly budget</h2>
          <span className={over ? 'neg' : 'muted'}>
            {b.amount > 0 ? `${money(b.spent)} / ${money(b.amount)}` : 'Budget set nahi hai'}
          </span>
        </div>
        {b.amount > 0 && (
          <div className="bar"><div className={over ? 'fill over' : 'fill'} style={{ width: pct + '%' }} /></div>
        )}
        {over && <p className="neg">Budget se {money(b.spent - b.amount)} zyada kharch ho gaya!</p>}
      </section>

      <section className="grid2">
        <div className="card">
          <h2>Category-wise kharcha</h2>
          {s.categories.length === 0 ? (
            <p className="muted">Is mahine koi expense nahi hai.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={s.categories} dataKey="value" nameKey="name" outerRadius={90} label>
                  {s.categories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => money(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="card">
          <h2>Pichhle 6 mahine</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={s.trend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(v) => money(v)} />
              <Legend />
              <Bar dataKey="income" fill="#0f766e" />
              <Bar dataKey="expense" fill="#c2410c" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  );
}
