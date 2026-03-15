const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

let mongoServer;
let app;
let adminToken;
let userToken;
let userId;
let villaId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-jwt-secret';
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'test_reservations' });
  app = require('../src/app');
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await mongoServer.stop();
});

const User = require('../src/models/User');
const Villa = require('../src/models/Villa');
const Reservation = require('../src/models/Reservation');

beforeEach(async () => {
  await User.deleteMany({});
  await Villa.deleteMany({});
  await Reservation.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('password123', salt);

  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', password: hash, role: 'admin' });
  const user = await User.create({ name: 'User', email: 'user@test.com', password: hash, role: 'user' });
  const villa = await Villa.create({ name: 'Test Villa', price: 500, images: [] });

  userId = user._id;
  villaId = villa._id;
  adminToken = jwt.sign({ id: admin._id, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  userToken = jwt.sign({ id: user._id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' });
});

describe('Reservation API', () => {
  describe('POST /api/reservations', () => {
    test('creates reservation with valid data', async () => {
      const res = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          villaId: villaId.toString(),
          checkin: '2026-04-01',
          checkout: '2026-04-05',
          guests: 3
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('pending');
      expect(res.body.guests).toBe(3);
    });

    test('rejects if villa does not exist (404)', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          villaId: fakeId.toString(),
          checkin: '2026-04-01',
          checkout: '2026-04-05',
          guests: 2
        });

      expect(res.status).toBe(404);
    });

    test('rejects overlapping dates for same villa (409)', async () => {
      // Create first reservation
      await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          villaId: villaId.toString(),
          checkin: '2026-04-01',
          checkout: '2026-04-05',
          guests: 2
        });

      // Try overlapping reservation
      const res = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          villaId: villaId.toString(),
          checkin: '2026-04-03',
          checkout: '2026-04-07',
          guests: 2
        });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Villa is not available for these dates');
    });

    test('sets default status to pending', async () => {
      const res = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          villaId: villaId.toString(),
          checkin: '2026-05-01',
          checkout: '2026-05-03',
          guests: 1
        });

      expect(res.body.status).toBe('pending');
    });

    test('requires authentication', async () => {
      const res = await request(app)
        .post('/api/reservations')
        .send({
          villaId: villaId.toString(),
          checkin: '2026-05-01',
          checkout: '2026-05-03',
          guests: 1
        });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/reservations/mine', () => {
    test('returns only current user reservations', async () => {
      await Reservation.create({
        userId: userId,
        villaId: villaId,
        checkin: new Date('2026-04-01'),
        checkout: new Date('2026-04-05'),
        guests: 2
      });

      const res = await request(app)
        .get('/api/reservations/mine')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    test('populates villa name and price', async () => {
      await Reservation.create({
        userId: userId,
        villaId: villaId,
        checkin: new Date('2026-04-01'),
        checkout: new Date('2026-04-05'),
        guests: 2
      });

      const res = await request(app)
        .get('/api/reservations/mine')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.body[0].villaId.name).toBe('Test Villa');
      expect(res.body[0].villaId.price).toBe(500);
    });
  });

  describe('GET /api/reservations', () => {
    test('returns all reservations for admin', async () => {
      await Reservation.create({
        userId: userId,
        villaId: villaId,
        checkin: new Date('2026-04-01'),
        checkout: new Date('2026-04-05'),
        guests: 2
      });

      const res = await request(app)
        .get('/api/reservations')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    test('populates user name and villa name', async () => {
      await Reservation.create({
        userId: userId,
        villaId: villaId,
        checkin: new Date('2026-04-01'),
        checkout: new Date('2026-04-05'),
        guests: 2
      });

      const res = await request(app)
        .get('/api/reservations')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.body[0].userId.name).toBe('User');
      expect(res.body[0].villaId.name).toBe('Test Villa');
    });

    test('rejects non-admin users (403)', async () => {
      const res = await request(app)
        .get('/api/reservations')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('PATCH /api/reservations/:id/status', () => {
    test('updates status to confirmed', async () => {
      const reservation = await Reservation.create({
        userId: userId,
        villaId: villaId,
        checkin: new Date('2026-04-01'),
        checkout: new Date('2026-04-05'),
        guests: 2
      });

      const res = await request(app)
        .patch(`/api/reservations/${reservation._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'confirmed' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('confirmed');
    });

    test('updates status to cancelled', async () => {
      const reservation = await Reservation.create({
        userId: userId,
        villaId: villaId,
        checkin: new Date('2026-04-01'),
        checkout: new Date('2026-04-05'),
        guests: 2
      });

      const res = await request(app)
        .patch(`/api/reservations/${reservation._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'cancelled' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('cancelled');
    });

    test('rejects invalid status value', async () => {
      const reservation = await Reservation.create({
        userId: userId,
        villaId: villaId,
        checkin: new Date('2026-04-01'),
        checkout: new Date('2026-04-05'),
        guests: 2
      });

      const res = await request(app)
        .patch(`/api/reservations/${reservation._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'invalid_status' });

      expect(res.status).toBe(400);
    });

    test('returns 404 for non-existent reservation', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .patch(`/api/reservations/${fakeId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'confirmed' });

      expect(res.status).toBe(404);
    });

    test('requires admin role', async () => {
      const reservation = await Reservation.create({
        userId: userId,
        villaId: villaId,
        checkin: new Date('2026-04-01'),
        checkout: new Date('2026-04-05'),
        guests: 2
      });

      const res = await request(app)
        .patch(`/api/reservations/${reservation._id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'confirmed' });

      expect(res.status).toBe(403);
    });
  });
});
