const express = require('express');
const Provider = require('../models/Provider');

const router = express.Router();

const demoProviders = [
  {
    name: 'Ravi Electrician',
    service: 'Electrician',
    price: 300,
    rating: 4.5,
    location: { lat: 13.0827, lng: 80.2707 },
    description: 'Trusted home wiring, switchboard, and fan repair specialist in Chennai.',
  },
  {
    name: 'Suresh Plumber',
    service: 'Plumber',
    price: 250,
    rating: 4.2,
    location: { lat: 13.05, lng: 80.25 },
    description: 'Quick pipe leak repair, tap fitting, and bathroom maintenance support.',
  },
  {
    name: 'Amit AC Repair',
    service: 'Technician',
    price: 500,
    rating: 4.8,
    location: { lat: 13.1, lng: 80.3 },
    description: 'AC servicing, cooling diagnostics, and appliance technician visits.',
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

router.get('/', async (_req, res) => {
  try {
    await ensureDemoProviders();
    const providers = await Provider.find().sort({ rating: -1, createdAt: -1 });
    return res.json(providers);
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
        const distance = calculateDistanceInKm(userLocation, provider.location);

        return {
          ...provider.toObject(),
          distance,
        };
      })
      .filter((provider) => provider.distance <= Number(maxDistance))
      .sort((firstProvider, secondProvider) => {
        if (firstProvider.distance !== secondProvider.distance) {
          return firstProvider.distance - secondProvider.distance;
        }

        return secondProvider.rating - firstProvider.rating;
      });

    return res.json(nearbyProviders);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch nearby providers.' });
  }
});

module.exports = router;
