const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const {
  getMyBookings,
  cancelBooking,
} = require('../controllers/bookingController');

const router = express.Router();

router.use(authenticate);

router.get('/me', getMyBookings);
router.post('/:id/cancel', cancelBooking);

module.exports = router;
