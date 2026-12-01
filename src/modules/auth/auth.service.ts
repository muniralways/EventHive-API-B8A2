import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import { DbError } from "../../utils/dbError.js";
import { findByEmail, insertUser } from "./auth.repository.js";
import type { LoginInput, SignupInput } from "./auth.validation.js";
import bcrypt from 'bcrypt';
import jwt from "jsonwebtoken"



export const signup = async (input: SignupInput)  =>{

    const password = await bcrypt.hash(input.password, 12);

    try {
        return await insertUser({...input,password })
    } catch (error) {
        if(DbError(error, '23505', 'users_email_key')){
            throw new AppError(409 ,'Email already registered')
        }
        throw error
    }

}


export const login = async ({ email, password }: LoginInput) => {
  const user = await findByEmail(email);
const matchPass = user ? await bcrypt.compare(password, user.password) : false;

  if (!user || !matchPass) {
    throw new AppError(401, 'Invalid email or password');
  }

  const { id, name, role } = user;
  const token = jwt.sign({ id, role }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
  });

  return { token, user: { id, name, email, role } };
};
