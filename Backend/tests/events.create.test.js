require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

describe('POST /api/events (Admin only)', () => {
  let adminToken;
  let userToken;

  const futureDate = (daysAhead = 10) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  async function registerAndLogin(email, role = 'user') {
    await request(app).post('/api/auth/register').send({
      name: role === 'admin' ? 'Admin User' : 'Normal User',
      email,
      password: 'Password123!',
    });

    if (role === 'admin') {
      await mongoose.connection.db
        .collection('users')
        .updateOne({ email }, { $set: { role: 'admin' } });
    }

    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'Password123!',
    });
    return loginRes.body.token;
  }

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});
    adminToken = await registerAndLogin('admin@example.com', 'admin');
    userToken = await registerAndLogin('user@example.com', 'user');
  });

  afterAll(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});
    await mongoose.connection.close();
  });

  it('allows an admin to create a new event and persists it in MongoDB', async () => {
    const payload = {
      eventCode: 'EVT-101',
      name: 'Rock Night Live',
      venue: 'Grand Arena',
      category: 'concert',
      dateTime: futureDate(7),
      ticketPrice: 75,
      seatsAvailable: 200,
    };

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(res.statusCode).toBe(201);
    expect(res.body.event).toBeDefined();
    expect(res.body.event.id).toBeDefined();
    expect(res.body.event.eventCode).toBe('EVT-101');
    expect(res.body.event.name).toBe('Rock Night Live');
    expect(res.body.event.seatsAvailable).toBe(200);

    const saved = await mongoose.connection.db
      .collection('events')
      .findOne({ eventCode: 'EVT-101' });
    expect(saved).not.toBeNull();
    expect(saved.venue).toBe('Grand Arena');
  });

  it('rejects unauthenticated requests with 401 and non-admin users with 403', async () => {
    const payload = {
      eventCode: 'EVT-102',
      name: 'Tech Summit',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: futureDate(5),
      ticketPrice: 120,
      seatsAvailable: 100,
    };

    const unauthRes = await request(app).post('/api/events').send(payload);
    expect(unauthRes.statusCode).toBe(401);

    const userRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload);
    expect(userRes.statusCode).toBe(403);
  });

  it('rejects duplicate eventCode with 409 and clear error', async () => {
    const baseEvent = {
      eventCode: 'UNIQUE-01',
      name: 'First Event',
      venue: 'Hall A',
      category: 'conference',
      dateTime: futureDate(4),
      ticketPrice: 50,
      seatsAvailable: 80,
    };

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(baseEvent);

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...baseEvent,
        name: 'Second Event Same Code',
      });

    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.body.error).toBeDefined();
  });

  it('rejects missing or invalid event fields with 400', async () => {
    const badPayloads = [
      { name: 'No Code', venue: 'Hall', category: 'sports', dateTime: futureDate(), ticketPrice: 10, seatsAvailable: 10 },
      { eventCode: 'E1', name: 'Negative Price', venue: 'Hall', category: 'sports', dateTime: futureDate(), ticketPrice: -5, seatsAvailable: 10 },
      { eventCode: 'E2', name: 'Float Seats', venue: 'Hall', category: 'sports', dateTime: futureDate(), ticketPrice: 10, seatsAvailable: 4.5 },
      { eventCode: 'E3', name: 'Bad Date', venue: 'Hall', category: 'sports', dateTime: 'not-a-date', ticketPrice: 10, seatsAvailable: 10 },
    ];

    for (const payload of badPayloads) {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBeDefined();
    }
  });
});
