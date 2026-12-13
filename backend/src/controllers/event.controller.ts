import { NextFunction, Request, Response } from 'express';
import { eventService } from '../services/event.service';
import {
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validators/event.validator';
import { addSeatsSchema } from '../validators/booking.validator';

export class EventController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createEventSchema.parse(req.body);
      const event = await eventService.createEvent(input);
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  }

  async listUpcoming(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await eventService.listUpcomingEvents();
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  }

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = searchEventsSchema.parse(req.query);
      const events = await eventService.searchEvents(filters);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = updateEventSchema.parse(req.body);
      const event = await eventService.updateEvent(String(req.params.id), input);
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  }

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { seats } = addSeatsSchema.parse(req.body);
      const event = await eventService.addSeats(String(req.params.id), seats);
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  }
}

export const eventController = new EventController();
