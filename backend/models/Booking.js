const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
    },
    service: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
    },
    time: {
      type: String,
      required: true,
      trim: true,
    },
    durationHours: {
      type: Number,
      required: true,
      min: 1,
      max: 24,
    },
    selectedSlot: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending',
    },
    invoiceGenerated: {
      type: Boolean,
      default: false,
    },
    invoiceId: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.pre('validate', function syncLegacyBookingFields(next) {
  if (!this.startTime && this.time) {
    this.startTime = this.time;
  }

  if (!this.time && this.startTime) {
    this.time = this.startTime;
  }

  if (!this.durationHours) {
    this.durationHours = 1;
  }

  if (!this.selectedSlot && this.startTime) {
    this.selectedSlot = this.startTime;
  }

  if (typeof this.totalPrice !== 'number' && typeof this.price === 'number') {
    this.totalPrice = this.price;
  }

  if (typeof this.price !== 'number' && typeof this.totalPrice === 'number') {
    this.price = this.totalPrice;
  }

  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
