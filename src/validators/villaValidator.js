const { body, validationResult } = require('express-validator');

const handleValidation = function(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const villaValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Villa name is required')
    .isLength({ max: 255 }).withMessage('Name cannot exceed 255 characters'),
  body('price')
    .notEmpty().withMessage('Price is required')
    .isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
  handleValidation
];

module.exports = { villaValidator };
