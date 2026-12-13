import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(50),
  name: z.string().trim().min(1, 'Event name is required').max(200),
  venue: z.string().trim().min(1, 'Venue is required').max(200),
  category: z.string().trim().min(1, 'Category is required').max(100),
  dateTime: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Valid ISO date and time is required',
  }),
  ticketPrice: z.number().min(0, 'Ticket price must be non-negative'),
  seatsAvailable: z
    .number()
    .int('Seats available must be a whole number')
    .min(0, 'Seats available must be non-negative'),
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1, 'Event code cannot be empty').max(50).optional(),
    name: z.string().trim().min(1, 'Event name cannot be empty').max(200).optional(),
    venue: z.string().trim().min(1, 'Venue cannot be empty').max(200).optional(),
    category: z.string().trim().min(1, 'Category cannot be empty').max(100).optional(),
    dateTime: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: 'Valid ISO date and time is required',
      })
      .optional(),
    ticketPrice: z.number().min(0, 'Ticket price must be non-negative').optional(),
    seatsAvailable: z
      .number()
      .int('Seats available must be a whole number')
      .min(0, 'Seats available must be non-negative')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const searchEventsSchema = z.object({
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Invalid startDate' })
    .optional(),
  endDate: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Invalid endDate' })
    .optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
