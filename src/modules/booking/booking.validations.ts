import { z } from "zod";
import { idParams, positiveInteger } from "../../utils/validations.js";

const createBookingBody = z.object({
  event_id: positiveInteger,
  tickets_booked: positiveInteger,
});

export const createBookingRequest = z.object({
  body: createBookingBody,
});

export const cancelBookingRequest = z.object({ params: idParams });

export type CreateBookingInput = z.output<typeof createBookingBody>;
