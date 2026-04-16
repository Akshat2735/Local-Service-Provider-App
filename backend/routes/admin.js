const express = require('express');
const User = require('../models/User');
const Provider = require('../models/Provider');
const Booking = require('../models/Booking');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get('/users', async (_req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch users.' });
  }
});

router.get('/providers', async (_req, res) => {
  try {
    const providers = await Provider.find().sort({ rating: -1, createdAt: -1 });
    return res.json(providers);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch providers.' });
  }
});

router.get('/bookings', async (_req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('userId', 'name email role')
      .populate('providerId', 'name service price rating')
      .sort({ createdAt: -1 });

    return res.json(bookings);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch bookings.' });
  }
});

module.exports = router;
