import { z } from 'zod';

export const jobParamsSchema = z.object({
  jobId: z.string().uuid('jobId must be a valid UUID'),
});

export type JobParams = z.infer<typeof jobParamsSchema>;
