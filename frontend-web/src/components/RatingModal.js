import React from 'react';

function RatingModal({
  isOpen,
  providerName,
  rating,
  review,
  submitting,
  onRatingChange,
  onReviewChange,
  onClose,
  onSubmit,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal-overlay" onClick={submitting ? undefined : onClose}>
      <div className="payment-modal modal-animated rating-modal" onClick={(event) => event.stopPropagation()}>
        <div className="payment-modal-header">
          <div>
            <p className="eyebrow">Rate Provider</p>
            <h2>{providerName}</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={submitting}
          >
            x
          </button>
        </div>

        <form className="rating-form" onSubmit={onSubmit}>
          <div className="rating-stars" role="radiogroup" aria-label="Rate provider">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className={value <= rating ? 'rating-star active' : 'rating-star'}
                onClick={() => onRatingChange(value)}
                aria-label={`${value} star${value > 1 ? 's' : ''}`}
              >
                ★
              </button>
            ))}
          </div>

          <label htmlFor="provider-review">Review</label>
          <textarea
            id="provider-review"
            rows="4"
            value={review}
            onChange={(event) => onReviewChange(event.target.value)}
            placeholder="Optional review"
          />

          <button type="submit" className="btn btn-primary full-width" disabled={submitting || !rating}>
            {submitting ? 'Saving rating...' : 'Submit rating'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default React.memo(RatingModal);
