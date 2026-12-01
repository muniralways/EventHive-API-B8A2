import { Router } from 'express';
import type { RequestHandler } from 'express';
import { authenticate, currentUser } from '../../middleware/auth.middleware.js';
import { AppError } from '../../utils/app-error.js';
import { createEvent, deleteEvent, getEvent, listEvents, updateEvent } from './event.controller.js';

export const eventRoutes = Router();

const organizerOnly: RequestHandler = (req, _res, next) => {
  if (currentUser(req).role !== 'organizer') {
    throw new AppError(403, 'Insufficient permissions');
  }
  next();
};

eventRoutes.get('/', listEvents);
eventRoutes.get('/:id', getEvent);
eventRoutes.post('/', authenticate, organizerOnly, createEvent);
eventRoutes.patch('/:id', authenticate, updateEvent);
eventRoutes.delete('/:id', authenticate, deleteEvent);
