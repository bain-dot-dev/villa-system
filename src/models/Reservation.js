const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  villaId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Villa',
    required: [true, 'Villa ID is required'],
    index: true
  },
  checkin: {
    type: Date,
    required: [true, 'Check-in date is required']
  },
  checkout: {
    type: Date,
    required: [true, 'Check-out date is required'],
    validate: {
      validator: function(value) {
        return value > this.checkin;
      },
      message: 'Checkout date must be after checkin date'
    }
  },
  guests: {
    type: Number,
    required: [true, 'Number of guests is required'],
    min: [1, 'At least 1 guest is required']
  },
  status: {
    type: String,
    enum: {
      values: ['pending', 'confirmed', 'cancelled'],
      message: '{VALUE} is not a valid status'
    },
    default: 'pending'
  }
}, {
  timestamps: true
});

// Compound index for availability queries
reservationSchema.index({ villaId: 1, checkin: 1, checkout: 1 });
// Index for user-specific reservation lookups
reservationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Reservation', reservationSchema);
