require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

describe('GET /api/events and GET /api/events/search', () => {
  let userToken;

  const offsetDays = (days) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  async function seedEvents() {
    await mongoose.connection.db.collection('events').insertMany([
      {
        eventCode: 'PAST-01',
        name: 'Past Jazz Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: offsetDays(-3),
        ticketPrice: 40,
        seatsAvailable: 25,
      },
      {
        eventCode: 'UP-01',
        name: 'Indie Rock Fest',
        venue: 'City Arena',
        category: 'concert',
        dateTime: offsetDays(5),
        ticketPrice: 60,
        seatsAvailable: 150,
      },
      {
        eventCode: 'UP-02',
        name: 'JS Conf India',
        venue: 'Tech Park Hall',
        category: 'conference',
        dateTime: offsetDays(12),
        ticketPrice: 150,
        seatsAvailable: 300,
      },
      {
        eventCode: 'UP-03',
        name: 'Championship Finals',
        venue: 'National Stadium',
        category: 'sports',
        dateTime: offsetDays(20),
        ticketPrice: 95,
        seatsAvailable: 500,
      },
    ]);
  }

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});

    await request(app).post('/api/auth/register').send({
      name: 'Viewer User',
      email: 'viewer@example.com',
      password: 'Password123!',
    });
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'viewer@example.com',
      password: 'Password123!',
    });
    userToken = loginRes.body.token;

    await seedEvents();
  });

  afterAll(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});
    await mongoose.connection.close();
  });

  it('GET /api/events returns only upcoming events for authenticated users', async () => {
    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.events)).toBe(true);
    expect(res.body.events).toHaveLength(3);
    const codes = res.body.events.map((e) => e.eventCode);
    expect(codes).not.toContain('PAST-01');
    expect(codes).toEqual(['UP-01', 'UP-02', 'UP-03']);
  });

  it('GET /api/events/search filters by name, venue, and category', async () => {
    const byName = await request(app)
      .get('/api/events/search?name=rock')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byName.statusCode).toBe(200);
    expect(byName.body.events.map((e) => e.eventCode)).toEqual(['UP-01']);

    const byVenue = await request(app)
      .get('/api/events/search?venue=stadium')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenue.statusCode).toBe(200);
    expect(byVenue.body.events.map((e) => e.eventCode)).toEqual(['UP-03']);

    const byCategory = await request(app)
      .get('/api/events/search?category=conference')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byCategory.statusCode).toBe(200);
    expect(byCategory.body.events.map((e) => e.eventCode)).toEqual(['UP-02']);
  });

  it('GET /api/events/search filters by date range and price range', async () => {
    const startDate = offsetDays(4).toISOString();
    const endDate = offsetDays(14).toISOString();

    const byDate = await request(app)
      .get(`/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(byDate.statusCode).toBe(200);
    expect(byDate.body.events.map((e) => e.eventCode)).toEqual(['UP-01', 'UP-02']);

    const byPrice = await request(app)
      .get('/api/events/search?minPrice=80&maxPrice=160')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPrice.statusCode).toBe(200);
    expect(byPrice.body.events.map((e) => e.eventCode)).toEqual(['UP-02', 'UP-03']);
  });

  it('GET /api/events/search requires authentication', async () => {
    const res = await request(app).get('/api/events/search?name=rock');
    expect(res.statusCode).toBe(401);
  });
});
