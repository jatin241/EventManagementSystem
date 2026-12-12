const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the provided connection string.
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MongoDB connection URI is required');
  }
  return mongoose.connect(uri);
}

module.exports = { connectDB };
