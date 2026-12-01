import { Pool } from 'pg';
import { env } from './env.js';


export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 5_000,
});

pool.on('connect', () => {
  console.log('PG database connect successfuly')
})
pool.on('error', (error) => {
  console.error('Idle PostgreSQL client error:', error);
});

export const setupDatabase = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        date TIMESTAMPTZ NOT NULL,
        location TEXT NOT NULL,
        total_seats INTEGER NOT NULL CHECK (total_seats > 0),
        available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
        price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
        organizer_id INTEGER NOT NULL REFERENCES users(id),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INTEGER NOT NULL REFERENCES users(id),
        tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
        total_price NUMERIC(20, 2) NOT NULL CHECK (total_price >= 0),
        status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE bookings ALTER COLUMN total_price TYPE NUMERIC(20, 2);

      CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at := clock_timestamp();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS users_set_updated_at ON users;
      CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users
        FOR EACH ROW EXECUTE FUNCTION set_updated_at();

      DROP TRIGGER IF EXISTS events_set_updated_at ON events;
      CREATE TRIGGER events_set_updated_at BEFORE UPDATE ON events
        FOR EACH ROW EXECUTE FUNCTION set_updated_at();

      DROP TRIGGER IF EXISTS bookings_set_updated_at ON bookings;
      CREATE TRIGGER bookings_set_updated_at BEFORE UPDATE ON bookings
        FOR EACH ROW EXECUTE FUNCTION set_updated_at();

      CREATE OR REPLACE FUNCTION prevent_confirmed_event_deletion() RETURNS TRIGGER AS $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM bookings WHERE event_id = OLD.id AND status = 'confirmed'
        ) THEN
          RAISE check_violation USING
            MESSAGE = 'Cannot delete an event with confirmed bookings',
            CONSTRAINT = 'events_no_confirmed_bookings';
        END IF;

        RETURN OLD;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS events_prevent_confirmed_deletion ON events;
      CREATE TRIGGER events_prevent_confirmed_deletion BEFORE DELETE ON events
        FOR EACH ROW EXECUTE FUNCTION prevent_confirmed_event_deletion();

      CREATE OR REPLACE FUNCTION check_booking_total_price() RETURNS TRIGGER AS $$
      DECLARE
        expected_total NUMERIC;
      BEGIN
        SELECT price * NEW.tickets_booked INTO expected_total
        FROM events WHERE id = NEW.event_id FOR SHARE;

        IF NOT FOUND THEN
          RETURN NEW;
        END IF;

        IF NEW.total_price IS NULL THEN
          NEW.total_price := expected_total;
        ELSIF NEW.total_price <> expected_total THEN
          RAISE check_violation USING
            MESSAGE = 'Booking total price must equal ticket count times event price',
            CONSTRAINT = 'bookings_total_price_matches_event';
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS bookings_check_total_price ON bookings;
      CREATE TRIGGER bookings_check_total_price BEFORE INSERT ON bookings
        FOR EACH ROW EXECUTE FUNCTION check_booking_total_price();
    `);
  } finally {
    await pool.end();
  }
};
