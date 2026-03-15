const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const {
  getAllReservations,
  getMyReservations,
  createReservation,
  updateReservationStatus
} = require('../controllers/reservationController');
const { reservationValidator, statusValidator } = require('../validators/reservationValidator');

router.get('/', auth, adminOnly, getAllReservations);
router.get('/mine', auth, getMyReservations);
router.post('/', auth, reservationValidator, createReservation);
router.patch('/:id/status', auth, adminOnly, statusValidator, updateReservationStatus);

module.exports = router;
