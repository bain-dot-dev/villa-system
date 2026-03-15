const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: [100, 'Email cannot exceed 100 characters']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    maxlength: 255
  },
  role: {
    type: String,
    enum: {
      values: ['user', 'admin'],
      message: '{VALUE} is not a valid role'
    },
    default: 'user'
  }
}, {
  timestamps: true
});

// Cascade delete reservations when a user is deleted
userSchema.pre('deleteOne', { document: true, query: false }, async function() {
  await mongoose.model('Reservation').deleteMany({ userId: this._id });
});

module.exports = mongoose.model('User', userSchema);
