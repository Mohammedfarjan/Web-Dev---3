import { useEffect, useState } from 'react';
import api, { errMsg, money } from '../api';

const blank = { title: '', targetAmount: '', savedAmount: 0, deadline: '' };

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(blank);
  const [err, setErr] = useState('');

  const load = () => api.get('/goals').then((r) => setGoals(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setErr('');
    if (!form.title.trim()) return setErr('Goal ka naam likhiye');
    if (!(Number(form.targetAmount) > 0)) return setErr('Target amount 0 se zyada ho');
    try {
      await api.post('/goals', form);
      setForm(blank);
      load();
    } catch (e2) {
      setErr(errMsg(e2));
    }
  };

  const addSavings = async (g) => {
    const v = window.prompt('Kitne rupaye jodne hain?');
    const n = Number(v);
    if (!v || !(n > 0)) return;
    try {
      await api.put('/goals/' + g._id, { ...g, savedAmount: g.savedAmount + n });
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Goal delete karein?')) return;
    try {
      await api.delete('/goals/' + id);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <>
      <h1>Savings goals</h1>
      {err && <div className="alert">{err}</div>}
      <form className="card form-grid" onSubmit={add} noValidate>
        <label>Goal<input placeholder="e.g. Naya laptop" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label>Target (₹)<input type="number" min="1" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} /></label>
        <label>Ab tak bachaye (₹)<input type="number" min="0" value={form.savedAmount} onChange={(e) => setForm({ ...form, savedAmount: e.target.value })} /></label>
        <label>Deadline<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
        <div className="span-all"><button className="btn">Goal add karein</button></div>
      </form>

      {goals.length === 0 && <p className="muted">Abhi koi goal nahi hai.</p>}
      <div className="grid2">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
          return (
            <div className="card" key={g._id}>
              <div className="row between"><h2>{g.title}</h2><span className="muted">{pct}%</span></div>
              <div className="bar"><div className="fill" style={{ width: pct + '%' }} /></div>
              <p>{money(g.savedAmount)} / {money(g.targetAmount)}{g.deadline && <span className="muted"> · {g.deadline.slice(0, 10)} tak</span>}</p>
              <div className="row">
                <button className="btn ghost" onClick={() => addSavings(g)}>Bachat jodein</button>
                <button className="link danger" onClick={() => remove(g._id)}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
