const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    tickets: {
      type: Number,
      required: true,
      min: 1,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    bookedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
    },
  },
  { timestamps: true }
);

bookingSchema.methods.toDTO = function toDTO() {
  const isPopulatedEvent =
    this.event && typeof this.event === 'object' && this.event.eventCode;

  return {
    id: this._id.toString(),
    user: this.user ? this.user.toString() : this.user,
    event: isPopulatedEvent
      ? this.event.toDTO()
      : this.event
        ? this.event.toString()
        : null,
    tickets: this.tickets,
    totalPrice: this.totalPrice,
    bookedAt: this.bookedAt,
    status: this.status,
  };
};

module.exports = mongoose.model('Booking', bookingSchema);
