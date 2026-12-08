import { z } from 'zod';

export const llmStepSchema = z.object({
  skill: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  hours: z.number().positive().max(200),
  reason: z.string().min(1),
});

export const llmPathSchema = z.object({
  steps: z.array(llmStepSchema).min(1),
  skipped: z.array(z.string()).default([]),
  notes: z.array(z.string()).default([]),
});

export type LlmPath = z.infer<typeof llmPathSchema>;
export type LlmStep = z.infer<typeof llmStepSchema>;
