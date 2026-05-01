import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import { authApi } from './services/api';

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Account = lazy(() => import('./pages/Account'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const Invoice = lazy(() => import('./pages/Invoice'));

function ProtectedRoute({ children, adminOnly = false }) {
  const token = localStorage.getItem('smartlocal_token');
  const storedUser = localStorage.getItem('smartlocal_user');
  const user = storedUser ? JSON.parse(storedUser) : null;

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState(() => localStorage.getItem('smartlocal_theme') || 'light');

  useEffect(() => {
    authApi.ensureAdmin().catch(() => undefined);
  }, []);

  useEffect(() => {
    localStorage.setItem('smartlocal_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const handleAuthExpired = () => {
      navigate('/login', {
        replace: true,
        state: { message: 'Your session expired. Please log in again.' },
      });
    };

    window.addEventListener('smartlocal:auth-expired', handleAuthExpired);

    return () => {
      window.removeEventListener('smartlocal:auth-expired', handleAuthExpired);
    };
  }, [navigate]);

  const navbarProps = useMemo(
    () => ({
      theme,
      onToggleTheme: () => setTheme((currentTheme) => (currentTheme === 'light' ? 'dark' : 'light')),
    }),
    [theme]
  );

  return (
    <div className="app-shell">
      <Navbar {...navbarProps} />
      <main className="main-content" key={location.pathname}>
        <Suspense fallback={<div className="page-loader">Loading SmartLocal...</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <Account />
                </ProtectedRoute>
              }
            />
            <Route
              path="/invoice/:bookingId"
              element={
                <ProtectedRoute>
                  <Invoice />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}

export default App;
