import { AppError } from '../../utils/app-error.js';
import { DbError } from '../../utils/dbError.js';
import type { AuthUser } from '../../utils/validations.js';
import * as eventRepo from './event.repository.js';
import type { CreateEventInput, UpdateEventInput } from './event.validation.js';

export const createEvent = async (input: CreateEventInput, organizerId: number) => {
  const event = await eventRepo.createEvent(input, organizerId);
  if (!event) throw new Error('Event insert returned no row');
  return event;
};

export const listEvents = (search?: string) => {
  return eventRepo.findAllEvents(search);
};

export const getEvent = async (id: number) => {
  const event = await eventRepo.findEventById(id);
  if (!event) throw new AppError(404, 'Event not found');

  const organizer = await eventRepo.findOrganizer(event.organizer_id);
  return { ...event, organizer };
};

const checkOwner = (organizerId: number, user: AuthUser, message: string) => {
  if (user.role !== 'organizer' || organizerId !== user.id) {
    throw new AppError(403, message);
  }
};

export const updateEvent = async (id: number, input: UpdateEventInput, user: AuthUser) => {
  const newTotal = input.total_seats;
  const ownerError = 'You can only update your own events';

  if (newTotal === undefined) {
    const event = await eventRepo.findEventById(id);
    if (!event) throw new AppError(404, 'Event not found');
    checkOwner(event.organizer_id, user, ownerError);

    const updated = await eventRepo.updateEvent(id, input);
    if (!updated) throw new AppError(404, 'Event not found');
    return updated;
  }

  while (true) {
    const event = await eventRepo.findEventCapacity(id);
    if (!event) throw new AppError(404, 'Event not found');
    checkOwner(event.organizer_id, user, ownerError);

    const soldTickets = Number(event.sold_tickets);
    if (newTotal < soldTickets) {
      throw new AppError(400, 'Total seats cannot be less than tickets already sold');
    }

    const availableSeats = newTotal - soldTickets;
    const changes = { ...input, available_seats: availableSeats };
    const updated = await eventRepo.updateEvent(id, changes, event);
    if (updated) return updated;

  }
};

export const deleteEvent = async (id: number, user: AuthUser) => {
  while (true) {
    const event = await eventRepo.findEventCapacity(id);
    if (!event) throw new AppError(404, 'Event not found');
    checkOwner(event.organizer_id, user, 'You can only delete your own events');

    if (Number(event.sold_tickets) > 0) {
      throw new AppError(400, 'Cannot delete an event with confirmed bookings');
    }

    try {
      const deleted = await eventRepo.deleteEvent(id, event);
      if (deleted) return;
    } catch (error) {
      if (DbError(error, '23514', 'events_no_confirmed_bookings')) {
        throw new AppError(400, 'Cannot delete an event with confirmed bookings');
      }
      throw error;
    }
  }
};
