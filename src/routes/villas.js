const express = require('express');
const router = express.Router();
const { auth, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { getVillas, createVilla, deleteVilla } = require('../controllers/villaController');
const { villaValidator } = require('../validators/villaValidator');

router.get('/', getVillas);
router.post('/', auth, adminOnly, upload.array('images', 5), villaValidator, createVilla);
router.delete('/:id', auth, adminOnly, deleteVilla);

module.exports = router;
