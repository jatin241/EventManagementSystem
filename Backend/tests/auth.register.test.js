require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

describe('POST /api/auth/register', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.close();
  });

  it('registers a new user, hashes the password in MongoDB, and returns 201 without password', async () => {
    const payload = {
      name: 'Alice Johnson',
      email: 'Alice@Example.com',
      password: 'Password123!',
    };

    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.statusCode).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.name).toBe('Alice Johnson');
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();

    const storedUser = await mongoose.connection.db
      .collection('users')
      .findOne({ email: 'alice@example.com' });

    expect(storedUser).not.toBeNull();
    expect(storedUser.password).toBeDefined();
    expect(storedUser.password).not.toBe(payload.password);
    expect(storedUser.role).toBe('user');
  });

  it('always assigns user role even if role: admin is sent in request body', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123!',
      role: 'admin',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'ALICE@example.com',
      password: 'Password456!',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  it('rejects missing fields, invalid email, or short password with 400', async () => {
    const invalidPayloads = [
      { email: 'a@example.com', password: 'Password123!' },
      { name: 'Alice', password: 'Password123!' },
      { name: 'Alice', email: 'not-an-email', password: 'Password123!' },
      { name: 'Alice', email: 'a@example.com', password: '123' },
    ];

    for (const payload of invalidPayloads) {
      const res = await request(app).post('/api/auth/register').send(payload);
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBeDefined();
    }
  });
});
