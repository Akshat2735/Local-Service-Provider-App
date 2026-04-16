import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '../services/api';

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage] = useState(location.state?.message || '');

  useEffect(() => {
    const storedUser = localStorage.getItem('smartlocal_user');

    if (localStorage.getItem('smartlocal_token') && storedUser) {
      const parsedUser = JSON.parse(storedUser);
      navigate(parsedUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [navigate]);

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authApi.login({
        email: formData.email,
        password: formData.password,
      });

      const existingDetails = JSON.parse(localStorage.getItem('smartlocal_profile_details') || '{}');
      const mergedUser = {
        ...response.data.user,
        ...existingDetails[response.data.user.email],
      };

      localStorage.setItem('smartlocal_token', response.data.token);
      localStorage.setItem('smartlocal_user', JSON.stringify(mergedUser));
      navigate(mergedUser.role === 'admin' ? '/admin' : '/dashboard');
    } catch (loginError) {
      setError(loginError.response?.data?.message || 'Login failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page">
      <div className="container auth-layout auth-layout-polished">
        <div className="auth-copy auth-copy-showcase">
          <p className="eyebrow">Welcome back</p>
          <h1>Access your bookings, profile, and trusted local services in one place.</h1>
          <p className="hero-text">
            Log in to manage your upcoming services, view live booking updates, and
            continue where you left off.
          </p>
          <div className="demo-card">
            <strong>Demo accounts</strong>
            <p>User: demo@smartlocal.com / password123</p>
            <p>Admin: admin@smartlocal.com / admin123</p>
          </div>
        </div>

        <form className="auth-card auth-card-polished" onSubmit={handleSubmit}>
          <div className="section-header auth-card-header">
            <div>
              <p className="eyebrow">Login</p>
              <h2>Sign in to SmartLocal</h2>
            </div>
            <Link to="/register" className="inline-link">
              Create account
            </Link>
          </div>

          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          {successMessage ? <p className="form-success">{successMessage}</p> : null}
          {error ? <p className="form-error">{error}</p> : null}

          <button type="submit" className="btn btn-primary full-width" disabled={loading}>
            {loading ? 'Signing you in...' : 'Login'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default Login;
