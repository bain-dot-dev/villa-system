const mongoose = require('mongoose');

const villaSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Villa name is required'],
    trim: true,
    maxlength: [255, 'Name cannot exceed 255 characters']
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  images: {
    type: [String],
    validate: {
      validator: function(arr) {
        return arr.length <= 5;
      },
      message: 'Maximum 5 images allowed'
    },
    default: []
  }
}, {
  timestamps: true
});

// Cascade delete reservations when a villa is deleted
villaSchema.pre('deleteOne', { document: true, query: false }, async function() {
  await mongoose.model('Reservation').deleteMany({ villaId: this._id });
});

module.exports = mongoose.model('Villa', villaSchema);
