import type { Request, Response } from 'express';
import { AppError } from '../../utils/app-error.js';
import { apiRespond } from '../../utils/api-response.js';
import * as authService from './auth.service.js';
import { loginRequest, signupRequest } from './auth.validation.js';

export const register = async (req: Request, res: Response): Promise<void> => {
  const result = signupRequest.safeParse(req.body);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'request',
      message: issue.message,
    }));
    throw new AppError(400, 'Validation Error', errors);
  }

  const user = await authService.signup(result.data);
  apiRespond(res, 201, 'User registered successfully', user);
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const result = loginRequest.safeParse(req.body);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
field: issue.path.join('.') || 'request',message: issue.message,
    }));
    throw new AppError(400, 'Validation Error', errors);
  }

  const data = await authService.login(result.data);
  apiRespond(res, 200, 'Login successful', data);
};
