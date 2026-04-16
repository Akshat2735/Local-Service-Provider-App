import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../services/api';

const PROFILE_DETAILS_KEY = 'smartlocal_profile_details';

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    role: 'user',
    serviceType: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (localStorage.getItem('smartlocal_token')) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setFormData((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
    setError('');
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    if (!formData.phone.trim() || !formData.address.trim()) {
      setError('Phone number and address are required.');
      setLoading(false);
      return;
    }

    try {
      const response = await authApi.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
      });

      const profileDetails = JSON.parse(localStorage.getItem(PROFILE_DETAILS_KEY) || '{}');
      profileDetails[formData.email] = {
        phone: formData.phone,
        address: formData.address,
        role: formData.role,
        serviceType: formData.role === 'provider' ? formData.serviceType : '',
        savedLocation: 'Chennai',
      };
      localStorage.setItem(PROFILE_DETAILS_KEY, JSON.stringify(profileDetails));

      localStorage.setItem('smartlocal_token', response.data.token);
      localStorage.setItem(
        'smartlocal_user',
        JSON.stringify({
          ...response.data.user,
          ...profileDetails[formData.email],
        })
      );

      navigate('/account', {
        state: { message: 'Account created successfully. Complete your profile details below.' },
      });
    } catch (registerError) {
      setError(registerError.response?.data?.message || 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page">
      <div className="container auth-layout auth-layout-polished">
        <div className="auth-copy auth-copy-showcase">
          <p className="eyebrow">Join SmartLocal</p>
          <h1>Create your profile and start booking trusted local services.</h1>
          <p className="hero-text">
            Register as a user or provider, save your contact details, and unlock a
            better local services experience.
          </p>
          <div className="demo-card">
            <strong>Why create an account?</strong>
            <p>Save your address, phone number, and booking history.</p>
            <p>Providers can also specify their service type during registration.</p>
          </div>
        </div>

        <form className="auth-card auth-card-polished register-card" onSubmit={handleSubmit}>
          <div className="section-header auth-card-header">
            <div>
              <p className="eyebrow">Register</p>
              <h2>Build your SmartLocal profile</h2>
            </div>
            <Link to="/login" className="inline-link">
              Already have an account?
            </Link>
          </div>

          <div className="form-grid">
            <div>
              <label htmlFor="register-name">Name</label>
              <input
                id="register-name"
                name="name"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
                name="email"
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                name="password"
                type="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label htmlFor="register-phone">Phone number</label>
              <input
                id="register-phone"
                name="phone"
                type="tel"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label htmlFor="register-role">Role</label>
              <select
                id="register-role"
                name="role"
                value={formData.role}
                onChange={handleChange}
              >
                <option value="user">User</option>
                <option value="provider">Provider</option>
              </select>
            </div>

            {formData.role === 'provider' ? (
              <div>
                <label htmlFor="register-service-type">Service type</label>
                <input
                  id="register-service-type"
                  name="serviceType"
                  placeholder="Electrician, Plumber, Cleaning..."
                  value={formData.serviceType}
                  onChange={handleChange}
                  required
                />
              </div>
            ) : null}
          </div>

          <label htmlFor="register-address">Address</label>
          <textarea
            id="register-address"
            name="address"
            rows="4"
            placeholder="Enter your full address"
            value={formData.address}
            onChange={handleChange}
            required
          />

          {error ? <p className="form-error">{error}</p> : null}

          <button type="submit" className="btn btn-primary full-width" disabled={loading}>
            {loading ? 'Creating your account...' : 'Create account'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default Register;
