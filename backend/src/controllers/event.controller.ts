import { Request, Response } from 'express';
import { eventService } from '../services/event.service';
import {
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validators/event.validator';
import { addSeatsSchema } from '../validators/booking.validator';

export class EventController {
  async create(req: Request, res: Response): Promise<void> {
    const input = createEventSchema.parse(req.body);
    const event = await eventService.createEvent(input);
    res.status(201).json(event);
  }

  async listUpcoming(_req: Request, res: Response): Promise<void> {
    const events = await eventService.listUpcomingEvents();
    res.status(200).json(events);
  }

  async search(req: Request, res: Response): Promise<void> {
    const filters = searchEventsSchema.parse(req.query);
    const events = await eventService.searchEvents(filters);
    res.status(200).json(events);
  }

  async update(req: Request, res: Response): Promise<void> {
    const input = updateEventSchema.parse(req.body);
    const event = await eventService.updateEvent(String(req.params.id), input);
    res.status(200).json(event);
  }

  async remove(req: Request, res: Response): Promise<void> {
    await eventService.deleteEvent(String(req.params.id));
    res.status(200).json({ message: 'Event deleted successfully' });
  }

  async addSeats(req: Request, res: Response): Promise<void> {
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await eventService.addSeats(String(req.params.id), seats);
    res.status(200).json(event);
  }
}

export const eventController = new EventController();
