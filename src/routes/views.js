const express = require('express');
const router = express.Router();
const Villa = require('../models/Villa');

// Home page — render villas server-side
router.get('/', async function(req, res, next) {
  try {
    const villas = await Villa.find().sort({ createdAt: -1 });
    res.render('index', { villas: villas, user: null });
  } catch (error) {
    next(error);
  }
});

// Login page
router.get('/login', function(req, res) {
  res.render('login');
});

// Register page
router.get('/register', function(req, res) {
  res.render('register');
});

// User dashboard
router.get('/dashboard', function(req, res) {
  res.render('user-dashboard');
});

// Admin dashboard
router.get('/admin', function(req, res) {
  res.render('admin-dashboard');
});

// About page
router.get('/about', function(req, res) {
  res.render('about', { user: null });
});

// Contact page
router.get('/contact', function(req, res) {
  res.render('contact', { user: null });
});

module.exports = router;
