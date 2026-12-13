import { Event, Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';
import { ConflictError, NotFoundError } from '../errors/AppError';
import {
  CreateEventInput,
  SearchEventsInput,
  UpdateEventInput,
} from '../validators/event.validator';

export class EventService {
  async createEvent(input: CreateEventInput): Promise<Event> {
    const normalizedCode = input.eventCode.trim();

    const existing = await prisma.event.findUnique({
      where: { eventCode: normalizedCode },
    });

    if (existing) {
      throw new ConflictError(
        `An event with event code "${normalizedCode}" already exists`,
        'DUPLICATE_EVENT_CODE'
      );
    }

    return prisma.event.create({
      data: {
        eventCode: normalizedCode,
        name: input.name.trim(),
        venue: input.venue.trim(),
        category: input.category.trim().toLowerCase(),
        dateTime: new Date(input.dateTime),
        ticketPrice: input.ticketPrice,
        seatsAvailable: input.seatsAvailable,
      },
    });
  }

  async listUpcomingEvents(): Promise<Event[]> {
    return prisma.event.findMany({
      where: {
        dateTime: {
          gt: new Date(),
        },
      },
      orderBy: {
        dateTime: 'asc',
      },
    });
  }

  async searchEvents(filters: SearchEventsInput): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name };
    }

    if (filters.venue) {
      where.venue = { contains: filters.venue };
    }

    if (filters.category) {
      where.category = { equals: filters.category.toLowerCase() };
    }

    if (filters.startDate || filters.endDate) {
      where.dateTime = {
        ...(filters.startDate ? { gte: new Date(filters.startDate) } : {}),
        ...(filters.endDate ? { lte: new Date(filters.endDate) } : {}),
      };
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      };
    }

    return prisma.event.findMany({
      where,
      orderBy: {
        dateTime: 'asc',
      },
    });
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    if (input.eventCode !== undefined) {
      const normalizedCode = input.eventCode.trim();
      const duplicate = await prisma.event.findUnique({
        where: { eventCode: normalizedCode },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictError(
          `An event with event code "${normalizedCode}" already exists`,
          'DUPLICATE_EVENT_CODE'
        );
      }
    }

    return prisma.event.update({
      where: { id },
      data: {
        ...(input.eventCode !== undefined ? { eventCode: input.eventCode.trim() } : {}),
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
        ...(input.category !== undefined ? { category: input.category.trim().toLowerCase() } : {}),
        ...(input.dateTime !== undefined ? { dateTime: new Date(input.dateTime) } : {}),
        ...(input.ticketPrice !== undefined ? { ticketPrice: input.ticketPrice } : {}),
        ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
      },
    });
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    await prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    return prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  }
}

export const eventService = new EventService();
