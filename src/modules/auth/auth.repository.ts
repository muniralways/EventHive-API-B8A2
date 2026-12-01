import { pool } from '../../config/db.js';
import type { Role } from '../../utils/validations.js';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

type RegisterUser = PublicUser & { created_at: Date; updated_at: Date };
type UserWithPassword = PublicUser & { password: string };

export const insertUser = async (
  user: Omit<PublicUser, 'id'> & { password: string },
): Promise<RegisterUser> => {
  const { rows } = await pool.query<RegisterUser>(
 `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [user.name, user.email, user.password, user.role],
  );

  const [created] = rows;
  if (!created) throw new Error('Failed to create user');
  return created;
};

export const findByEmail = async (email: string): Promise<UserWithPassword | undefined> => {
  const { rows } = await pool.query<UserWithPassword>(
 'SELECT id, name, email, role, password FROM users WHERE email = $1',
    [email],
  );
  return rows[0];
};
