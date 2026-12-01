import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { positiveInteger, roleSchema, type AuthUser } from '../utils/validations.js';

const payloadSchema = z.object({ id: positiveInteger, role: roleSchema });

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.get('Authorization')?.trim();
  const token = header?.match(/^(?:Bearer\s+)?(\S+)$/i)?.[1];

  if (!token) {
    throw new AppError(401, 'Missing or invalid token');
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'Missing or invalid token');
  }

  const payload = payloadSchema.safeParse(decoded);
  if (!payload.success) {
    throw new AppError(401, 'Missing or invalid token');
  }

  req.user = payload.data;
  next();
};

export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new AppError(401, 'Missing or invalid token');
  return req.user;
}
