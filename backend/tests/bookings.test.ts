import request from 'supertest';
import { createApp } from '../src/app';
import { createTestUser, futureDate, pastDate } from './helpers';
import { prisma } from '../src/db/prisma';

const app = createApp();

describe('Bookings & Seats API', () => {
  describe('POST /api/events/:id/book', () => {
    it('books tickets, deducts seats, and records totalPrice snapshot and confirmed status', async () => {
      const { user, token } = await createTestUser({ role: 'USER' });

      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-01',
          name: 'Symphony Gala',
          venue: 'Grand Opera',
          category: 'concert',
          dateTime: new Date(futureDate(10)),
          ticketPrice: 125.5,
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPrice: 376.5,
        status: 'confirmed',
      });
      expect(res.body.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(17);
    });

    it('rejects non-integer, zero, negative, or over-capacity ticket requests without changing seats', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-02',
          name: 'Indie Showcase',
          venue: 'Club Loft',
          category: 'concert',
          dateTime: new Date(futureDate(7)),
          ticketPrice: 40,
          seatsAvailable: 5,
        },
      });

      const invalidPayloads = [
        { tickets: 0 },
        { tickets: -2 },
        { tickets: 1.5 },
        { tickets: 6 },
        { tickets: 'two' },
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send(payload);

        expect(res.status).toBe(400);
        expect(res.body.error).toBeDefined();
      }

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(5);
    });

    it('rejects booking an event whose date and time have already passed', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'PAST-BOOK',
          name: 'Yesterday Concert',
          venue: 'Old Arena',
          category: 'concert',
          dateTime: new Date(pastDate(1)),
          ticketPrice: 50,
          seatsAvailable: 50,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|already started|passed/i);

      const unchanged = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchanged?.seatsAvailable).toBe(50);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      const res = await request(app)
        .post('/api/events/does-not-exist/book')
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows an admin to add seats to an event and rejects non-admin users', async () => {
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

      const event = await prisma.event.create({
        data: {
          eventCode: 'SEATS-01',
          name: 'Tech Expo',
          venue: 'Hall C',
          category: 'conference',
          dateTime: new Date(futureDate(12)),
          ticketPrice: 100,
          seatsAvailable: 10,
        },
      });

      const forbidden = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(forbidden.status).toBe(403);

      const invalid = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalid.status).toBe(400);

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const { token: aliceToken } = await createTestUser({ email: 'alice@book.com', role: 'USER' });
      const { token: bobToken } = await createTestUser({ email: 'bob@book.com', role: 'USER' });

      const event = await prisma.event.create({
        data: {
          eventCode: 'ME-01',
          name: 'Comedy Night',
          venue: 'Laugh House',
          category: 'theatre',
          dateTime: new Date(futureDate(8)),
          ticketPrice: 35,
          seatsAvailable: 100,
        },
      });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 4 });

      const aliceRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body).toHaveLength(1);
      expect(aliceRes.body[0].tickets).toBe(2);
      expect(aliceRes.body[0].totalPrice).toBe(70);
      expect(aliceRes.body[0].event.eventCode).toBe('ME-01');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a confirmed booking, returns seats, and prevents double cancellation', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-01',
          name: 'Ballet Evening',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: new Date(futureDate(14)),
          ticketPrice: 85,
          seatsAvailable: 30,
        },
      });

      const bookingRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 4 });

      const bookingId = bookingRes.body.id;

      // Cancel once
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');

      const restoredEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(restoredEvent?.seatsAvailable).toBe(30);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('prevents another user from cancelling someone else booking with 403', async () => {
      const { token: ownerToken } = await createTestUser({ email: 'owner@test.com', role: 'USER' });
      const { token: otherToken } = await createTestUser({ email: 'other@test.com', role: 'USER' });

      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-02',
          name: 'Private Show',
          venue: 'Studio 1',
          category: 'concert',
          dateTime: new Date(futureDate(9)),
          ticketPrice: 60,
          seatsAvailable: 20,
        },
      });

      const bookingRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(res.status).toBe(403);
    });

    it('prevents cancelling a booking after the event has already started', async () => {
      const { user, token } = await createTestUser({ role: 'USER' });

      const startedEvent = await prisma.event.create({
        data: {
          eventCode: 'CANC-PAST',
          name: 'Started Event',
          venue: 'Arena X',
          category: 'sports',
          dateTime: new Date(pastDate(1)),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId: user.id,
          eventId: startedEvent.id,
          tickets: 2,
          totalPrice: 100,
          status: 'confirmed',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started|past/i);
    });

    it('returns 404 when cancelling a non-existent booking', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      const res = await request(app)
        .post('/api/bookings/non-existent-id/cancel')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it('preserves historical totalPrice even if event ticketPrice changes later', async () => {
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

      const event = await prisma.event.create({
        data: {
          eventCode: 'PRICE-SNAP',
          name: 'Dynamic Price Concert',
          venue: 'Arena 9',
          category: 'concert',
          dateTime: new Date(futureDate(15)),
          ticketPrice: 100,
          seatsAvailable: 50,
        },
      });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      // Admin raises price to 150
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 150 });

      const bookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(bookingsRes.status).toBe(200);
      expect(bookingsRes.body[0].totalPrice).toBe(200);
    });
  });
});
