import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) return null;

  return (
    <header className="nav">
      <span className="brand">Paisa Panna</span>
      <nav>
        <NavLink to="/" end>Dashboard</NavLink>
        <NavLink to="/transactions">Transactions</NavLink>
        <NavLink to="/budget">Budget</NavLink>
        <NavLink to="/goals">Goals</NavLink>
        {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
      </nav>
      <button
        className="btn ghost"
        onClick={() => {
          logout();
          nav('/login');
        }}
      >
        Logout ({user.name.split(' ')[0]})
      </button>
    </header>
  );
}
