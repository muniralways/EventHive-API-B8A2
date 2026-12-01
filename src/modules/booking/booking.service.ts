import { AppError } from '../../utils/app-error.js';
import * as bookings from './booking.repository.js';
import type { CreateBookingInput } from './booking.validations.js';

export const listBookings = async (userId: number) => {
  const rows = await bookings.findBookingsByAttendee(userId);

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
  const event = await bookings.findEventForBooking(input.event_id);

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

  const booking = await bookings.insertBooking(input, attendeeId);

  if (!booking) {
    throw new AppError(400, 'Insufficient available seats for this event');
  }

  return booking;
};

export const cancelBooking = async (id: number, userId: number) => {
  const booking = await bookings.findBookingForCancel(id);
  if (!booking) throw new AppError(404, 'Booking not found');

  if (booking.attendee_id !== userId) {
    throw new AppError(403, 'You can only cancel your own bookings');
  }

  if (booking.status === 'cancelled') {
    throw new AppError(409, 'Booking is already cancelled');
  }

  if (booking.event_date.getTime() <= Date.now()) {
    throw new AppError(400, 'This event has already started');
  }

  return bookings.cancelBooking(booking.id, booking.tickets_booked, booking.event_id);
};
