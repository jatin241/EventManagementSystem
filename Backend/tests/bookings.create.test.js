require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

describe('POST /api/events/:id/add-seats and POST /api/events/:id/book', () => {
  let adminToken;
  let userToken;
  let upcomingEventId;
  let pastEventId;

  const offsetDays = (days) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  async function registerAndLogin(email, role = 'user') {
    await request(app).post('/api/auth/register').send({
      name: role === 'admin' ? 'Admin' : 'Booker',
      email,
      password: 'Password123!',
    });

    if (role === 'admin') {
      await mongoose.connection.db
        .collection('users')
        .updateOne({ email }, { $set: { role: 'admin' } });
    }

    const res = await request(app).post('/api/auth/login').send({
      email,
      password: 'Password123!',
    });
    return res.body.token;
  }

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});
    await mongoose.connection.db.collection('bookings').deleteMany({});

    adminToken = await registerAndLogin('admin@example.com', 'admin');
    userToken = await registerAndLogin('booker@example.com', 'user');

    const upcomingInsert = await mongoose.connection.db.collection('events').insertOne({
      eventCode: 'BOOK-UP-1',
      name: 'Live Symphony',
      venue: 'Opera House',
      category: 'concert',
      dateTime: offsetDays(6),
      ticketPrice: 50,
      seatsAvailable: 10,
    });
    upcomingEventId = upcomingInsert.insertedId.toString();

    const pastInsert = await mongoose.connection.db.collection('events').insertOne({
      eventCode: 'BOOK-PAST-1',
      name: 'Old Expo',
      venue: 'Expo Center',
      category: 'conference',
      dateTime: offsetDays(-2),
      ticketPrice: 30,
      seatsAvailable: 20,
    });
    pastEventId = pastInsert.insertedId.toString();
  });

  afterAll(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});
    await mongoose.connection.db.collection('bookings').deleteMany({});
    await mongoose.connection.close();
  });

  it('allows admin to add seats to an event and blocks non-admins with 403', async () => {
    const userRes = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });
    expect(userRes.statusCode).toBe(403);

    const adminRes = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.event.seatsAvailable).toBe(60);

    const badSeatsRes = await request(app)
      .post(`/api/events/${upcomingEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: -10 });
    expect(badSeatsRes.statusCode).toBe(400);
  });

  it('books tickets, decrements seatsAvailable, and snapshots totalPrice in MongoDB', async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(res.statusCode).toBe(201);
    expect(res.body.booking).toBeDefined();
    expect(res.body.booking.tickets).toBe(3);
    expect(res.body.booking.totalPrice).toBe(150);
    expect(res.body.booking.status).toBe('confirmed');
    expect(res.body.booking.bookedAt).toBeDefined();

    const updatedEvent = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(upcomingEventId) });
    expect(updatedEvent.seatsAvailable).toBe(7);

    // Price snapshot remains 150 even if event ticketPrice changes later
    await request(app)
      .put(`/api/events/${upcomingEventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 999 });

    const storedBooking = await mongoose.connection.db
      .collection('bookings')
      .findOne({ _id: new mongoose.Types.ObjectId(res.body.booking.id) });
    expect(storedBooking.totalPrice).toBe(150);
  });

  it('rejects invalid ticket counts (<=0, float, or exceeding seatsAvailable) without changing seatsAvailable', async () => {
    const invalidTicketCounts = [0, -2, 1.5, 11, 'two'];

    for (const tickets of invalidTicketCounts) {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBeDefined();
    }

    const eventAfter = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(upcomingEventId) });
    expect(eventAfter.seatsAvailable).toBe(10);
  });

  it('rejects booking tickets for a past event with 400', async () => {
    const res = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBeDefined();

    const pastEventAfter = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(pastEventId) });
    expect(pastEventAfter.seatsAvailable).toBe(20);
  });
});
