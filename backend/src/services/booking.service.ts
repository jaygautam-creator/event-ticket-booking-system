import { Booking, Event } from '@prisma/client';
import { prisma } from '../db/prisma';
import { BadRequestError, ForbiddenError, NotFoundError } from '../errors/AppError';

export type BookingWithEvent = Booking & { event: Event };

export class BookingService {
  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Number of tickets must be a whole number of at least 1', 'INVALID_TICKET_COUNT');
    }

    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      if (event.dateTime <= new Date()) {
        throw new BadRequestError('Cannot book tickets for an event that has already passed', 'EVENT_PASSED');
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestError(
          `Requested ${tickets} ticket(s), but only ${event.seatsAvailable} seat(s) available`,
          'INSUFFICIENT_SEATS'
        );
      }

      // Atomic conditional decrement to prevent overbooking under concurrent requests
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        throw new BadRequestError('Insufficient seats available for this event', 'INSUFFICIENT_SEATS');
      }

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'confirmed',
        },
        include: {
          event: true,
        },
      });
    });
  }

  async listUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it', 'NOT_BOOKING_OWNER');
      }

      if (booking.status === 'cancelled') {
        throw new BadRequestError('Booking is already cancelled', 'ALREADY_CANCELLED');
      }

      if (booking.event.dateTime <= new Date()) {
        throw new BadRequestError(
          'Cannot cancel a booking after the event has already started',
          'EVENT_ALREADY_STARTED'
        );
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: { status: 'cancelled' },
        include: { event: true },
      });
    });
  }
}

export const bookingService = new BookingService();
