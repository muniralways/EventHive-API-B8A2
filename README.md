# EventHive API

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)

A REST API for creating events and booking tickets, built with **TypeScript**, **Express 5** and **PostgreSQL**. Organizers manage their own events, attendees browse and book seats, and database rules keep seat counts and prices consistent even under concurrent requests.

**Live API:** [https://eventhive-api-b8a2.onrender.com/api/v1/events](https://eventhive-api-b8a2.onrender.com/api/v1/events)

> The live API is hosted on Render's free tier, so the first request after a period of inactivity can take 20–30 seconds while the instance wakes up.

## Overview

EventHive is a backend-focused project for an event booking platform. It has two user roles — `attendee` (default) and `organizer`:

- Anyone can browse and search events and view a single event with its organizer details.
- Organizers can create events and update or delete only their own events.
- Any authenticated user can book tickets for a future event — **except** organizers booking their own events.
- Attendees can cancel their own bookings before the event starts, and the seats are returned to the event.

## Live API

| Item | Link |
| --- | --- |
| Base URL | `https://eventhive-api-b8a2.onrender.com` |
| Public sample endpoint | [GET /api/v1/events](https://eventhive-api-b8a2.onrender.com/api/v1/events) |
| Local base URL | `http://localhost:3000/api/v1` |

There is no frontend in this repository — use the live URL above, or tools such as Postman, Thunder Client or `curl` to test the endpoints.

## Architecture

```mermaid
flowchart LR
    C[Client] --> A[Express App]
    A --> M[Router + Auth Middleware<br/>JWT verification and role checks]
    M --> V[Zod Validation<br/>body, params, query]
    V --> S[Service Layer<br/>business rules and ownership checks]
    S --> R[Repository Layer<br/>SQL queries via pg Pool]
    R --> DB[(PostgreSQL)]
```

Each module (`auth`, `event`, `booking`) follows the same layered structure:

```
route → controller → validation → service → repository → PostgreSQL
```

Controllers stay thin (parse the request, call the service, send a response), services own the business rules, and repositories own SQL.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Language | TypeScript (strict, ESM) |
| Runtime | Node.js 22 / 24 LTS |
| Framework | Express 5 |
| Database | PostgreSQL with `pg` (connection pool, SQL triggers and constraints) |
| Authentication | JWT (`jsonwebtoken`, HS256) + `bcrypt` password hashing |
| Validation | Zod schemas for bodies, params, query strings and environment variables |
| Dev tooling | `tsx` (watch mode + env-file loading), `tsc` for builds |

## Features

### Authentication and authorization

- `POST /api/v1/auth/signup` with name, email, password and optional role (`attendee` or `organizer`, defaults to `attendee`)
- Passwords hashed with **bcrypt** (cost 12) before storage; duplicate emails return `409 Email already registered`
- `POST /api/v1/auth/login` returns a signed JWT and safe user data (never the password hash)
- Protected routes accept `Authorization: Bearer <token>` (or a plain token header)
- JWT verification restricts the algorithm to `HS256` and re-validates the decoded payload (`id`, `role`) with Zod
- Role and ownership checks: organizer-only event creation; only the event owner can update or delete

### Events

- Public event list with optional `search` across title and description (uses PostgreSQL `ILIKE` with escaped wildcards)
- Public single-event lookup that includes organizer info (`id`, `name`, `email`)
- Organizer-only create, update (partial updates allowed) and delete
- Updates and deletes use optimistic seat-count checks and an explicit guard against deleting events with confirmed bookings

### Bookings

- Authenticated users can book one or more tickets for an event that has not started yet
- Organizers cannot book their own events
- Booking a ticket reserves seats and creates the booking in **one atomic SQL statement**
- `GET /api/v1/bookings` lists only the caller's bookings with event title, date and location
- `PATCH /api/v1/bookings/:id/cancel` cancels only the caller's confirmed booking before the event starts and restores the seats

### Data integrity and error handling

- PostgreSQL `CHECK` constraints for roles, booking status, seat bounds and non-negative prices
- Triggers for `updated_at`, booking total-price verification and preventing deletion of events with confirmed bookings
- Resizing an event recalculates `available_seats` from confirmed tickets and rejects sizes smaller than sold tickets
- Consistent JSON envelopes: `{ "success": true, "message", "data" }` and `{ "success": false, "message", "errors?" }`
- Central error handler maps malformed JSON (`400`), oversized bodies (`413`), invalid URLs (`400`) and unknown routes (`404`)

## API Endpoints

Base path: `/api/v1`. Protected routes require `Authorization: Bearer <JWT_TOKEN>`.

| Method | Endpoint | Access | Body / Query | Success |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/signup` | Public | `name`, `email`, `password`, optional `role` | `201 User registered successfully` |
| `POST` | `/auth/login` | Public | `email`, `password` | `200 Login successful` |
| `POST` | `/events` | Organizer | `title`, `description`, `category`, `date` (ISO), `location`, `total_seats`, `price` | `201 Event created successfully` |
| `GET` | `/events` | Public | optional `?search=...` | `200 Events retrieved successfully` |
| `GET` | `/events/:id` | Public | — | `200 Event retrieved successfully` |
| `PATCH` | `/events/:id` | Event owner | any subset of event fields | `200 Event updated successfully` |
| `DELETE` | `/events/:id` | Event owner | — | `200 Event deleted successfully` |
| `POST` | `/bookings` | Authenticated user | `event_id`, `tickets_booked` | `201 Tickets booked successfully` |
| `GET` | `/bookings` | Authenticated user | — (lists only the caller's bookings) | `200 Bookings retrieved successfully` |
| `PATCH` | `/bookings/:id/cancel` | Booking owner | — | `200 Booking cancelled successfully` |

### Example requests

```bash
# Public: list events (also the live demo link)
curl https://eventhive-api-b8a2.onrender.com/api/v1/events

# Register an account
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"secret123"}'

# Login and copy the token from the response
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"secret123"}'
```

## Project Structure

```
src/
├── app.ts                     # Express app: JSON parser, routes, 404 and error handlers
├── server.ts                  # Starts the HTTP server
├── config/
│   ├── db.ts                  # pg Pool + idempotent database setup (tables, triggers)
│   └── env.ts                 # Zod-validated environment variables
├── middleware/
│   ├── auth.middleware.ts     # JWT verification + req.user
│   └── error.ts               # notFound and central error handler
├── modules/
│   ├── auth/                  # signup / login: route, controller, service, repository, validation
│   ├── event/                 # event CRUD and search
│   └── booking/               # booking, list, cancel
├── types/express.d.ts         # Adds user to Express Request
└── utils/                     # AppError, DB error matcher, response helper, shared validators
```

## Dependencies

**Runtime** (from `package.json`):

| Package | Version | Purpose |
| --- | --- | --- |
| `express` | `^5.3.0` | HTTP framework and routing |
| `pg` | `^8.23.1` | PostgreSQL client and connection pool |
| `bcrypt` | `^6.0.0` | Password hashing (cost 12) |
| `jsonwebtoken` | `^9.0.3` | Signing and verifying JWTs (HS256) |
| `zod` | `^4.6.7` | Request and environment validation |
| `dotenv` | `^18.0.10` | `.env` file loading support |

**Development:**

| Package | Version | Purpose |
| --- | --- | --- |
| `typescript` | `^7.0.2` | Type checking and building to `dist/` |
| `tsx` | `^4.23.15` | Running TypeScript directly in dev/watch mode |
| `@types/express` | `^5.0.6` | TypeScript types for Express |
| `@types/pg` | `^8.23.1` | TypeScript types for `pg` |
| `@types/bcrypt` | `^6.0.0` | TypeScript types for bcrypt |
| `@types/jsonwebtoken` | `^9.0.10` | TypeScript types for jsonwebtoken |

**External requirement:** a running PostgreSQL database and Node.js 22 or 24 LTS.

## Run Locally

**Prerequisites:** Node.js 22 or 24 LTS and a PostgreSQL database (local or hosted).

1. Clone and install:

   ```bash
   git clone https://github.com/muniralways/EventHive-API-B8A2.git
   cd EventHive-API-B8A2
   npm ci
   ```

2. Create the environment file:

   ```bash
   cp .env.example .env
   # Windows PowerShell: Copy-Item .env.example .env
   ```

3. Set the variables in `.env`:

   | Variable | Purpose | Example |
   | --- | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:password@host:5432/dbname` |
   | `JWT_SECRET` | Secret used to sign JWTs | a long random string |
   | `JWT_EXPIRES_IN` | Token lifetime (`s`, `m`, `h`, `d`, `w` supported) | `7d` |
   | `PORT` | Port the API listens on | `3000` |

4. Create the tables and database rules (safe to run again — it does not delete existing rows):

   ```bash
   npm run db:setup
   ```

5. Start the dev server:

   ```bash
   npm run dev
   ```

   The API is now available at `http://localhost:3000/api/v1`.

**Other scripts:**

| Command | Description |
| --- | --- |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled app (`dist/server.js`) |
| `npm run typecheck` | Type-check without emitting files |
| `npm run db:setup` | Create/refresh tables, triggers and constraints |

## Challenges & How I Solved Them

- **Preventing overbooking under concurrent requests:** instead of checking seats in one query and updating in another, a booking is created with a single CTE: a conditional `UPDATE events SET available_seats = available_seats - $tickets WHERE ... AND available_seats >= $tickets` reserves the seats, and the booking row is inserted from the updated row. If the reservation fails, the service loop re-reads the event and returns a precise error (event not found, own event, already started, or insufficient seats).
- **Keeping seat counts correct when bookings are cancelled:** cancellation locks the event row (`FOR UPDATE OF e`), marks the booking `cancelled` and returns the tickets to `available_seats` in the same SQL statement, so seats can never be restored twice.
- **Resizing events that already have bookings:** when an organizer changes `total_seats`, the service sums confirmed tickets, rejects a total smaller than tickets already sold, recalculates `available_seats`, and updates only if the seat counts still match the values it read (optimistic concurrency guard).
- **Protecting data at the database level:** PostgreSQL triggers refresh `updated_at`, verify that `total_price` equals `tickets_booked × event price`, and raise an error if someone tries to delete an event with confirmed bookings. Constraint violations (`23514`) and unique violations (`23505`) are translated into clear `4xx` responses.
- **Consistent validation and errors:** Zod schemas validate bodies, route params and query strings (including ISO dates, two-decimal prices and bcrypt's 72-byte password limit). A central error handler keeps all error responses in the same shape, and malformed JSON is returned as a validation error instead of crashing.
- **Safe search input:** user search text has `%`, `_` and `\` escaped before being used in an `ILIKE` pattern, so wildcard characters are treated literally.

## Why These Technologies?

- **TypeScript:** catches mistakes at compile time and makes the layered modules, request inputs and database rows easier to reason about.
- **Express 5:** a minimal, well-understood HTTP framework with native async error handling, which keeps the codebase small and focused on API design.
- **PostgreSQL:** booking hinges on relationships and invariants (seats, prices, ownership), so a relational database with transactions, row locks, constraints and triggers is a much stronger fit than a schemaless store.
- **Raw SQL with `pg`:** keeps every query visible and lets the project use PostgreSQL-specific features (CTEs, `FOR UPDATE`, triggers, `ILIKE`) directly.
- **Zod:** one validation library for request payloads and environment variables, with TypeScript types inferred from the schemas.
- **JWT + bcrypt:** stateless authentication suited to a REST API, with an industry-standard password hash.
- **`tsx` + Node's built-in tooling:** fast TypeScript development without a heavy build pipeline.

## Future Improvements

- Automated unit and integration tests (Node's built-in test runner is already wired into the `test` script)
- Refresh tokens, logout and token revocation
- Pagination, sorting and category filters for the event list
- Rate limiting, Helmet and CORS configuration for production
- Docker Compose for one-command local PostgreSQL setup
- An OpenAPI/Swagger specification and a frontend client

## Links

- **Live API:** https://eventhive-api-b8a2.onrender.com/api/v1/events
- **Repository:** https://github.com/muniralways/EventHive-API-B8A2
- **Author's GitHub:** https://github.com/muniralways

## About the Author

**Shirajam Munir** — Full-Stack MERN Developer

- Portfolio: https://shirajam-munir.vercel.app/
- LinkedIn: https://www.linkedin.com/in/munirbd/
- GitHub: https://github.com/muniralways
- Email: mdmunir2026@gmail.com
