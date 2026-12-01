import { AppError } from "../../utils/app-error.js";
import { findBookingsByAttendee, findEventForBooking, insertBooking } from "./booking.repository.js";
import type { CreateBookingInput } from "./booking.validations.js";


export const listBookings = async (userId: number) => {
  const rows = await findBookingsByAttendee(userId);

  return rows.map((b) => ({
    id: b.id,
    event: {
      id: b.event_id,
      title: b.title,
      date: b.date,
      location: b.location,
    },
    tickets_booked: b.tickets_booked,
    total_price: b.total_price,
    status: b.status,
    created_at: b.created_at,
  }));
};


export const createBooking = async (
  input: CreateBookingInput,
  attendeeId: number,
) => {
  const event = await findEventForBooking(input.event_id);

  if (!event) {
    throw new AppError(404, 'Event not found');
  }

  if (event.organizer_id === attendeeId) {
    throw new AppError(403, 'Organizers cannot book their own events');
  }

  if (event.date.getTime() <= Date.now()) {
    throw new AppError(400, 'This event has already started');
  }

  if (event.available_seats < input.tickets_booked) {
    throw new AppError(400, 'Insufficient available seats for this event');
  }

  const booking = await insertBooking(input, attendeeId);

  if (!booking) {
    throw new AppError(400, 'Insufficient available seats for this event');
  }

  return booking;
};
