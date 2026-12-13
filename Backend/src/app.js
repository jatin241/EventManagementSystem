const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors(
    allowedOrigins.length > 0
      ? {
          origin(origin, callback) {
            // Allow non-browser tools (curl/Postman/healthchecks) or listed origins
            if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
              return callback(null, true);
            }
            return callback(new Error('Not allowed by CORS'));
          },
        }
      : undefined
  )
);
app.use(express.json());

app.get('/', (req, res) => {
  return res.status(200).json({
    status: 'ok',
    message: 'Event Ticket Booking API is running',
    health: '/api/health',
  });
});

// Health endpoint verifies Express is up and reports live MongoDB connection status
app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  if (!isConnected) {
    return res.status(503).json({ status: 'error', database: 'disconnected' });
  }
  return res.status(200).json({ status: 'ok', database: 'connected' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  return res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
