import dns from 'node:dns';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { loadApiEnv } from './config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

async function bootstrap(): Promise<void> {
  const env = loadApiEnv();
  if (env.MONGODB_URI.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  const app = createApp(env);
  const httpServer = http.createServer(app);

  new SocketIOServer(httpServer, {
    cors: {
      origin: env.WEB_ORIGIN,
      credentials: true,
    },
  });

  if (env.NODE_ENV !== 'test') {
    const sevenMinutesMs = 7 * 60 * 1000;
    mongoose.set('bufferTimeoutMS', sevenMinutesMs);
    try {
      await mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: sevenMinutesMs,
        connectTimeoutMS: sevenMinutesMs,
      });
      console.log('[focusly-api] Connected to MongoDB');
    } catch (err) {
      console.warn('[focusly-api] MongoDB connection deferred/unavailable:', err);
    }
  }

  httpServer.listen(env.PORT, () => {
    console.log(`[focusly-api] Listening on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[focusly-api] Fatal startup error:', err);
  process.exit(1);
});