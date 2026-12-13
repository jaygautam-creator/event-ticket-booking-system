import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/me', (req, res, next) => bookingController.listMine(req, res, next));
router.post('/:id/cancel', (req, res, next) => bookingController.cancel(req, res, next));

export const bookingRoutes = router;
