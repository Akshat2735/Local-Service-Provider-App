import React, { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/api';

const formatPriceInr = (value) => `\u20B9${value}`;

function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [providers, setProviders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    const fetchAdminData = async () => {
      try {
        const [usersResponse, providersResponse, bookingsResponse] = await Promise.all([
          adminApi.getUsers(),
          adminApi.getProviders(),
          adminApi.getBookings(),
        ]);

        if (mounted) {
          setUsers(usersResponse.data);
          setProviders(providersResponse.data);
          setBookings(bookingsResponse.data);
        }
      } catch (requestError) {
        if (mounted) {
          setError(requestError.response?.data?.message || 'Unable to load admin data.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchAdminData();

    return () => {
      mounted = false;
    };
  }, []);

  const totalRevenue = useMemo(
    () =>
      bookings.reduce((total, booking) => {
        if (booking.paymentStatus === 'paid') {
          return total + (booking.price || 0);
        }

        return total;
      }, 0),
    [bookings]
  );

  return (
    <section className="page">
      <div className="container admin-layout">
        <div className="section-header">
          <h2>Admin Dashboard</h2>
          <p>Users, providers, bookings, and revenue in one polished control center.</p>
        </div>

        {loading ? <div className="status-card">Loading admin dashboard...</div> : null}
        {error ? <div className="status-card error">{error}</div> : null}

        {!loading && !error ? (
          <>
            <div className="admin-stats-grid">
              <div className="stat-card stat-card-emphasis">
                <span>Total Users</span>
                <strong>{users.length}</strong>
              </div>
              <div className="stat-card stat-card-emphasis">
                <span>Total Bookings</span>
                <strong>{bookings.length}</strong>
              </div>
              <div className="stat-card stat-card-emphasis">
                <span>Total Revenue</span>
                <strong>{formatPriceInr(totalRevenue)}</strong>
              </div>
            </div>

            <div className="admin-table-card">
              <h3>Bookings</h3>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Provider</th>
                      <th>Service</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => (
                      <tr key={booking._id}>
                        <td>{booking.userId?.name || 'Unknown'}</td>
                        <td>{booking.providerId?.name || 'Unknown'}</td>
                        <td>{booking.service}</td>
                        <td>{formatPriceInr(booking.price || 0)}</td>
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
                        <td>{booking.paymentStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-table-card">
              <h3>Providers</h3>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Service</th>
                      <th>Price</th>
                      <th>Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {providers.map((provider) => (
                      <tr key={provider._id}>
                        <td>{provider.name}</td>
                        <td>{provider.service}</td>
                        <td>{formatPriceInr(provider.price)}</td>
                        <td>{provider.rating}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}

export default AdminDashboard;
