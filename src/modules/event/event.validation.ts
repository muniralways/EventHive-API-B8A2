import { z } from 'zod';
import { idParams, positiveInteger } from '../../utils/validations.js';

const text = z.string().trim().refine((value) => !value.includes('\u0000'), {
  message: 'Must not contain a null character',
});
const requiredText = text.min(1, 'Must not be empty');

const eventBody = z.object({
  title: requiredText,
  description: requiredText,
  category: requiredText,
  date: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  location: requiredText,
  total_seats: positiveInteger,
  price: z.number().min(0, 'Must not be negative').max(99_999_999.99)
    .multipleOf(0.01, 'Must have at most two decimal places'),
});

const updateEventBody = eventBody.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field is required',
});

export const createEventRequest = z.object({ body: eventBody });
export const listEventsRequest = z.object({ query: z.object({ search: text.optional() }) });
export const eventIdRequest = z.object({ params: idParams });
export const updateEventRequest = z.object({ params: idParams, body: updateEventBody });

export type CreateEventInput = z.output<typeof eventBody>;
export type UpdateEventInput = z.output<typeof updateEventBody>;
