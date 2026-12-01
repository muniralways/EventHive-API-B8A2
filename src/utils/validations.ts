import { z } from "zod";

export const roleSchema = z.enum(['attendee', 'organizer']);


export const positiveInteger = z.number().int().min(1, 'Must be at least 1').max(2_147_483_647);
export const idParams = z.object({
  id: z.string().regex(/^\d+$/, 'Must be a positive integer').transform(Number).pipe(positiveInteger),
});


export type Role = z.infer<typeof roleSchema>;

export type AuthUser = {
  id: number;
  role: Role;
};
