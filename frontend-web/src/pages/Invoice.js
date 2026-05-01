import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { bookingsApi } from '../services/api';

const formatPrice = (value) => `Rs. ${value}`;

function formatDate(dateValue) {
  if (!dateValue) {
    return '--';
  }

  return new Date(dateValue).toLocaleDateString();
}

function Invoice() {
  const navigate = useNavigate();
  const location = useLocation();
  const { bookingId } = useParams();
  const [invoice, setInvoice] = useState(location.state?.invoice || null);
  const [loading, setLoading] = useState(!location.state?.invoice);
  const [error, setError] = useState('');

  useEffect(() => {
    if (invoice) {
      return;
    }

    let mounted = true;

    const fetchInvoice = async () => {
      try {
        const response = await bookingsApi.getInvoice(bookingId);

        if (mounted) {
          setInvoice(response.data.invoice);
        }
      } catch (requestError) {
        if (mounted) {
          setError(requestError.response?.data?.message || 'Unable to load invoice.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchInvoice();

    return () => {
      mounted = false;
    };
  }, [bookingId, invoice]);

  const invoiceRows = useMemo(
    () => [
      ['Invoice ID', invoice?.invoiceId],
      ['Booking ID', invoice?.bookingId],
      ['User Name', invoice?.userName],
      ['Provider Name', invoice?.providerName],
      ['Service Type', invoice?.serviceType],
      ['Date', formatDate(invoice?.date)],
      ['Slot', invoice?.slot || '--'],
      ['Duration', `${invoice?.durationHours || 0} hour(s)`],
      ['Rate Per Hour', formatPrice(invoice?.ratePerHour || 0)],
      ['Total Price', formatPrice(invoice?.totalPrice || 0)],
      ['Status', invoice?.status || '--'],
    ],
    [invoice]
  );

  const handleDownloadPdf = () => {
    if (!invoice) {
      return;
    }

    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text('SmartLocal Invoice', 20, 20);
    doc.setFontSize(11);
    doc.text(`Invoice ID: ${invoice.invoiceId}`, 20, 30);

    let currentY = 42;
    invoiceRows.forEach(([label, value]) => {
      doc.setFont(undefined, 'bold');
      doc.text(`${label}:`, 20, currentY);
      doc.setFont(undefined, 'normal');
      doc.text(String(value || '--'), 70, currentY);
      currentY += 8;
    });

    doc.save(`${invoice.invoiceId || `invoice-${bookingId}`}.pdf`);
  };

  return (
    <section className="page">
      <div className="container invoice-shell">
        <div className="booking-panel invoice-card">
          <div className="section-header">
            <div>
              <p className="eyebrow">Invoice</p>
              <h2>Booking Invoice</h2>
            </div>
            <p>Review and download your booking invoice.</p>
          </div>

          {loading ? <div className="status-card">Loading invoice...</div> : null}
          {error ? <div className="status-card error">{error}</div> : null}

          {!loading && !error && invoice ? (
            <>
              <div className="invoice-grid">
                {invoiceRows.map(([label, value]) => (
                  <div key={label} className="invoice-item">
                    <span>{label}</span>
                    <strong>{value || '--'}</strong>
                  </div>
                ))}
              </div>

              <div className="invoice-actions">
                <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
                  Back to Dashboard
                </button>
                <button type="button" className="btn btn-primary" onClick={handleDownloadPdf}>
                  Download PDF
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default Invoice;
