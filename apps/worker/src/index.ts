import { Redis } from 'ioredis';
import { loadWorkerEnv } from './config/env.js';
import { WORKER_QUEUES } from './queues/index.js';

async function bootstrap(): Promise<void> {
  const env = loadWorkerEnv();
  const connection = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
  });

  try {
    await connection.connect();
    console.log(
      `[focusly-worker] Connected to Redis. Registered queues: ${Object.values(WORKER_QUEUES).join(', ')}`,
    );
  } catch (err) {
    console.warn('[focusly-worker] Redis unavailable at startup:', err);
  }
}

bootstrap().catch((err) => {
  console.error('[focusly-worker] Fatal worker error:', err);
  process.exit(1);
});
