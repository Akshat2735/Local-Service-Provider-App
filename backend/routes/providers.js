const express = require('express');
const Provider = require('../models/Provider');
const { authMiddleware } = require('../middleware/authMiddleware');
const Booking = require('../models/Booking');

const router = express.Router();

const demoProviders = [
  {
    name: 'Ravi Electrician',
    service: 'Electrician',
    pricePerHour: 300,
    price: 300,
    averageRating: 4.5,
    rating: 4.5,
    location: { lat: 13.0827, lng: 80.2707 },
    description: 'Trusted home wiring, switchboard, and fan repair specialist in Chennai.',
    availability: {
      monday: ['9:00-11:00', '2:00-4:00', '5:00-7:00'],
      tuesday: ['10:00-12:00', '3:00-5:00'],
      wednesday: ['9:00-11:00'],
      thursday: ['1:00-3:00'],
      friday: ['11:00-1:00'],
      saturday: ['10:00-2:00'],
      sunday: [],
    },
  },
  {
    name: 'Suresh Plumber',
    service: 'Plumber',
    pricePerHour: 250,
    price: 250,
    averageRating: 4.2,
    rating: 4.2,
    location: { lat: 13.05, lng: 80.25 },
    description: 'Quick pipe leak repair, tap fitting, and bathroom maintenance support.',
    availability: {
      monday: ['9:00-11:00', '2:00-4:00', '5:00-7:00'],
      tuesday: ['10:00-12:00', '3:00-5:00'],
      wednesday: ['9:00-11:00'],
      thursday: ['1:00-3:00'],
      friday: ['11:00-1:00'],
      saturday: ['10:00-2:00'],
      sunday: [],
    },
  },
  {
    name: 'Amit AC Repair',
    service: 'Technician',
    pricePerHour: 500,
    price: 500,
    averageRating: 4.8,
    rating: 4.8,
    location: { lat: 13.1, lng: 80.3 },
    description: 'AC servicing, cooling diagnostics, and appliance technician visits.',
    availability: {
      monday: ['9:00-11:00', '2:00-4:00', '5:00-7:00'],
      tuesday: ['10:00-12:00', '3:00-5:00'],
      wednesday: ['9:00-11:00'],
      thursday: ['1:00-3:00'],
      friday: ['11:00-1:00'],
      saturday: ['10:00-2:00'],
      sunday: [],
    },
  },
];

const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

const calculateDistanceInKm = (start, end) => {
  const latitudeDelta = toRadians(end.lat - start.lat);
  const longitudeDelta = toRadians(end.lng - start.lng);
  const startLatitude = toRadians(start.lat);
  const endLatitude = toRadians(end.lat);

  const haversineValue =
    Math.sin(latitudeDelta / 2) * Math.sin(latitudeDelta / 2) +
    Math.cos(startLatitude) *
      Math.cos(endLatitude) *
      Math.sin(longitudeDelta / 2) *
      Math.sin(longitudeDelta / 2);

  const angularDistance =
    2 * Math.atan2(Math.sqrt(haversineValue), Math.sqrt(1 - haversineValue));

  return EARTH_RADIUS_KM * angularDistance;
};

const ensureDemoProviders = async () => {
  const providerCount = await Provider.countDocuments();

  if (providerCount === 0) {
    await Provider.insertMany(demoProviders);
  }
};

const normalizeProvider = (providerDocument) => {
  const provider = providerDocument.toObject ? providerDocument.toObject() : providerDocument;
  const averageRating = Number(provider.averageRating || provider.rating || 0);
  const pricePerHour = Number(provider.pricePerHour || provider.price || 0);

  return {
    ...provider,
    pricePerHour,
    price: pricePerHour,
    averageRating,
    rating: averageRating,
    availability: provider.availability || {
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
      saturday: [],
      sunday: [],
    },
  };
};

const DAY_KEYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

router.get('/', async (_req, res) => {
  try {
    await ensureDemoProviders();
    const providers = await Provider.find().sort({ averageRating: -1, createdAt: -1 });
    return res.json(providers.map(normalizeProvider));
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch providers.' });
  }
});

router.get('/nearby', async (req, res) => {
  try {
    await ensureDemoProviders();
    const { lat, lng, maxDistance = 15 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required.' });
    }

    const userLocation = {
      lat: Number(lat),
      lng: Number(lng),
    };

    const providers = await Provider.find();

    const nearbyProviders = providers
      .map((provider) => {
        const normalizedProvider = normalizeProvider(provider);
        const distance = calculateDistanceInKm(userLocation, normalizedProvider.location);

        return {
          ...normalizedProvider,
          distance,
        };
      })
      .filter((provider) => provider.distance <= Number(maxDistance))
      .sort((firstProvider, secondProvider) => {
        if (firstProvider.distance !== secondProvider.distance) {
          return firstProvider.distance - secondProvider.distance;
        }

        return secondProvider.averageRating - firstProvider.averageRating;
      });

    return res.json(nearbyProviders);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch nearby providers.' });
  }
});

router.get('/:id/slots', async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ message: 'Date query parameter is required.' });
    }

    const provider = await Provider.findById(req.params.id);

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found.' });
    }

    const requestedDate = new Date(date);

    if (Number.isNaN(requestedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date format.' });
    }

    const dayKey = DAY_KEYS[requestedDate.getDay()];
    const daySlots = provider.availability?.[dayKey] || [];

    const dayStart = new Date(requestedDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(requestedDate);
    dayEnd.setHours(23, 59, 59, 999);

    const bookedSlots = await Booking.find({
      providerId: provider._id,
      date: { $gte: dayStart, $lte: dayEnd },
      status: { $nin: ['cancelled'] },
    }).select('selectedSlot');

    const unavailableSlots = new Set(bookedSlots.map((booking) => booking.selectedSlot));
    const availableSlots = daySlots.filter((slot) => !unavailableSlots.has(slot));

    return res.json({
      providerId: provider._id,
      date,
      weekday: dayKey,
      allSlots: daySlots,
      availableSlots,
      unavailableSlots: [...unavailableSlots],
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch provider slots.' });
  }
});

router.post('/:id/rate', authMiddleware, async (req, res) => {
  try {
    const { rating, review = '' } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'A rating between 1 and 5 is required.' });
    }

    const provider = await Provider.findById(req.params.id);

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found.' });
    }

    provider.ratings.push({
      userId: req.user._id,
      score: Number(rating),
      review: review.trim(),
    });

    const totalScore = provider.ratings.reduce((sum, entry) => sum + entry.score, 0);
    const averageRating = totalScore / provider.ratings.length;

    provider.averageRating = Number(averageRating.toFixed(1));
    provider.rating = provider.averageRating;
    await provider.save();

    return res.json({
      message: 'Provider rated successfully.',
      provider: normalizeProvider(provider),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to rate provider.' });
  }
});

module.exports = router;
