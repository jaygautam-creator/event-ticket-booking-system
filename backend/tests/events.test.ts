import request from 'supertest';
import { createApp } from '../src/app';
import { createTestUser, futureDate, pastDate } from './helpers';
import { prisma } from '../src/db/prisma';

const app = createApp();

describe('Events API (/api/events)', () => {
  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to GET /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects requests with an invalid JWT token with 401', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid-token');
      expect(res.status).toBe(401);
    });

    it('rejects non-admin users attempting to create an event with 403', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'CONC-001',
          name: 'Rock Night',
          venue: 'City Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 75,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows an admin to create a new event', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });
      const dateStr = futureDate(15);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'TECH-2026',
          name: 'Global Tech Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: dateStr,
          ticketPrice: 199.5,
          seatsAvailable: 250,
        });

      expect(res.status).toBe(201);
      expect(res.body.id).toBeDefined();
      expect(res.body).toMatchObject({
        eventCode: 'TECH-2026',
        name: 'Global Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        ticketPrice: 199.5,
        seatsAvailable: 250,
      });
    });

    it('rejects creating an event with a duplicate event code with 409', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'DUP-001',
          name: 'First Event',
          venue: 'Hall A',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'DUP-001',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'theatre',
          dateTime: futureDate(8),
          ticketPrice: 60,
          seatsAvailable: 80,
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it('rejects invalid event payload with 400', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: '',
          name: 'Bad Event',
          venue: 'Venue',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: -10,
          seatsAvailable: -5,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns all upcoming events sorted chronologically and excludes past events', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-01',
            name: 'Past Show',
            venue: 'Old Theatre',
            category: 'theatre',
            dateTime: new Date(pastDate(3)),
            ticketPrice: 40,
            seatsAvailable: 50,
          },
          {
            eventCode: 'FUT-02',
            name: 'Later Concert',
            venue: 'Stadium',
            category: 'concert',
            dateTime: new Date(futureDate(20)),
            ticketPrice: 90,
            seatsAvailable: 200,
          },
          {
            eventCode: 'FUT-01',
            name: 'Sooner Match',
            venue: 'Sports Dome',
            category: 'sports',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 60,
            seatsAvailable: 150,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].eventCode).toBe('FUT-01');
      expect(res.body[1].eventCode).toBe('FUT-02');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'JAZZ-01',
            name: 'Midnight Jazz Festival',
            venue: 'Blue Note Hall',
            category: 'concert',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 50,
            seatsAvailable: 100,
          },
          {
            eventCode: 'CONF-01',
            name: 'AI Developers Conference',
            venue: 'Tech Hub Arena',
            category: 'conference',
            dateTime: new Date(futureDate(15)),
            ticketPrice: 250,
            seatsAvailable: 300,
          },
          {
            eventCode: 'SPORT-01',
            name: 'Championship Finals',
            venue: 'Grand Stadium',
            category: 'sports',
            dateTime: new Date(futureDate(30)),
            ticketPrice: 120,
            seatsAvailable: 500,
          },
        ],
      });
    });

    it('filters events by name, venue, category, date range, and price range', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${token}`);
      expect(byName.status).toBe(200);
      expect(byName.body).toHaveLength(1);
      expect(byName.body[0].eventCode).toBe('JAZZ-01');

      const byVenue = await request(app)
        .get('/api/events/search?venue=tech%20hub')
        .set('Authorization', `Bearer ${token}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body).toHaveLength(1);
      expect(byVenue.body[0].eventCode).toBe('CONF-01');

      const byCategory = await request(app)
        .get('/api/events/search?category=sports')
        .set('Authorization', `Bearer ${token}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body).toHaveLength(1);
      expect(byCategory.body[0].eventCode).toBe('SPORT-01');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=60&maxPrice=200')
        .set('Authorization', `Bearer ${token}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body).toHaveLength(1);
      expect(byPrice.body[0].eventCode).toBe('SPORT-01');

      const byDateRange = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(futureDate(1))}&endDate=${encodeURIComponent(futureDate(20))}`
        )
        .set('Authorization', `Bearer ${token}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body).toHaveLength(2);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows an admin to update an event and rejects duplicate event codes', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });

      const ev1 = await prisma.event.create({
        data: {
          eventCode: 'EV-001',
          name: 'Original Name',
          venue: 'Venue 1',
          category: 'concert',
          dateTime: new Date(futureDate(10)),
          ticketPrice: 80,
          seatsAvailable: 100,
        },
      });

      await prisma.event.create({
        data: {
          eventCode: 'EV-002',
          name: 'Second Event',
          venue: 'Venue 2',
          category: 'theatre',
          dateTime: new Date(futureDate(12)),
          ticketPrice: 90,
          seatsAvailable: 50,
        },
      });

      // Valid update
      const updated = await request(app)
        .put(`/api/events/${ev1.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'EV-001',
          name: 'Updated Name',
          ticketPrice: 95,
        });

      expect(updated.status).toBe(200);
      expect(updated.body.name).toBe('Updated Name');
      expect(updated.body.ticketPrice).toBe(95);

      // Duplicate code update rejected
      const duplicate = await request(app)
        .put(`/api/events/${ev1.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'EV-002',
        });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/event code/i);
    });

    it('rejects non-admin update with 403 and returns 404 for unknown event', async () => {
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

      const forbidden = await request(app)
        .put('/api/events/non-existent-id')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(forbidden.status).toBe(403);

      const notFound = await request(app)
        .put('/api/events/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Missing' });
      expect(notFound.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows an admin to delete an event and rejects non-admin users', async () => {
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

      const ev = await prisma.event.create({
        data: {
          eventCode: 'DEL-001',
          name: 'Deletable Event',
          venue: 'Hall Z',
          category: 'conference',
          dateTime: new Date(futureDate(10)),
          ticketPrice: 45,
          seatsAvailable: 60,
        },
      });

      const forbidden = await request(app)
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbidden.status).toBe(403);

      const deleted = await request(app)
        .delete(`/api/events/${ev.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);

      const stillExists = await prisma.event.findUnique({ where: { id: ev.id } });
      expect(stillExists).toBeNull();
    });
  });
});
