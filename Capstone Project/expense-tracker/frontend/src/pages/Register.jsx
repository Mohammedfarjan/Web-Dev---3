import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!f.name.trim()) return setErr('Naam likhna zaroori hai');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Sahi email daaliye');
    if (f.password.length < 6) return setErr('Password kam se kam 6 character ka ho');
    setBusy(true);
    try {
      await register(f.name, f.email, f.password);
      nav('/');
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <h1>Account banaiye</h1>
      <p className="muted">Pehla registered user admin ban jata hai.</p>
      <form onSubmit={submit} noValidate>
        {err && <div className="alert">{err}</div>}
        <label>Naam<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>Password<input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <button className="btn" disabled={busy}>{busy ? 'Ban raha hai…' : 'Register'}</button>
      </form>
      <p className="muted">Pehle se account hai? <Link to="/login">Login karein</Link></p>
    </div>
  );
}
