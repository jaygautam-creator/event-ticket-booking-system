import { Router } from 'express';
import { eventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// All event endpoints require authentication
router.use(authenticate);

router.get('/', (req, res, next) => eventController.listUpcoming(req, res, next));
router.get('/search', (req, res, next) => eventController.search(req, res, next));

// Admin-only event management
router.post('/', requireAdmin, (req, res, next) => eventController.create(req, res, next));
router.put('/:id', requireAdmin, (req, res, next) => eventController.update(req, res, next));
router.delete('/:id', requireAdmin, (req, res, next) => eventController.remove(req, res, next));

export const eventRoutes = router;
