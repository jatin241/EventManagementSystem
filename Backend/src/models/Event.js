const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    dateTime: {
      type: Date,
      required: true,
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { timestamps: true }
);

eventSchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    eventCode: this.eventCode,
    name: this.name,
    venue: this.venue,
    category: this.category,
    dateTime: this.dateTime,
    ticketPrice: this.ticketPrice,
    seatsAvailable: this.seatsAvailable,
  };
};

module.exports = mongoose.model('Event', eventSchema);
