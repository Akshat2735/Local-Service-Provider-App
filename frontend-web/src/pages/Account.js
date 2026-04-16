import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const LOCAL_BOOKINGS_KEY = 'smartlocal_local_bookings';
const PROFILE_DETAILS_KEY = 'smartlocal_profile_details';

function readLocalBookings() {
  const value = localStorage.getItem(LOCAL_BOOKINGS_KEY);
  return value ? JSON.parse(value) : [];
}

function Account() {
  const navigate = useNavigate();
  const location = useLocation();
  const storedUser = useMemo(() => {
    const value = localStorage.getItem('smartlocal_user');
    return value ? JSON.parse(value) : null;
  }, []);
  const [formData, setFormData] = useState({
    name: storedUser?.name || '',
    email: storedUser?.email || '',
    phone: storedUser?.phone || '',
    address: storedUser?.address || '',
    savedLocation: storedUser?.savedLocation || 'Chennai',
  });
  const [message, setMessage] = useState(location.state?.message || '');
  const [bookingHistory, setBookingHistory] = useState([]);

  useEffect(() => {
    setBookingHistory(readLocalBookings());
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
    setMessage('');
  };

  const handleSave = (event) => {
    event.preventDefault();

    const profileDetails = JSON.parse(localStorage.getItem(PROFILE_DETAILS_KEY) || '{}');
    const updatedDetails = {
      phone: formData.phone,
      address: formData.address,
      savedLocation: formData.savedLocation,
      role: storedUser?.role || 'user',
      serviceType: storedUser?.serviceType || '',
    };

    profileDetails[formData.email] = updatedDetails;
    localStorage.setItem(PROFILE_DETAILS_KEY, JSON.stringify(profileDetails));

    const updatedUser = {
      ...(storedUser || {}),
      name: formData.name,
      email: formData.email,
      ...updatedDetails,
    };

    localStorage.setItem('smartlocal_user', JSON.stringify(updatedUser));
    setMessage('Profile updated successfully.');
  };

  const handleLogout = () => {
    localStorage.removeItem('smartlocal_token');
    localStorage.removeItem('smartlocal_user');
    navigate('/login');
  };

  const lastBooking = bookingHistory[0] || null;
  const handleEditProfile = () => {
    document.getElementById('account-profile-form')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <section className="page">
      <div className="container account-page-layout">
        <div className="account-sidebar">
          <div className="profile-card account-card">
            <div className="account-avatar">{formData.name?.charAt(0) || 'S'}</div>
            <p className="eyebrow">Account</p>
            <h1>{formData.name || 'SmartLocal User'}</h1>
            <p>Keep your profile details updated for faster and smoother bookings.</p>
            <div className="profile-chip">{storedUser?.role || 'user'}</div>
            <div className="account-profile-meta">
              <span>{formData.email}</span>
              <span>{formData.phone || 'No phone saved'}</span>
            </div>
            <button type="button" className="btn btn-primary full-width" onClick={handleEditProfile}>
              Edit profile
            </button>
          </div>

          <div className="booking-panel">
            <div className="section-header">
              <h2>Account insights</h2>
              <p>Your saved details and usage summary.</p>
            </div>

            <div className="stats-stack">
              <div className="stat-card stat-card-emphasis">
                <span>Total bookings</span>
                <strong>{bookingHistory.length}</strong>
              </div>
              <div className="stat-card stat-card-emphasis">
                <span>Last booking</span>
                <strong>{lastBooking?.service || 'None yet'}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="account-main">
          <form
            id="account-profile-form"
            className="booking-panel account-form-card"
            onSubmit={handleSave}
          >
            <div className="section-header">
              <div>
                <p className="eyebrow">Profile</p>
                <h2>Your profile details</h2>
              </div>
              <p>Edit your information anytime.</p>
            </div>

            <div className="form-grid">
              <div>
                <label htmlFor="account-name">Name</label>
                <input
                  id="account-name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label htmlFor="account-email">Email</label>
                <input
                  id="account-email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label htmlFor="account-phone">Phone number</label>
                <input
                  id="account-phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label htmlFor="account-location">Saved location</label>
                <input
                  id="account-location"
                  name="savedLocation"
                  value={formData.savedLocation}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <label htmlFor="account-address">Address</label>
            <textarea
              id="account-address"
              name="address"
              rows="4"
              value={formData.address}
              onChange={handleChange}
              required
            />

            {message ? <div className="status-card success">{message}</div> : null}

            <div className="account-actions">
              <button type="submit" className="btn btn-primary">
                Save changes
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </form>

          <div className="booking-panel">
            <div className="section-header">
              <h2>Saved profile information</h2>
              <p>Details you can reference quickly during demos.</p>
            </div>

            <div className="activity-list">
              <div className="activity-item">
                <strong>Email</strong>
                <p>{formData.email}</p>
              </div>
              <div className="activity-item">
                <strong>Phone number</strong>
                <p>{formData.phone || 'Not added yet'}</p>
              </div>
              <div className="activity-item">
                <strong>Address</strong>
                <p>{formData.address || 'No address saved yet'}</p>
              </div>
              <div className="activity-item">
                <strong>Saved location</strong>
                <p>{formData.savedLocation}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Account;
