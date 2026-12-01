import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { cancelBooking, createBooking, listBookings } from './booking.controller.js';

export const bookingRoutes = Router();

bookingRoutes.post('/', authenticate, createBooking);
bookingRoutes.get('/', authenticate, listBookings);
bookingRoutes.patch('/:id/cancel', authenticate, cancelBooking);
