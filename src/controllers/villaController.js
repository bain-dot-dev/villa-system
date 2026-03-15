const Villa = require('../models/Villa');
const fs = require('fs');
const path = require('path');

const getVillas = async (req, res, next) => {
  try {
    const villas = await Villa.find().sort({ createdAt: -1 });
    res.json(villas);
  } catch (error) {
    next(error);
  }
};

const createVilla = async (req, res, next) => {
  try {
    const { name, price } = req.body;
    const images = req.files ? req.files.map(function(file) { return file.filename; }) : [];

    const villa = await Villa.create({ name, price, images });
    res.status(201).json(villa);
  } catch (error) {
    next(error);
  }
};

const deleteVilla = async (req, res, next) => {
  try {
    const villa = await Villa.findById(req.params.id);
    if (!villa) {
      return res.status(404).json({ message: 'Villa not found' });
    }

    // Delete image files from disk
    for (const image of villa.images) {
      const filepath = path.join(__dirname, '../../public/uploads', image);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    }

    // Triggers pre-deleteOne hook → removes related reservations
    await villa.deleteOne();
    res.json({ message: 'Villa deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getVillas, createVilla, deleteVilla };
