import axios from 'axios';

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api',
});

// Har request me JWT token jodo
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errMsg = (e) => e.response?.data?.message || 'Server se connect nahi ho paya';
export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export const thisMonth = () => new Date().toISOString().slice(0, 7);

export const CATEGORIES = {
  expense: ['Food', 'Travel', 'Rent', 'Bills', 'Shopping', 'Health', 'Education', 'Entertainment', 'Other'],
  income: ['Salary', 'Pocket Money', 'Freelance', 'Gift', 'Investment', 'Other'],
};

export default api;
