import { z } from 'zod';

const secondsPerUnit = { s: 1, m: 60, h: 3_600, d: 86_400, w: 604_800 };

const jwtExpiry = z.string().trim().regex(/^[1-9]\d*[smhdw]?$/i).transform((value) => {
  const unit = value.at(-1)?.toLowerCase() as keyof typeof secondsPerUnit;
  return Number.parseInt(value, 10) * (secondsPerUnit[unit] ?? 1);
}).pipe(z.int().positive());

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: jwtExpiry.prefault('7d'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  const names = result.error.issues.map(({ path }) => path.join('.'));
  throw new Error(`Missing or invalid environment settings: ${names.join(', ')}`);
}

export const env = result.data;
