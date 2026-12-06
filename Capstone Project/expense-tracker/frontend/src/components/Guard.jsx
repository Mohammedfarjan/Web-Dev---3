import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Sirf logged-in users (aur optionally sirf admin) ke liye
export default function Guard({ children, admin }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}
