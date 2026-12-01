import { pool } from "../../config/db.js";
import type { CreateBookingInput } from "./booking.validations.js";




export const insertBooking = async (input: CreateBookingInput
    , attendeeId: number) => {
  const { rows } = await pool.query(
    `WITH reserved AS (
       UPDATE events
       SET available_seats = available_seats - $2
       WHERE id = $1
         AND organizer_id <> $3
         AND date > now()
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
export const findEventForBooking = async (eventId: number) => {
  const { rows } = await pool.query(
    `SELECT id, organizer_id, date, available_seats, price
     FROM events
     WHERE id = $1`,
    [eventId]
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