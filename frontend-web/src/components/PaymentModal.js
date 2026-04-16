import React, { useEffect, useState } from 'react';

function PaymentModal({ isOpen, amount, onClose, onSuccess }) {
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setProcessing(false);
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handlePayNow = async () => {
    setProcessing(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setProcessing(false);
    onSuccess();
  };

  return (
    <div className="modal-overlay" onClick={processing ? undefined : onClose}>
      <div className="payment-modal modal-animated" onClick={(event) => event.stopPropagation()}>
        <div className="payment-modal-header">
          <div>
            <p className="eyebrow">SmartLocal Payment (Demo)</p>
            <h2>Amount: {amount}</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={processing}
          >
            x
          </button>
        </div>

        <div className="payment-modal-body">
          <p>Confirm this demo payment to complete your booking.</p>
          {processing ? (
            <div className="payment-processing-block">
              <div className="payment-spinner" />
              <span>Securing your booking and processing payment...</span>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className="btn btn-primary full-width"
          onClick={handlePayNow}
          disabled={processing}
        >
          {processing ? 'Processing Payment...' : 'Pay Now'}
        </button>
      </div>
    </div>
  );
}

export default React.memo(PaymentModal);
