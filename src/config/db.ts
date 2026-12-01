import { Pool } from 'pg';
import { env } from './env.js';


export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 5_000,
});

pool.on('connect', () => {
  console.log('PG database connect successfuly')
})
pool.on('error', (error) => {
  console.error('Idle PostgreSQL client error:', error);
});
