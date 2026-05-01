const express = require('express');
const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

const BOOKING_PROVIDER_FIELDS =
  'name service price pricePerHour rating averageRating location description';

const formatBookingResponse = (bookingDocument) => {
  const booking = bookingDocument.toObject ? bookingDocument.toObject() : bookingDocument;

  return {
    ...booking,
    startTime: booking.startTime || booking.time,
    time: booking.time || booking.startTime,
    durationHours: booking.durationHours || 1,
    totalPrice: booking.totalPrice ?? booking.price ?? 0,
    price: booking.price ?? booking.totalPrice ?? 0,
  };
};

const findUserBooking = async (bookingId, userId) => {
  const booking = await Booking.findOne({
    _id: bookingId,
    userId,
  }).populate('providerId', BOOKING_PROVIDER_FIELDS);

  return booking;
};

const createInvoiceId = (bookingId) => `INV-${String(bookingId).slice(-6).toUpperCase()}`;

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { providerId, service, date, startTime, durationHours, selectedSlot, address } = req.body;

    if (!providerId || !service || !date || !startTime || !durationHours || !selectedSlot || !address) {
      return res.status(400).json({
        message: 'Provider, service, date, slot, start time, duration, and address are required.',
      });
    }

    const provider = await Provider.findById(providerId);

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found.' });
    }

    const hourlyRate = Number(provider.pricePerHour || provider.price || 0);
    const parsedDuration = Number(durationHours);
    const totalPrice = hourlyRate * parsedDuration;
    const parsedDate = new Date(date);
    const dayStart = new Date(parsedDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(parsedDate);
    dayEnd.setHours(23, 59, 59, 999);

    const existingBooking = await Booking.findOne({
      providerId: provider._id,
      date: { $gte: dayStart, $lte: dayEnd },
      selectedSlot: selectedSlot.trim(),
      status: { $nin: ['cancelled'] },
    });

    if (existingBooking) {
      return res.status(409).json({ message: 'Selected slot is already booked.' });
    }

    const booking = await Booking.create({
      userId: req.user._id,
      providerId: provider._id,
      service,
      date,
      startTime,
      time: startTime,
      durationHours: parsedDuration,
      selectedSlot: selectedSlot.trim(),
      address,
      totalPrice,
      price: totalPrice,
      status: 'confirmed',
      paymentStatus: 'paid',
    });

    const populatedBooking = await Booking.findById(booking._id).populate(
      'providerId',
      BOOKING_PROVIDER_FIELDS
    );

    return res.status(201).json({
      message: 'Booking created successfully',
      status: 'confirmed',
      booking: formatBookingResponse(populatedBooking),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to create booking.' });
  }
});

router.get('/user', authMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id })
      .populate('providerId', BOOKING_PROVIDER_FIELDS)
      .sort({ date: -1, createdAt: -1 });

    return res.json(bookings.map(formatBookingResponse));
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch booking history.' });
  }
});

router.patch('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const booking = await findUserBooking(req.params.id, req.user._id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({ message: 'Only pending or confirmed bookings can be cancelled.' });
    }

    booking.status = 'cancelled';
    await booking.save();

    return res.json({
      message: 'Booking Cancelled Successfully',
      booking: formatBookingResponse(booking),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to cancel booking.' });
  }
});

router.patch('/:id/complete', authMiddleware, async (req, res) => {
  try {
    const booking = await findUserBooking(req.params.id, req.user._id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (!['pending', 'accepted', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({ message: 'Only active bookings can be marked as completed.' });
    }

    booking.status = 'completed';
    await booking.save();

    return res.json({
      message: 'Service marked as completed.',
      booking: formatBookingResponse(booking),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to complete booking.' });
  }
});

router.get('/:id/invoice', authMiddleware, async (req, res) => {
  try {
    const booking = await findUserBooking(req.params.id, req.user._id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (!booking.invoiceGenerated) {
      booking.invoiceGenerated = true;
      booking.invoiceId = booking.invoiceId || createInvoiceId(booking._id);
      await booking.save();
    }

    const invoiceData = {
      invoiceId: booking.invoiceId,
      bookingId: booking._id,
      userName: req.user.name,
      providerName: booking.providerId?.name || 'Provider',
      serviceType: booking.service,
      date: booking.date,
      slot: booking.selectedSlot,
      durationHours: booking.durationHours,
      ratePerHour: Number(booking.providerId?.pricePerHour || 0),
      totalPrice: booking.totalPrice,
      status: booking.status,
    };

    return res.json({
      message: 'Invoice generated successfully.',
      invoice: invoiceData,
      booking: formatBookingResponse(booking),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to generate invoice.' });
  }
});

module.exports = router;
