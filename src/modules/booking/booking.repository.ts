import { pool } from '../../config/db.js';
import type { CreateBookingInput } from './booking.validations.js';

export const findEventForBooking = async (eventId: number) => {
  const { rows } = await pool.query(
    `SELECT organizer_id, available_seats, date <= clock_timestamp() AS event_started
     FROM events
     WHERE id = $1`,
    [eventId]
  );

  return rows[0];
};

export const insertBooking = async (input: CreateBookingInput, attendeeId: number) => {
  const { rows } = await pool.query(
    `WITH reserved AS (
       UPDATE events
       SET available_seats = available_seats - $2, updated_at = clock_timestamp()
       WHERE id = $1
         AND organizer_id <> $3
         AND date > clock_timestamp()
         AND available_seats >= $2
       RETURNING id, price * $2 AS total_price
     )
     INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
     SELECT id, $3, $2, total_price FROM reserved
     RETURNING *`,
    [input.event_id, input.tickets_booked, attendeeId]
  );

  return rows[0];
};

export const findBookingsByAttendee = async (attendeeId: number) => {
  const { rows } = await pool.query(
    `SELECT b.*, e.title, e.date, e.location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId]
  );

  return rows;
};

export const findBookingForCancel = async (id: number) => {
  const { rows } = await pool.query(
    `SELECT b.attendee_id, b.status, e.date <= clock_timestamp() AS event_started
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.id = $1`,
    [id]
  );

  return rows[0];
};

export const cancelBooking = async (id: number, userId: number) => {
  const { rows } = await pool.query(
    `WITH booking_event AS (
       SELECT e.id, e.date
       FROM events e JOIN bookings b ON b.event_id = e.id
       WHERE b.id = $1 FOR UPDATE OF e
     ), cancelled AS (
       UPDATE bookings b SET status = 'cancelled', updated_at = clock_timestamp()
       FROM booking_event e
       WHERE b.id = $1 AND b.event_id = e.id AND b.attendee_id = $2
         AND b.status = 'confirmed' AND e.date > clock_timestamp()
       RETURNING b.*
     ), restored AS (
       UPDATE events e
       SET available_seats = e.available_seats + c.tickets_booked, updated_at = clock_timestamp()
       FROM cancelled c WHERE e.id = c.event_id
       RETURNING e.id
     )
     SELECT c.* FROM cancelled c JOIN restored r ON r.id = c.event_id`,
    [id, userId]
  );

  return rows[0];
};
