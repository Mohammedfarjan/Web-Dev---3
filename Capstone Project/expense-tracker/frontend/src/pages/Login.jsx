import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Sahi email daaliye');
    if (!f.password) return setErr('Password daaliye');
    setBusy(true);
    try {
      await login(f.email, f.password);
      nav('/');
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <h1>Wapas aaiye</h1>
      <p className="muted">Apna kharcha aur bachat ek jagah dekhiye.</p>
      <form onSubmit={submit} noValidate>
        {err && <div className="alert">{err}</div>}
        <label>Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>Password<input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <button className="btn" disabled={busy}>{busy ? 'Login ho raha hai…' : 'Login'}</button>
      </form>
      <p className="muted">Naya account? <Link to="/register">Register karein</Link></p>
    </div>
  );
}
