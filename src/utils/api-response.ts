import type { Response } from 'express';

export const apiRespond = <T>(res: Response, status: 200 | 201, message: string, data: T): void => {
  res.status(status).json({ success: true, message, data });
};
