const express = require('express');
const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { providerId, service, date, time, address } = req.body;

    if (!providerId || !service || !date || !time || !address) {
      return res.status(400).json({
        message: 'Provider, service, date, time, and address are required.',
      });
    }

    const provider = await Provider.findById(providerId);

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found.' });
    }

    const booking = await Booking.create({
      userId: req.user._id,
      providerId: provider._id,
      service,
      date,
      time,
      address,
      price: provider.price,
      status: 'confirmed',
      paymentStatus: 'paid',
    });

    const populatedBooking = await Booking.findById(booking._id).populate(
      'providerId',
      'name service price rating location description'
    );

    return res.status(201).json({
      message: 'Booking created successfully',
      status: 'confirmed',
      booking: populatedBooking,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to create booking.' });
  }
});

router.get('/user', authMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id })
      .populate('providerId', 'name service price rating')
      .sort({ date: -1, createdAt: -1 });

    return res.json(bookings);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch booking history.' });
  }
});

module.exports = router;
