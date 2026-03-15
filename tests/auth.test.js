const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-jwt-secret';
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'test_auth' });
  app = require('../src/app');
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

const User = require('../src/models/User');

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    test('registers a new user with valid data', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('Registration successful');
      expect(res.body.user.name).toBe('Test User');
      expect(res.body.user.email).toBe('test@example.com');
      expect(res.body.user.id).toBeDefined();
    });

    test('rejects duplicate email with 409', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'User 1', email: 'dup@example.com', password: 'password123' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'User 2', email: 'dup@example.com', password: 'password456' });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Email already exists');
    });

    test('rejects missing required fields with 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'No Email' });

      expect(res.status).toBe(400);
    });

    test('rejects invalid email format with 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bad Email', email: 'not-an-email', password: 'password123' });

      expect(res.status).toBe(400);
    });

    test('stores password as bcrypt hash, not plaintext', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Hash Test', email: 'hash@example.com', password: 'password123' });

      const user = await User.findOne({ email: 'hash@example.com' });
      expect(user.password).not.toBe('password123');
      expect(user.password).toMatch(/^\$2[aby]\$/);
    });

    test('assigns default role of user', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Role Test', email: 'role@example.com', password: 'password123' });

      const user = await User.findOne({ email: 'role@example.com' });
      expect(user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash('password123', salt);
      await User.create({
        name: 'Login User',
        email: 'login@example.com',
        password: hash,
        role: 'user'
      });
    });

    test('returns JWT token for valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.name).toBe('Login User');
      expect(res.body.user.role).toBe('user');
    });

    test('returns 401 for wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid credentials');
    });

    test('returns 401 for non-existent email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'password123' });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid credentials');
    });

    test('JWT contains user id and role', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'password123' });

      const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
      expect(decoded.id).toBeDefined();
      expect(decoded.role).toBe('user');
    });
  });
});
