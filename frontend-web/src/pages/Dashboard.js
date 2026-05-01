import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import RatingModal from '../components/RatingModal';
import { bookingsApi, providersApi } from '../services/api';

const formatPrice = (value) => `Rs. ${value}`;
const LOCAL_BOOKINGS_KEY = 'smartlocal_local_bookings';
const LOCAL_PROVIDER_OVERRIDES_KEY = 'smartlocal_provider_overrides';

function readLocalBookings() {
  const value = localStorage.getItem(LOCAL_BOOKINGS_KEY);
  return value ? JSON.parse(value) : [];
}

function writeLocalBookings(bookings) {
  localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings));
}

function readProviderOverrides() {
  const value = localStorage.getItem(LOCAL_PROVIDER_OVERRIDES_KEY);
  return value ? JSON.parse(value) : {};
}

function writeProviderOverride(provider) {
  const currentOverrides = readProviderOverrides();
  currentOverrides[provider.id || provider._id] = provider;
  localStorage.setItem(LOCAL_PROVIDER_OVERRIDES_KEY, JSON.stringify(currentOverrides));
}

function getBookingProviderId(booking) {
  return booking.providerId?._id || booking.providerId?.id || booking.providerId;
}

function formatInvoiceData(booking, currentUser) {
  const providerId = getBookingProviderId(booking);
  return {
    invoiceId: booking.invoiceId || `INV-${String(booking._id).slice(-6).toUpperCase()}`,
    bookingId: booking._id,
    userName: currentUser?.name || 'SmartLocal User',
    providerName: booking.providerId?.name || 'Provider',
    serviceType: booking.service,
    date: booking.date,
    slot: booking.selectedSlot || booking.startTime || booking.time || '--',
    durationHours: booking.durationHours || 1,
    ratePerHour:
      Number(booking.providerId?.pricePerHour || 0) ||
      Math.round(Number(booking.totalPrice || booking.price || 0) / Math.max(Number(booking.durationHours || 1), 1)),
    totalPrice: booking.totalPrice || booking.price || 0,
    status: booking.status,
    providerId,
  };
}

function getUpdatedDemoProvider(booking, rating, review) {
  const providerId = getBookingProviderId(booking);
  const currentOverrides = readProviderOverrides();
  const currentProvider = currentOverrides[providerId] || booking.providerId || {};
  const existingCount = Number(currentProvider.ratingsCount || currentProvider.ratings?.length || 1);
  const existingAverage = Number(
    currentProvider.averageRating ||
      currentProvider.rating ||
      booking.providerId?.averageRating ||
      booking.providerId?.rating ||
      0
  );
  const totalScore = existingAverage * existingCount + rating;
  const nextCount = existingCount + 1;
  const nextAverage = Number((totalScore / nextCount).toFixed(1));

  return {
    ...currentProvider,
    ...booking.providerId,
    id: providerId,
    averageRating: nextAverage,
    rating: nextAverage,
    ratingsCount: nextCount,
    ratings: [
      ...(currentProvider.ratings || []),
      {
        score: rating,
        review,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function downloadInvoicePdf(invoice) {
  const doc = new jsPDF();

  doc.setFontSize(20);
  doc.text('SmartLocal Invoice', 20, 20);
  doc.setFontSize(11);
  doc.text(`Invoice ID: ${invoice.invoiceId}`, 20, 30);

  const invoiceRows = [
    ['Invoice ID', invoice.invoiceId],
    ['Booking ID', invoice.bookingId],
    ['User Name', invoice.userName],
    ['Provider Name', invoice.providerName],
    ['Service Type', invoice.serviceType],
    ['Date', new Date(invoice.date).toLocaleDateString()],
    ['Slot', invoice.slot || '--'],
    ['Duration', `${invoice.durationHours || 0} hour(s)`],
    ['Rate Per Hour', formatPrice(invoice.ratePerHour || 0)],
    ['Total Price', formatPrice(invoice.totalPrice || 0)],
    ['Status', invoice.status || '--'],
  ];

  let currentY = 42;
  invoiceRows.forEach(([label, value]) => {
    doc.setFont(undefined, 'bold');
    doc.text(`${label}:`, 20, currentY);
    doc.setFont(undefined, 'normal');
    doc.text(String(value || '--'), 70, currentY);
    currentY += 8;
  });

  doc.save(`${invoice.invoiceId || `invoice-${invoice.bookingId}`}.pdf`);
}

function Dashboard() {
  const navigate = useNavigate();
  const [bookingHistory, setBookingHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [pendingRatingBooking, setPendingRatingBooking] = useState(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState('');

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

  const totalSpent = useMemo(
    () => bookingHistory.reduce((total, booking) => total + (booking.totalPrice || booking.price || 0), 0),
    [bookingHistory]
  );

  const activeBookings = useMemo(
    () => bookingHistory.filter((item) => ['pending', 'accepted', 'confirmed'].includes(item.status)),
    [bookingHistory]
  );

  const completedBookings = useMemo(
    () => bookingHistory.filter((item) => item.status === 'completed'),
    [bookingHistory]
  );

  const recentActivity = bookingHistory.slice(0, 3);

  const updateBookingInState = (updatedBooking) => {
    setBookingHistory((currentHistory) =>
      currentHistory.map((booking) =>
        booking._id === updatedBooking._id ? { ...booking, ...updatedBooking } : booking
      )
    );
    window.dispatchEvent(
      new CustomEvent('smartlocal:booking-updated', {
        detail: updatedBooking,
      })
    );
  };

  const updateLocalBooking = (bookingId, payload) => {
    const localBookings = readLocalBookings().map((booking) =>
      booking._id === bookingId ? { ...booking, ...payload } : booking
    );
    writeLocalBookings(localBookings);
    const updatedBooking = localBookings.find((booking) => booking._id === bookingId);

    if (updatedBooking) {
      updateBookingInState(updatedBooking);
    }

    return updatedBooking;
  };

  const handleCancelBooking = async (booking) => {
    try {
      setActionLoadingId(booking._id);
      setError('');
      setStatusMessage('');

      if (String(booking._id).startsWith('local-')) {
        updateLocalBooking(booking._id, { status: 'cancelled' });
      } else {
        const response = await bookingsApi.cancel(booking._id);
        updateBookingInState(response.data.booking);
      }

      setStatusMessage('Booking Cancelled Successfully');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to cancel booking.');
    } finally {
      setActionLoadingId('');
    }
  };

  const handleCompleteBooking = async (booking) => {
    try {
      setActionLoadingId(booking._id);
      setError('');
      setStatusMessage('');

      let updatedBooking = booking;

      if (String(booking._id).startsWith('local-')) {
        updatedBooking = updateLocalBooking(booking._id, { status: 'completed' }) || booking;
      } else {
        const response = await bookingsApi.complete(booking._id);
        updatedBooking = response.data.booking;
        updateBookingInState(updatedBooking);
      }

      setStatusMessage('Service marked as completed');
      setPendingRatingBooking(updatedBooking);
      setRatingValue(0);
      setReviewText('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to complete booking.');
    } finally {
      setActionLoadingId('');
    }
  };

  const handleSubmitRating = async (event) => {
    event.preventDefault();

    if (!pendingRatingBooking || !ratingValue) {
      return;
    }

    try {
      setRatingSubmitting(true);
      setError('');
      setStatusMessage('');

      const providerId = getBookingProviderId(pendingRatingBooking);
      let updatedProvider;

      if (String(providerId).startsWith('demo-')) {
        updatedProvider = getUpdatedDemoProvider(pendingRatingBooking, ratingValue, reviewText);
        writeProviderOverride(updatedProvider);
      } else {
        const response = await providersApi.rate(providerId, {
          rating: ratingValue,
          review: reviewText,
        });
        updatedProvider = response.data.provider;
      }

      window.dispatchEvent(
        new CustomEvent('smartlocal:provider-updated', {
          detail: {
            ...updatedProvider,
            id: updatedProvider.id || updatedProvider._id || providerId,
          },
        })
      );

      setStatusMessage('Provider rated successfully');
      setPendingRatingBooking(null);
      setRatingValue(0);
      setReviewText('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save rating.');
    } finally {
      setRatingSubmitting(false);
    }
  };

  const handleViewInvoice = async (booking) => {
    try {
      setActionLoadingId(booking._id);
      setError('');
      let invoice = formatInvoiceData(booking, user);

      if (String(booking._id).startsWith('local-')) {
        updateLocalBooking(booking._id, {
          invoiceGenerated: true,
          invoiceId: invoice.invoiceId,
        });
      } else {
        const response = await bookingsApi.getInvoice(booking._id);
        invoice = response.data.invoice;
        updateBookingInState(response.data.booking);
      }

      navigate(`/invoice/${booking._id}`, {
        state: { invoice },
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to generate invoice.');
    } finally {
      setActionLoadingId('');
    }
  };

  const handleDownloadInvoice = async (booking) => {
    try {
      setActionLoadingId(booking._id);
      setError('');
      let invoice = formatInvoiceData(booking, user);

      if (String(booking._id).startsWith('local-')) {
        updateLocalBooking(booking._id, {
          invoiceGenerated: true,
          invoiceId: invoice.invoiceId,
        });
      } else {
        const response = await bookingsApi.getInvoice(booking._id);
        invoice = response.data.invoice;
        updateBookingInState(response.data.booking);
      }

      downloadInvoicePdf(invoice);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to download invoice.');
    } finally {
      setActionLoadingId('');
    }
  };

  return (
    <section className="page">
      <div className="container dashboard-stack">
        <div className="dashboard-summary">
          <div className="section-header">
            <div>
              <p className="eyebrow">Dashboard</p>
              <h2>Your bookings overview</h2>
            </div>
            <p>Track totals, active services, spending, and booking lifecycle updates.</p>
          </div>
          <div className="quick-stats">
            <div className="stat-card stat-card-emphasis">
              <span>Total bookings</span>
              <strong>{bookingHistory.length}</strong>
            </div>
            <div className="stat-card stat-card-emphasis">
              <span>Active services</span>
              <strong>{activeBookings.length}</strong>
            </div>
            <div className="stat-card stat-card-emphasis">
              <span>Total spent</span>
              <strong>{formatPrice(totalSpent)}</strong>
            </div>
          </div>
        </div>

        {statusMessage ? <div className="status-card success">{statusMessage}</div> : null}
        {error ? <div className="status-card error">{error}</div> : null}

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
                      {booking.service} scheduled for {new Date(booking.date).toLocaleDateString()}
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
                <p>{typeof user.savedLocation === 'string' ? user.savedLocation : 'India'}</p>
              </div>
              <div className="activity-item">
                <strong>Completed services</strong>
                <p>{completedBookings.length}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="booking-panel">
          <div className="section-header">
            <h2>Booking history</h2>
            <p>Track status, duration, total, and manage each booking lifecycle.</p>
          </div>

          {loading ? <div className="status-card">Loading booking history...</div> : null}

          {!loading && !error ? (
            bookingHistory.length > 0 ? (
              <div className="dashboard-table-shell">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Provider</th>
                      <th>Service</th>
                      <th>Date</th>
                      <th>Slot</th>
                      <th>Hours</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookingHistory.map((booking) => {
                      const isActive = ['pending', 'accepted', 'confirmed'].includes(booking.status);
                      const isLoading = actionLoadingId === booking._id;

                      return (
                        <tr key={booking._id}>
                          <td>{booking.providerId?.name || 'Provider unavailable'}</td>
                          <td>{booking.service}</td>
                          <td>{new Date(booking.date).toLocaleDateString()}</td>
                          <td>{booking.selectedSlot || booking.startTime || booking.time}</td>
                          <td>{booking.durationHours || 1}</td>
                          <td>{formatPrice(booking.totalPrice || booking.price || 0)}</td>
                          <td>
                            <span
                              className={
                                booking.status === 'completed'
                                  ? 'status-badge done'
                                  : booking.status === 'cancelled'
                                    ? 'status-badge cancelled'
                                    : 'status-badge upcoming'
                              }
                            >
                              {booking.status}
                            </span>
                          </td>
                          <td>
                            <div className="dashboard-actions">
                              {isActive ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-secondary dashboard-action-button"
                                    onClick={() => handleCancelBooking(booking)}
                                    disabled={isLoading}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-primary dashboard-action-button"
                                    onClick={() => handleCompleteBooking(booking)}
                                    disabled={isLoading}
                                  >
                                    Mark as Completed
                                  </button>
                                </>
                              ) : booking.status === 'completed' ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-secondary dashboard-action-button"
                                    onClick={() => {
                                      setPendingRatingBooking(booking);
                                      setRatingValue(0);
                                      setReviewText('');
                                    }}
                                    disabled={isLoading}
                                  >
                                    Rate Provider
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-primary dashboard-action-button"
                                    onClick={() => handleViewInvoice(booking)}
                                    disabled={isLoading}
                                  >
                                    View Invoice
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary dashboard-action-button"
                                    onClick={() => handleDownloadInvoice(booking)}
                                    disabled={isLoading}
                                  >
                                    Download Invoice
                                  </button>
                                </>
                              ) : (
                                <span className="dashboard-action-muted">No actions</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="status-card">No bookings yet. Book a provider from Home.</div>
            )
          ) : null}
        </div>
      </div>

      <RatingModal
        isOpen={Boolean(pendingRatingBooking)}
        providerName={pendingRatingBooking?.providerId?.name || 'Provider'}
        rating={ratingValue}
        review={reviewText}
        submitting={ratingSubmitting}
        onRatingChange={setRatingValue}
        onReviewChange={setReviewText}
        onClose={() => setPendingRatingBooking(null)}
        onSubmit={handleSubmitRating}
      />
    </section>
  );
}

export default Dashboard;
