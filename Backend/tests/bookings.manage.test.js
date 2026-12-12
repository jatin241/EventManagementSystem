require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

describe('GET /api/bookings/me and POST /api/bookings/:id/cancel', () => {
  let userOneToken;
  let userTwoToken;
  let upcomingEventId;

  const offsetDays = (days) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  async function registerAndLogin(name, email) {
    await request(app).post('/api/auth/register').send({
      name,
      email,
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email,
      password: 'Password123!',
    });
    return { token: res.body.token, userId: res.body.user?.id };
  }

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_TEST_URI);
  });

  beforeEach(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});
    await mongoose.connection.db.collection('bookings').deleteMany({});

    const u1 = await registerAndLogin('User One', 'user1@example.com');
    const u2 = await registerAndLogin('User Two', 'user2@example.com');
    userOneToken = u1.token;
    userTwoToken = u2.token;

    const eventInsert = await mongoose.connection.db.collection('events').insertOne({
      eventCode: 'CANC-01',
      name: 'Comedy Special',
      venue: 'Laugh Club',
      category: 'theatre',
      dateTime: offsetDays(5),
      ticketPrice: 45,
      seatsAvailable: 20,
    });
    upcomingEventId = eventInsert.insertedId.toString();
  });

  afterAll(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});
    await mongoose.connection.db.collection('bookings').deleteMany({});
    await mongoose.connection.close();
  });

  it('GET /api/bookings/me returns only the logged-in user bookings', async () => {
    await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2 });

    await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ tickets: 4 });

    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.bookings)).toBe(true);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].tickets).toBe(2);
    expect(res.body.bookings[0].totalPrice).toBe(90);
    expect(res.body.bookings[0].status).toBe('confirmed');
  });

  it('allows the booking creator to cancel before event start and restores seats', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.booking?.id;

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    const eventAfter = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(upcomingEventId) });
    expect(eventAfter.seatsAvailable).toBe(20);
  });

  it('prevents cancelling another user booking (403) and prevents cancelling twice (400)', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.booking?.id;

    const otherUserCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userTwoToken}`);
    expect(otherUserCancel.statusCode).toBe(403);

    const firstCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(firstCancel.statusCode).toBe(200);

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(secondCancel.statusCode).toBe(400);

    const eventAfter = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(upcomingEventId) });
    expect(eventAfter.seatsAvailable).toBe(20);
  });

  it('prevents cancelling a booking after the event has started', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2 });
    const bookingId = bookRes.body.booking?.id;

    // Simulate event start time having passed
    await mongoose.connection.db.collection('events').updateOne(
      { _id: new mongoose.Types.ObjectId(upcomingEventId) },
      { $set: { dateTime: offsetDays(-1) } }
    );

    const lateCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(lateCancel.statusCode).toBe(400);
    expect(lateCancel.body.error).toBeDefined();

    const eventAfter = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(upcomingEventId) });
    expect(eventAfter.seatsAvailable).toBe(18);
  });
});
