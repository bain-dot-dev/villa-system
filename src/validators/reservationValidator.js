const { body, validationResult } = require('express-validator');

const handleValidation = function(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const reservationValidator = [
  body('villaId')
    .notEmpty().withMessage('Villa ID is required')
    .isMongoId().withMessage('Invalid villa ID format'),
  body('checkin')
    .notEmpty().withMessage('Check-in date is required')
    .isISO8601().withMessage('Check-in must be a valid date'),
  body('checkout')
    .notEmpty().withMessage('Check-out date is required')
    .isISO8601().withMessage('Check-out must be a valid date'),
  body('guests')
    .notEmpty().withMessage('Number of guests is required')
    .isInt({ min: 1 }).withMessage('At least 1 guest is required'),
  handleValidation
];

const statusValidator = [
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(['pending', 'confirmed', 'cancelled']).withMessage('Status must be pending, confirmed, or cancelled'),
  handleValidation
];

module.exports = { reservationValidator, statusValidator };
