import React, { useMemo } from 'react';

const formatPrice = (value) => `Rs. ${value}`;

function getSlotStartTime(slot) {
  if (!slot || typeof slot !== 'string') {
    return '';
  }

  return slot.split('-')[0].trim();
}

function calculateEndTime(startTime, durationHours) {
  if (!startTime) {
    return '--';
  }

  const [hours = '0', minutes = '0'] = startTime.split(':');
  const endDate = new Date();
  endDate.setHours(Number(hours), Number(minutes), 0, 0);
  endDate.setMinutes(endDate.getMinutes() + Number(durationHours || 0) * 60);

  return endDate.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function BookingModal({
  isOpen,
  provider,
  formData,
  availableSlots = [],
  selectedDateLabel = '',
  slotsLoading = false,
  slotsError = '',
  onChange,
  onSlotSelect,
  onClose,
  onSubmit,
}) {
  const hourlyRate = Number(provider?.pricePerHour || provider?.price || 0);
  const durationHours = Number(formData.durationHours || 1);
  const startTime = formData.startTime || getSlotStartTime(formData.selectedSlot);

  const bookingSummary = useMemo(
    () => ({
      endTime: calculateEndTime(startTime, durationHours),
      totalPrice: hourlyRate * durationHours,
    }),
    [durationHours, hourlyRate, startTime]
  );

  if (!isOpen || !provider) {
    return null;
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="booking-modal modal-animated" onClick={(event) => event.stopPropagation()}>
        <div className="booking-modal-header">
          <div>
            <p className="eyebrow">Complete Booking</p>
            <h2>{provider.name}</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>
            x
          </button>
        </div>

        <form className="booking-form" onSubmit={onSubmit}>
          <label htmlFor="service">Service</label>
          <input
            id="service"
            name="service"
            value={formData.service}
            onChange={onChange}
            required
          />

          <div className="booking-form-grid">
            <div>
              <label htmlFor="date">Date</label>
              <input
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={onChange}
                required
              />
            </div>
            <div>
              <label htmlFor="durationHours">Duration (hours)</label>
              <input
                id="durationHours"
                name="durationHours"
                type="number"
                min="1"
                max="24"
                value={formData.durationHours}
                onChange={onChange}
                required
              />
            </div>
          </div>

          <div className="booking-slot-panel">
            <div className="booking-slot-header">
              <strong>Available slots</strong>
              <span>{selectedDateLabel || 'Select a date to view slots'}</span>
            </div>

            {slotsLoading ? <p className="booking-slot-status">Loading slots...</p> : null}
            {!slotsLoading && slotsError ? <p className="booking-slot-status error">{slotsError}</p> : null}

            {!slotsLoading && !slotsError ? (
              availableSlots.length > 0 ? (
                <div className="slot-grid">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={
                        formData.selectedSlot === slot ? 'slot-button slot-button-active' : 'slot-button'
                      }
                      onClick={() => onSlotSelect(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="booking-slot-status">No slots available for this date.</p>
              )
            ) : null}
          </div>

          <div className="booking-form-grid">
            <div>
              <label htmlFor="startTime">Start time</label>
              <input id="startTime" value={startTime || '--'} readOnly />
            </div>
            <div>
              <label htmlFor="endTime">Ends at</label>
              <input id="endTime" value={bookingSummary.endTime} readOnly />
            </div>
          </div>

          <label htmlFor="address">Address</label>
          <textarea
            id="address"
            name="address"
            rows="4"
            value={formData.address}
            onChange={onChange}
            placeholder="Enter full service address"
            required
          />

          <div className="booking-price-panel">
            <div className="booking-price-stat">
              <span>Rate</span>
              <strong>{formatPrice(hourlyRate)}/hour</strong>
            </div>
            <div className="booking-price-stat">
              <span>Total</span>
              <strong>{formatPrice(bookingSummary.totalPrice)}</strong>
            </div>
          </div>

          <div className="booking-modal-footer">
            <div className="booking-price-chip">{formatPrice(bookingSummary.totalPrice)}</div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!formData.selectedSlot || slotsLoading}
            >
              Proceed to Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default React.memo(BookingModal);
