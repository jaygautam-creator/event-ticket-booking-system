import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { bookingService } from '../services/booking.service';
import { bookTicketsSchema } from '../validators/booking.validator';

export class BookingController {
  async book(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const { tickets } = bookTicketsSchema.parse(req.body);
      const booking = await bookingService.bookTickets(
        req.user.userId,
        String(req.params.id),
        tickets
      );
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  }

  async listMine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = await bookingService.listUserBookings(req.user.userId);
      res.status(200).json(bookings);
    } catch (err) {
      next(err);
    }
  }

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const booking = await bookingService.cancelBooking(
        req.user.userId,
        String(req.params.id)
      );
      res.status(200).json(booking);
    } catch (err) {
      next(err);
    }
  }
}

export const bookingController = new BookingController();
