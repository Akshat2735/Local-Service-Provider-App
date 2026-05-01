const mongoose = require('mongoose');

const providerRatingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    review: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const providerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    service: {
      type: String,
      required: true,
      trim: true,
    },
    pricePerHour: {
      type: Number,
      required: true,
      min: 0,
    },
    price: {
      type: Number,
      min: 0,
      default: function setDefaultPrice() {
        return this.pricePerHour;
      },
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratings: {
      type: [providerRatingSchema],
      default: [],
    },
    location: {
      lat: {
        type: Number,
        required: true,
      },
      lng: {
        type: Number,
        required: true,
      },
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    availability: {
      monday: {
        type: [String],
        default: [],
      },
      tuesday: {
        type: [String],
        default: [],
      },
      wednesday: {
        type: [String],
        default: [],
      },
      thursday: {
        type: [String],
        default: [],
      },
      friday: {
        type: [String],
        default: [],
      },
      saturday: {
        type: [String],
        default: [],
      },
      sunday: {
        type: [String],
        default: [],
      },
    },
  },
  {
    timestamps: true,
  }
);

providerSchema.pre('save', function syncLegacyFields(next) {
  if (!this.price) {
    this.price = this.pricePerHour;
  }

  if (typeof this.averageRating === 'number') {
    this.rating = this.averageRating;
  }

  next();
});

module.exports = mongoose.model('Provider', providerSchema);
