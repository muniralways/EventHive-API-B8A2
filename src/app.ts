
import express from "express"
import { errorHandler, notFound } from "./middleware/error.middleware.js";
import { authRoutes } from "./modules/auth/auth.route.js";
import { bookingRoutes } from "./modules/booking/booking.route.js";
import { eventRoutes } from "./modules/event/event.route.js";


export const app = express()


app.disable('x-powered-by');
app.use(express.json());
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/bookings', bookingRoutes)
app.use('/api/v1/events', eventRoutes)




app.use(notFound)
app.use(errorHandler)