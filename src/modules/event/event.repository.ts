import { pool } from '../../config/db.js';
import type { CreateEventInput, UpdateEventInput } from './event.validation.js';

type EventRow = {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
};

type SeatCounts = Pick<EventRow, 'total_seats' | 'available_seats'>;
type EventCapacity = SeatCounts & { organizer_id: number; sold_tickets: string };
type EventChanges = UpdateEventInput & { available_seats?: number };

export const createEvent = async (input: CreateEventInput, organizerId: number) => {
  const { rows } = await pool.query<EventRow>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [input.title, input.description, input.category, input.date, input.location,
      input.total_seats, input.price, organizerId]
  );

  return rows[0];
};

export const findAllEvents = async (search?: string) => {
  const pattern = search ? `%${search.replace(/[\\%_]/g, '\\$&')}%` : null;
  const { rows } = await pool.query<EventRow>(
    `SELECT * FROM events
     WHERE $1::text IS NULL OR title ILIKE $1 OR description ILIKE $1
     ORDER BY created_at DESC, id DESC`,
    [pattern]
  );

  return rows;
};

export const findEventById = async (id: number) => {
  const { rows } = await pool.query<EventRow>('SELECT * FROM events WHERE id = $1', [id]);
  return rows[0];
};

export const findOrganizer = async (id: number) => {
  const { rows } = await pool.query<{ id: number; name: string; email: string }>(
    'SELECT id, name, email FROM users WHERE id = $1', [id]
  );
  return rows[0];
};

export const findEventCapacity = async (id: number) => {
  const { rows } = await pool.query<EventCapacity>(
    `SELECT e.organizer_id, e.total_seats, e.available_seats,
       (SELECT COALESCE(SUM(b.tickets_booked), 0) FROM bookings b
        WHERE b.event_id = e.id AND b.status = 'confirmed') AS sold_tickets
     FROM events e WHERE e.id = $1`,
    [id]
  );

  return rows[0];
};

export const updateEvent = async (id: number, input: EventChanges, expectedSeats?: SeatCounts) => {
  const columns = [
    'title', 'description', 'category', 'date', 'location', 'total_seats', 'price', 'available_seats',
  ] as const;
  const fields = ['updated_at = clock_timestamp()'];
  const values: (string | number | Date)[] = [id];

  for (const column of columns) {
    const value = input[column];
    if (value === undefined) continue;
    values.push(value);
    fields.push(`${column} = $${values.length}`);
  }

  let seatsFilter = '';
  if (expectedSeats) {
    values.push(expectedSeats.total_seats, expectedSeats.available_seats);
    seatsFilter = ` AND total_seats = $${values.length - 1} AND available_seats = $${values.length}`;
  }

  const { rows } = await pool.query<EventRow>(
    `UPDATE events SET ${fields.join(', ')} WHERE id = $1${seatsFilter} RETURNING *`,
    values
  );
  return rows[0];
};

export const deleteEvent = async (id: number, expectedSeats: SeatCounts) => {
  const { rowCount } = await pool.query(
    `DELETE FROM events WHERE id = $1 AND total_seats = $2 AND available_seats = $3
       AND NOT EXISTS (SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed')`,
    [id, expectedSeats.total_seats, expectedSeats.available_seats]
  );
  return rowCount === 1;
};
