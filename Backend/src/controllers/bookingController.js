const Booking = require('../models/Booking');
const Event = require('../models/Event');
const { isValidObjectId, isPositiveWholeNumber } = require('../utils/validators');

async function bookTickets(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid event ID' });
    }

    const { tickets } = req.body || {};
    if (!isPositiveWholeNumber(tickets)) {
      return res
        .status(400)
        .json({ error: 'Tickets must be a whole number of at least 1' });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const now = new Date();
    if (new Date(event.dateTime) <= now) {
      return res
        .status(400)
        .json({ error: 'Cannot book tickets for a past event' });
    }

    // Atomic conditional decrement prevents overbooking under concurrent requests
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: id,
        dateTime: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { new: true }
    );

    if (!updatedEvent) {
      return res.status(400).json({ error: 'Not enough seats available' });
    }

    const booking = await Booking.create({
      user: req.user.id,
      event: updatedEvent._id,
      tickets,
      totalPrice: updatedEvent.ticketPrice * tickets,
      bookedAt: new Date(),
      status: 'confirmed',
    });

    return res.status(201).json({ booking: booking.toDTO() });
  } catch (err) {
    return next(err);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate('event')
      .sort({ bookedAt: -1 });

    return res
      .status(200)
      .json({ bookings: bookings.map((booking) => booking.toDTO()) });
  } catch (err) {
    return next(err);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid booking ID' });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ error: 'Only the user who made this booking can cancel it' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    const event = await Event.findById(booking.event);
    if (event && new Date(event.dateTime) <= new Date()) {
      return res
        .status(400)
        .json({ error: 'Cannot cancel booking after the event has started' });
    }

    // Atomic state transition prevents restoring seats twice on concurrent cancel requests
    const cancelledBooking = await Booking.findOneAndUpdate(
      { _id: id, user: req.user.id, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { new: true }
    );

    if (!cancelledBooking) {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    if (event) {
      await Event.findByIdAndUpdate(booking.event, {
        $inc: { seatsAvailable: booking.tickets },
      });
    }

    return res.status(200).json({ booking: cancelledBooking.toDTO() });
  } catch (err) {
    return next(err);
  }
}

module.exports = { bookTickets, getMyBookings, cancelBooking };
