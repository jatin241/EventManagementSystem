const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();

app.use(cors());
app.use(express.json());

// Health endpoint verifies Express is up and reports live MongoDB connection status
app.get('/api/health', (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  if (!isConnected) {
    return res.status(503).json({ status: 'error', database: 'disconnected' });
  }
  return res.status(200).json({ status: 'ok', database: 'connected' });
});

module.exports = app;
