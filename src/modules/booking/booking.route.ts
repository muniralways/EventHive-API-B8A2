import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { createBooking } from './booking.controller.js';

export const bookingRoutes = Router();

bookingRoutes.post('/', authenticate, createBooking);
