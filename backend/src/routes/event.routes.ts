import { Router } from 'express';
import { eventController } from '../controllers/event.controller';
import { bookingController } from '../controllers/booking.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// All event endpoints require authentication
router.use(authenticate);

router.get('/', asyncHandler((req, res) => eventController.listUpcoming(req, res)));
router.get('/search', asyncHandler((req, res) => eventController.search(req, res)));

// Booking action on an event (any authenticated user)
router.post('/:id/book', asyncHandler((req, res) => bookingController.book(req, res)));

// Admin-only event management
router.post('/', requireAdmin, asyncHandler((req, res) => eventController.create(req, res)));
router.put('/:id', requireAdmin, asyncHandler((req, res) => eventController.update(req, res)));
router.delete('/:id', requireAdmin, asyncHandler((req, res) => eventController.remove(req, res)));
router.post(
  '/:id/add-seats',
  requireAdmin,
  asyncHandler((req, res) => eventController.addSeats(req, res))
);

export const eventRoutes = router;
