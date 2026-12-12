require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

describe('PUT /api/events/:id and DELETE /api/events/:id (Admin only)', () => {
  let adminToken;
  let userToken;
  let eventId;
  let secondEventId;

  const futureDate = (daysAhead = 10) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  async function registerAndLogin(email, role = 'user') {
    await request(app).post('/api/auth/register').send({
      name: role === 'admin' ? 'Admin' : 'User',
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

    adminToken = await registerAndLogin('admin@example.com', 'admin');
    userToken = await registerAndLogin('user@example.com', 'user');

    const res1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-EDIT-1',
        name: 'Original Show',
        venue: 'Old Venue',
        category: 'theatre',
        dateTime: futureDate(8),
        ticketPrice: 55,
        seatsAvailable: 90,
      });
    eventId = res1.body.event?.id;

    const res2 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-EDIT-2',
        name: 'Second Show',
        venue: 'Hall B',
        category: 'concert',
        dateTime: futureDate(9),
        ticketPrice: 70,
        seatsAvailable: 120,
      });
    secondEventId = res2.body.event?.id;
  });

  afterAll(async () => {
    await mongoose.connection.db.collection('users').deleteMany({});
    await mongoose.connection.db.collection('events').deleteMany({});
    await mongoose.connection.close();
  });

  it('allows admin to update an event and keeps unique eventCode validation', async () => {
    const res = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-EDIT-1',
        name: 'Updated Show',
        venue: 'New Grand Theatre',
        ticketPrice: 80,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.event.name).toBe('Updated Show');
    expect(res.body.event.venue).toBe('New Grand Theatre');
    expect(res.body.event.ticketPrice).toBe(80);

    const dupCodeRes = await request(app)
      .put(`/api/events/${secondEventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-EDIT-1' });
    expect(dupCodeRes.statusCode).toBe(409);
    expect(dupCodeRes.body.error).toBeDefined();
  });

  it('rejects PUT /api/events/:id for non-admin with 403 and missing event with 404', async () => {
    const nonAdminRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(nonAdminRes.statusCode).toBe(403);

    const fakeId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await request(app)
      .put(`/api/events/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Missing' });
    expect(notFoundRes.statusCode).toBe(404);
  });

  it('allows admin to delete an event and rejects non-admin with 403', async () => {
    const nonAdminRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(nonAdminRes.statusCode).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.statusCode).toBe(200);

    const deletedInDb = await mongoose.connection.db
      .collection('events')
      .findOne({ _id: new mongoose.Types.ObjectId(eventId) });
    expect(deletedInDb).toBeNull();

    const repeatDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(repeatDelete.statusCode).toBe(404);
  });
});
