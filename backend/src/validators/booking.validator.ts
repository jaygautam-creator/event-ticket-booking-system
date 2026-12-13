import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a whole number of at least 1' })
    .int('Tickets must be a whole number of at least 1')
    .min(1, 'Tickets must be at least 1'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a whole number of at least 1' })
    .int('Seats must be a whole number of at least 1')
    .min(1, 'Seats to add must be at least 1'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
