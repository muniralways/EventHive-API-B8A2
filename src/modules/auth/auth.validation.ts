import { z } from 'zod';
import { roleSchema } from '../../utils/validations.js';

export const signupRequest = z.object({
  name: z.string().trim().min(1, 'Must not be empty'),
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
    message: 'Password must be 72 bytes or fewer',
  }),
  role: roleSchema.default('attendee'),
});

export const loginRequest = z.object({
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1),
});

export type SignupInput = z.output<typeof signupRequest>;
export type LoginInput = z.output<typeof loginRequest>;
