const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const authRoutes = require('./routes/auth');
const villaRoutes = require('./routes/villas');
const reservationRoutes = require('./routes/reservations');
const viewRoutes = require('./routes/views');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Security and parsing middleware
app.use(helmet({
  contentSecurityPolicy: false // Allow inline scripts for gallery JS
}));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));
app.use('/css', express.static(path.join(__dirname, '../public/css')));
app.use('/js', express.static(path.join(__dirname, '../public/js')));

// Frontend routes (server-rendered EJS pages)
app.use('/', viewRoutes);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/villas', villaRoutes);
app.use('/api/reservations', reservationRoutes);

// Global error handler
app.use(errorHandler);

module.exports = app;
