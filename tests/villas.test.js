const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

let mongoServer;
let app;
let adminToken;
let userToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-jwt-secret';
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'test_villas' });
  app = require('../src/app');
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await mongoServer.stop();
});

const User = require('../src/models/User');
const Villa = require('../src/models/Villa');

beforeEach(async () => {
  // Clear collections
  await User.deleteMany({});
  await Villa.deleteMany({});

  // Create admin and user
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('password123', salt);

  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', password: hash, role: 'admin' });
  const user = await User.create({ name: 'User', email: 'user@test.com', password: hash, role: 'user' });

  adminToken = jwt.sign({ id: admin._id, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  userToken = jwt.sign({ id: user._id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' });
});

describe('Villa API', () => {
  describe('GET /api/villas', () => {
    test('returns all villas sorted by newest first', async () => {
      await Villa.create({ name: 'Villa A', price: 100, images: [] });
      await Villa.create({ name: 'Villa B', price: 200, images: [] });

      const res = await request(app).get('/api/villas');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].name).toBe('Villa B');
    });

    test('returns empty array when no villas exist', async () => {
      const res = await request(app).get('/api/villas');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(0);
    });

    test('does not require authentication', async () => {
      const res = await request(app).get('/api/villas');

      expect(res.status).toBe(200);
    });
  });

  describe('POST /api/villas', () => {
    test('creates villa with valid data (no images)', async () => {
      const res = await request(app)
        .post('/api/villas')
        .set('Authorization', `Bearer ${adminToken}`)
        .field('name', 'Test Villa')
        .field('price', '500');

      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Test Villa');
      expect(res.body.price).toBe(500);
    });

    test('rejects request without admin token (401)', async () => {
      const res = await request(app)
        .post('/api/villas')
        .field('name', 'Test Villa')
        .field('price', '500');

      expect(res.status).toBe(401);
    });

    test('rejects request from user role (403)', async () => {
      const res = await request(app)
        .post('/api/villas')
        .set('Authorization', `Bearer ${userToken}`)
        .field('name', 'Test Villa')
        .field('price', '500');

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/villas/:id', () => {
    test('deletes villa and returns success', async () => {
      const villa = await Villa.create({ name: 'To Delete', price: 100, images: [] });

      const res = await request(app)
        .delete(`/api/villas/${villa._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Villa deleted successfully');

      const found = await Villa.findById(villa._id);
      expect(found).toBeNull();
    });

    test('returns 404 for non-existent villa', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .delete(`/api/villas/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });

    test('rejects request without admin token', async () => {
      const villa = await Villa.create({ name: 'Protected', price: 100, images: [] });

      const res = await request(app)
        .delete(`/api/villas/${villa._id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });
});
