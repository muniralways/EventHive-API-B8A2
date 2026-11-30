# EventHive API

Simple REST API for creating events and booking tickets. Organizers manage events, attendees book seats. Built with Node.js, TypeScript, Express, PostgreSQL and JWT.

## Run Locally

```bash
npm ci
cp .env.example .env
# fill DATABASE_URL and JWT_SECRET in .env

psql "$DATABASE_URL" -f schema.sql
npm run dev
```

Runs on `http://localhost:5000` by default.

Other commands:

```bash
npm run typecheck
npm run build
npm start
```

## Environment Variables

```env
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
PORT=5000
```

## API Endpoints

Base URL: `/api/v1`

Protected routes need this header:

```http
Authorization: Bearer <JWT_TOKEN>
```

### Auth

| Method | Endpoint | Access | Body |
| :--- | :--- | :--- | :--- |
| POST | `/auth/signup` | Public | `name`, `email`, `password`, `role` (optional, default `attendee`) |
| POST | `/auth/login` | Public | `email`, `password` |

Login returns a `token` and `user`. Signup never returns the password.

### Events

| Method | Endpoint | Access | Body |
| :--- | :--- | :--- | :--- |
| POST | `/events` | Organizer | `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` |
| GET | `/events` | Public | Optional `?search=` on title or description |
| GET | `/events/:id` | Public | - |
| PATCH | `/events/:id` | Event owner | Any of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` |
| DELETE | `/events/:id` | Event owner | - |

Event list is newest first. Single event includes an `organizer` object. Updating `total_seats` recalculates `available_seats`, and an event with confirmed bookings cannot be deleted.

### Bookings

| Method | Endpoint | Access | Body |
| :--- | :--- | :--- | :--- |
| POST | `/bookings` | Logged in | `event_id`, `tickets_booked` |
| GET | `/bookings` | Logged in | - |
| PATCH | `/bookings/:id/cancel` | Booking owner | - |

Booking checks event existence, own-event rule, event date, and available seats. Price is calculated on the server. Cancelling returns the seats back to the event.

## Responses

Success:

```json
{ "success": true, "message": "Event created successfully", "data": {} }
```

Validation error:

```json
{ "success": false, "message": "Validation Error", "errors": [{ "field": "email", "message": "Invalid email address" }] }
```

Other errors only return `success` and `message`.

## Database

Tables: `users`, `events`, `bookings`. Full schema and constraints are in `schema.sql`.

## Links

- Live API: TODO
- Interview video: TODO
