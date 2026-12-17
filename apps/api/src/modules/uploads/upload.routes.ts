import { presignUploadSchema, type PresignUploadInput } from '@focusly/shared';
import { Router, type Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import type { ObjectStorageAdapter } from '../../adapters/storage.adapter.js';
import type { ApiEnv } from '../../config/env.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import type { UploadRepository } from './upload.repository.js';

const scanStatusSchema = z.object({
  status: z.enum(['pending_scan', 'clean', 'infected']),
});

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
}

export function createUploadRouter(
  uploadRepo: UploadRepository,
  storageAdapter: ObjectStorageAdapter,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.post(
    '/presign',
    requireAuth(env),
    validateBody(presignUploadSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const { fileName, mimeType, sizeBytes, purpose } = req.body as PresignUploadInput;
      const objectKey = `users/${req.auth!.userId}/${purpose}/${crypto.randomUUID().slice(0, 8)}-${sanitizeFileName(fileName)}`;
      const signedUploadUrl = await storageAdapter.createPresignedUploadUrl(
        objectKey,
        mimeType,
        sizeBytes,
      );

      const upload = await uploadRepo.save({
        userId: req.auth!.userId,
        objectKey,
        signedUploadUrl,
        storageConfigured: storageAdapter.isConfigured(),
        mimeType,
        sizeBytes,
        malwareScanStatus: 'pending_scan',
        retentionDays: 30,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      });

      res.status(201).json({ upload });
    },
  );

  router.patch(
    '/:uploadId/scan',
    requireAuth(env),
    requireRole('admin', 'moderator'),
    validateBody(scanStatusSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const updated = await uploadRepo.updateScanStatus(
        String(req.params.uploadId),
        req.body.status,
      );
      if (!updated) {
        res.status(404).json({ error: 'Upload not found' });
        return;
      }
      res.status(200).json({ upload: updated });
    },
  );

  return router;
}
