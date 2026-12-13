import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/me', asyncHandler((req, res) => bookingController.listMine(req, res)));
router.post('/:id/cancel', asyncHandler((req, res) => bookingController.cancel(req, res)));

export const bookingRoutes = router;
