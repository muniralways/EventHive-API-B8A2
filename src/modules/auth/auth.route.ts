import { Router } from 'express';
import { login, register } from './auth.controller.js';

export const authRoutes = Router();

authRoutes.post('/signup', register);

authRoutes.post('/login', login);
