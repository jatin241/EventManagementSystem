require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

describe('POST /api/auth/login and JWT Protection', () => {
  const userPayload = {
    name: 'Bob Smith',
    email: 'bob@example.com',
    password: 'Password123!',
  };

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

  it('logs in a registered user and returns a JWT token and safe user object', async () => {
    await request(app).post('/api/auth/register').send(userPayload);

    const res = await request(app).post('/api/auth/login').send({
      email: 'BOB@example.com',
      password: userPayload.password,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('bob@example.com');
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects wrong password or non-existent email with 401', async () => {
    await request(app).post('/api/auth/register').send(userPayload);

    const wrongPasswordRes = await request(app).post('/api/auth/login').send({
      email: userPayload.email,
      password: 'WrongPassword!',
    });
    expect(wrongPasswordRes.statusCode).toBe(401);
    expect(wrongPasswordRes.body.error).toBeDefined();

    const unknownEmailRes = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: userPayload.password,
    });
    expect(unknownEmailRes.statusCode).toBe(401);
    expect(unknownEmailRes.body.error).toBeDefined();
  });

  it('rejects missing email or password with 400', async () => {
    const missingPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@example.com' });
    expect(missingPassword.statusCode).toBe(400);

    const missingEmail = await request(app)
      .post('/api/auth/login')
      .send({ password: 'Password123!' });
    expect(missingEmail.statusCode).toBe(400);
  });

  it('rejects requests to protected endpoints when JWT is missing or invalid', async () => {
    const noTokenRes = await request(app).get('/api/events');
    expect(noTokenRes.statusCode).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badTokenRes.statusCode).toBe(401);
  });
});
