import { useEffect, useState } from 'react';
import api, { errMsg, money, thisMonth } from '../api';

export default function Budget() {
  const [month, setMonth] = useState(thisMonth());
  const [b, setB] = useState(null);
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = () =>
    api.get('/budgets', { params: { month } }).then((r) => {
      setB(r.data);
      setAmount(r.data.amount || '');
    }).catch((e) => setMsg({ type: 'alert', text: errMsg(e) }));

  useEffect(() => { load(); }, [month]);

  const save = async (e) => {
    e.preventDefault();
    if (amount === '' || Number(amount) < 0) return setMsg({ type: 'alert', text: 'Sahi budget amount daaliye' });
    try {
      await api.put('/budgets', { month, amount: Number(amount) });
      setMsg({ type: 'ok', text: 'Budget save ho gaya' });
      load();
    } catch (e2) {
      setMsg({ type: 'alert', text: errMsg(e2) });
    }
  };

  const remove = async () => {
    try {
      await api.delete('/budgets', { params: { month } });
      setMsg({ type: 'ok', text: 'Budget hata diya' });
      load();
    } catch (e) {
      setMsg({ type: 'alert', text: errMsg(e) });
    }
  };

  const left = b ? b.amount - b.spent : 0;

  return (
    <>
      <h1>Monthly budget</h1>
      {msg.text && <div className={msg.type}>{msg.text}</div>}
      <form className="card form-grid" onSubmit={save}>
        <label>Mahina<input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></label>
        <label>Budget (₹)<input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <div className="span-all row">
          <button className="btn">Budget save karein</button>
          {b && b.amount > 0 && <button type="button" className="btn ghost" onClick={remove}>Budget hatayein</button>}
        </div>
      </form>
      {b && b.amount > 0 && (
        <section className="stats">
          <div className="stat"><span className="muted">Budget</span><strong>{money(b.amount)}</strong></div>
          <div className="stat"><span className="muted">Kharch hua</span><strong className="neg">{money(b.spent)}</strong></div>
          <div className="stat"><span className="muted">{left >= 0 ? 'Bacha hua' : 'Zyada kharch'}</span><strong className={left >= 0 ? 'pos' : 'neg'}>{money(Math.abs(left))}</strong></div>
        </section>
      )}
    </>
  );
}
