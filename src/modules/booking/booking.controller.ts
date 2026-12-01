import type { Request, Response } from 'express';
import { currentUser } from "../../middleware/auth.middleware.js";
import { AppError } from "../../utils/app-error.js";
import { apiRespond } from "../../utils/api-response.js";
import * as bookingService from "./booking.service.js";
import { createBookingRequest, cancelBookingRequest } from "./booking.validations.js";

export const listBookings = async (req: Request, res: Response): Promise<void> => {
  const data = await bookingService.listBookings(currentUser(req).id);

  apiRespond(res, 200, 'Bookings retrieved successfully', data);
};

export const createBooking = async (req: Request, res: Response): Promise<void> => {
  const result = createBookingRequest.shape.body.safeParse(req.body);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'request',
      message: issue.message,
    }));
    throw new AppError(400, 'Validation Error', errors);
  }

  const booking = await bookingService.createBooking(result.data, currentUser(req).id);

  apiRespond(res, 201, 'Tickets booked successfully', booking);
};

export const cancelBooking = async (req: Request, res: Response): Promise<void> => {
  const result = cancelBookingRequest.shape.params.safeParse(req.params);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'id',
      message: issue.message,
    }));

    throw new AppError(400, 'Validation Error', errors);
  }

  const booking = await bookingService.cancelBooking(result.data.id, currentUser(req).id);

  apiRespond(res, 200, 'Booking cancelled successfully', booking);
};
