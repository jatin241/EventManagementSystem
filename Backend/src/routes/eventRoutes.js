const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} = require('../controllers/eventController');
const { bookTickets } = require('../controllers/bookingController');

const router = express.Router();

router.use(authenticate);

// Register /search before /:id routes so Express matches it literally
router.get('/search', searchEvents);
router.get('/', getUpcomingEvents);
router.post('/', requireAdmin, createEvent);
router.put('/:id', requireAdmin, updateEvent);
router.delete('/:id', requireAdmin, deleteEvent);
router.post('/:id/add-seats', requireAdmin, addSeats);
router.post('/:id/book', bookTickets);

module.exports = router;
