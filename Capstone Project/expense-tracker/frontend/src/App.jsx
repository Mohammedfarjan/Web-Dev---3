import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Guard from './components/Guard';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Budget from './pages/Budget';
import Goals from './pages/Goals';
import Admin from './pages/Admin';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Guard><Dashboard /></Guard>} />
          <Route path="/transactions" element={<Guard><Transactions /></Guard>} />
          <Route path="/budget" element={<Guard><Budget /></Guard>} />
          <Route path="/goals" element={<Guard><Goals /></Guard>} />
          <Route path="/admin" element={<Guard admin><Admin /></Guard>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}
