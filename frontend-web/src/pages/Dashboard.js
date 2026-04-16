import React, { useEffect, useMemo, useState } from 'react';
import { bookingsApi } from '../services/api';

const formatPriceInr = (value) => `\u20B9${value}`;
const LOCAL_BOOKINGS_KEY = 'smartlocal_local_bookings';

function readLocalBookings() {
  const value = localStorage.getItem(LOCAL_BOOKINGS_KEY);
  return value ? JSON.parse(value) : [];
}

function Dashboard() {
  const [bookingHistory, setBookingHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const user = useMemo(() => {
    const storedUser = localStorage.getItem('smartlocal_user');

    if (!storedUser) {
      return {
        name: 'Guest User',
        email: 'guest@smartlocal.com',
        location: 'Your City',
      };
    }

    return JSON.parse(storedUser);
  }, []);

  useEffect(() => {
    let mounted = true;

    const fetchBookings = async () => {
      try {
        const response = await bookingsApi.getUserHistory();

        if (mounted) {
          setBookingHistory([...readLocalBookings(), ...response.data]);
        }
      } catch (requestError) {
        if (mounted) {
          setBookingHistory(readLocalBookings());
          setError(requestError.response?.data?.message || '');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchBookings();

    return () => {
      mounted = false;
    };
  }, []);

  const upcomingBookings = bookingHistory.filter(
    (item) =>
      item.status === 'pending' ||
      item.status === 'accepted' ||
      item.status === 'confirmed'
  );
  const recentActivity = bookingHistory.slice(0, 3);
  const totalSpent = bookingHistory.reduce((total, booking) => total + (booking.price || 0), 0);

  return (
    <section className="page">
      <div className="container dashboard-stack">
        <div className="dashboard-summary">
          <div className="section-header">
            <div>
              <p className="eyebrow">Dashboard</p>
              <h2>Your bookings overview</h2>
            </div>
            <p>Track totals, recent activity, and all upcoming service visits.</p>
          </div>
          <div className="quick-stats">
            <div className="stat-card stat-card-emphasis">
              <span>Total bookings</span>
              <strong>{bookingHistory.length}</strong>
            </div>
            <div className="stat-card stat-card-emphasis">
              <span>Upcoming services</span>
              <strong>{upcomingBookings.length}</strong>
            </div>
            <div className="stat-card stat-card-emphasis">
              <span>Total spent</span>
              <strong>{formatPriceInr(totalSpent)}</strong>
            </div>
          </div>
        </div>

        <div className="dashboard-secondary-grid">
          <div className="booking-panel">
            <div className="section-header">
              <h2>Recent activity</h2>
              <p>Latest booking updates from your account.</p>
            </div>

            {recentActivity.length > 0 ? (
              <div className="activity-list">
                {recentActivity.map((booking) => (
                  <div key={`activity-${booking._id}`} className="activity-item">
                    <strong>{booking.providerId?.name || booking.service}</strong>
                    <p>
                      {booking.service} scheduled for{' '}
                      {new Date(booking.date).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="status-card">No recent activity yet.</div>
            )}
          </div>

          <div className="booking-panel">
            <div className="section-header">
              <h2>Account snapshot</h2>
              <p>Your current SmartLocal account at a glance.</p>
            </div>

            <div className="activity-list">
              <div className="activity-item">
                <strong>{user.name}</strong>
                <p>{user.email}</p>
              </div>
              <div className="activity-item">
                <strong>Location</strong>
                <p>{typeof user.location === 'string' ? user.location : 'India'}</p>
              </div>
              <div className="activity-item">
                <strong>Status</strong>
                <p>Active SmartLocal user</p>
              </div>
            </div>
          </div>
        </div>

        <div className="booking-panel">
          <div className="section-header">
            <h2>Booking history</h2>
            <p>Track provider, status, date, and INR pricing in one place.</p>
          </div>

          {loading ? <div className="status-card">Loading booking history...</div> : null}
          {error ? <div className="status-card error">{error}</div> : null}

          {!loading && !error ? (
            bookingHistory.length > 0 ? (
              <div className="dashboard-table-shell">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Provider</th>
                      <th>Service</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Price</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookingHistory.map((booking) => (
                      <tr key={booking._id}>
                        <td>{booking.providerId?.name || 'Provider unavailable'}</td>
                        <td>{booking.service}</td>
                        <td>{new Date(booking.date).toLocaleDateString()}</td>
                        <td>{booking.time}</td>
                        <td>{formatPriceInr(booking.price)}</td>
                        <td>
                          <span
                            className={
                              booking.status === 'completed'
                                ? 'status-badge done'
                                : 'status-badge upcoming'
                            }
                          >
                            {booking.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="status-card">No bookings yet. Book a provider from Home.</div>
            )
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default Dashboard;
