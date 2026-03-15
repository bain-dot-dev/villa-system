const Reservation = require('../models/Reservation');
const Villa = require('../models/Villa');

// Admin: get all reservations (replaces JOIN query in admin_dashboard.php)
const getAllReservations = async (req, res, next) => {
  try {
    const reservations = await Reservation
      .find()
      .populate('userId', 'name email')
      .populate('villaId', 'name price')
      .sort({ createdAt: -1 });

    res.json(reservations);
  } catch (error) {
    next(error);
  }
};

// User: get own reservations (replaces user_dashboard.php query)
const getMyReservations = async (req, res, next) => {
  try {
    const reservations = await Reservation
      .find({ userId: req.user.id })
      .populate('villaId', 'name price images')
      .sort({ createdAt: -1 });

    res.json(reservations);
  } catch (error) {
    next(error);
  }
};

// User: create reservation (replaces reserve.php)
const createReservation = async (req, res, next) => {
  try {
    const { villaId, checkin, checkout, guests } = req.body;

    // Verify villa exists
    const villa = await Villa.findById(villaId);
    if (!villa) {
      return res.status(404).json({ message: 'Villa not found' });
    }

    // Check for overlapping non-cancelled reservations
    const conflict = await Reservation.findOne({
      villaId: villaId,
      status: { $ne: 'cancelled' },
      checkin: { $lt: new Date(checkout) },
      checkout: { $gt: new Date(checkin) }
    });

    if (conflict) {
      return res.status(409).json({ message: 'Villa is not available for these dates' });
    }

    const reservation = await Reservation.create({
      userId: req.user.id,
      villaId: villaId,
      checkin: new Date(checkin),
      checkout: new Date(checkout),
      guests: guests
    });

    res.status(201).json(reservation);
  } catch (error) {
    next(error);
  }
};

// Admin: update reservation status (replaces update_reservation.php)
const updateReservationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const reservation = await Reservation.findByIdAndUpdate(
      req.params.id,
      { status: status },
      { new: true, runValidators: true }
    );

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }

    res.json(reservation);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllReservations, getMyReservations, createReservation, updateReservationStatus };
