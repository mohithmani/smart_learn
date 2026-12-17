import 'dotenv/config';
import { z } from 'zod';

const workerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
});

export type WorkerEnv = z.infer<typeof workerEnvSchema>;

/** Validates and returns typed worker environment configuration. */
export function loadWorkerEnv(raw: NodeJS.ProcessEnv = process.env): WorkerEnv {
  return workerEnvSchema.parse(raw);
}
