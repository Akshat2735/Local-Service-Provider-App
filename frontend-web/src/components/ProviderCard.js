import React from 'react';

function ProviderCard({
  provider,
  onSelect,
  isSelected,
  onBook,
  onChat,
  bookingLoading,
}) {
  const handleSelect = () => {
    if (onSelect) {
      onSelect(provider);
    }
  };

  return (
    <article
      className={isSelected ? 'provider-card provider-card-selected' : 'provider-card'}
      onClick={handleSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleSelect();
        }
      }}
    >
      <div className="provider-card-glow" />

      <div className="provider-card-header">
        <div className="provider-avatar">{provider.imageLabel}</div>
        <div className="provider-card-heading">
          <div className="provider-card-top">
            <span className="provider-tag">
              {provider.categoryIcon} {provider.serviceType}
            </span>
            {provider.isTopRated ? <span className="provider-badge">Top rated</span> : null}
          </div>
          <h3>{provider.name}</h3>
          <p className="provider-location">
            {provider.area} {provider.distanceText ? `| ${provider.distanceText} away` : ''}
          </p>
        </div>
      </div>

      <div className="provider-highlight-row">
        <span className="provider-highlight">
          {provider.experienceLabel || 'Verified local pro'}
        </span>
        <span className="provider-highlight">{provider.responseTime || 'Quick response'}</span>
      </div>

      <div className="provider-meta">
        <div>
          <span className="meta-label">Rating</span>
          <strong>{provider.ratingValue || provider.rating || provider.averageRating || 0}/5</strong>
        </div>
        <div>
          <span className="meta-label">Rate</span>
          <strong>{provider.hourlyPriceLabel || provider.priceLabel}/hour</strong>
        </div>
        <div>
          <span className="meta-label">Distance</span>
          <strong>{provider.distanceText || 'Calculating...'}</strong>
        </div>
        <div>
          <span className="meta-label">Availability</span>
          <strong>{typeof provider.availability === 'string' ? provider.availability : 'Available today'}</strong>
        </div>
      </div>

      <div className="provider-card-actions">
        <button
          type="button"
          className="btn btn-secondary provider-secondary-cta"
          onClick={(event) => {
            event.stopPropagation();
            if (onChat) {
              onChat(provider);
            }
          }}
        >
          Chat with Provider
        </button>
        <button
          type="button"
          className={provider.isBooked ? 'btn btn-success provider-cta' : 'btn btn-primary provider-cta'}
          disabled={bookingLoading}
          onClick={(event) => {
            event.stopPropagation();
            if (onBook) {
              onBook(provider);
            }
          }}
        >
          {bookingLoading ? 'Booking...' : provider.isBooked ? 'Booked' : 'Book Now'}
        </button>
      </div>
    </article>
  );
}

export default React.memo(ProviderCard);
