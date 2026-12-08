import { z } from 'zod';

const levelSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);

export const profileInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  yearsOfExperience: z.number().int().min(0).max(60),
  currentSkills: z
    .array(z.object({ name: z.string().trim().min(1), level: levelSchema }))
    .max(200),
  goalType: z.enum(['role', 'project', 'stack']),
  goal: z.string().trim().min(1).max(1000),
  targetSkills: z.array(z.string().trim().min(1)).max(200),
});

export const stepStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'done']),
});
