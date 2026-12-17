import { describe, expect, it } from 'vitest';
import { loadWorkerEnv } from '../config/env.js';
import { WORKER_QUEUES } from '../queues/index.js';

describe('@focusly/worker configuration', () => {
  it('defines all expected BullMQ queues', () => {
    expect(Object.values(WORKER_QUEUES)).toContain('embeddings');
    expect(Object.values(WORKER_QUEUES)).toContain('notifications');
  });

  it('loads default worker env safely', () => {
    const env = loadWorkerEnv({});
    expect(env.REDIS_URL).toBe('redis://localhost:6379');
  });
});
