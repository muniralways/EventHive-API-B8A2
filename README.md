# EventHive API

EventHive is a REST API for browsing events and booking tickets. Organizers can manage their own events. Both roles can book tickets, but organizers cannot book their own events.

- **Live API:** [Live API LINK](https://eventhive-api-b8a2.onrender.com/)
- **Interview video:** [Interview video](https://drive.google.com/drive/folders/1m3_QQCbxZM-Vy1-SSn6MMw5jhDS-Tpqe?usp=sharing)

## Run locally

Use Node.js 22 or 24 LTS and a PostgreSQL database.

```bash
npm ci
cp .env.example .env
```



Run `npm run db:setup` once to create the tables and database rules before starting the API. You can run it again on an existing database without losing rows.

```bash
npm run db:setup
npm run dev
```


The default local URL is `http://localhost:3000`. To run the compiled app, use `npm run build` and then `npm start`. Use `npm run typecheck` to check TypeScript without building.

## API endpoints

Protected routes accept `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`.

| Method and path | Access | Input | Success |
| --- | --- | --- | --- |
| `POST /api/v1/auth/signup` | Public | `name`, `email`, `password`, optional `role` (defaults to `attendee`) | `201 User registered successfully` |
| `POST /api/v1/auth/login` | Public | `email`, `password` | `200 Login successful` |
| `POST /api/v1/events` | Organizer | `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` | `201 Event created successfully` |
| `GET /api/v1/events` | Public | Optional `?search=...` | `200 Events retrieved successfully` |
| `GET /api/v1/events/:id` | Public | Event ID in the path | `200 Event retrieved successfully` |
| `PATCH /api/v1/events/:id` | Event owner | At least one field from the event create body | `200 Event updated successfully` |
| `DELETE /api/v1/events/:id` | Event owner | Event ID in the path | `200 Event deleted successfully` |
| `POST /api/v1/bookings` | Any authenticated user | `event_id`, `tickets_booked` | `201 Tickets booked successfully` |
| `GET /api/v1/bookings` | Any authenticated user | None; lists only the caller's bookings | `200 Bookings retrieved successfully` |
| `PATCH /api/v1/bookings/:id/cancel` | Booking owner | Booking ID in the path | `200 Booking cancelled successfully` |

