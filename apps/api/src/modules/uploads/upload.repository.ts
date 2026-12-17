import type { PresignedUploadRecord } from '@focusly/shared';
import crypto from 'node:crypto';

export interface UploadRepository {
  save(record: Omit<PresignedUploadRecord, 'uploadId'>): Promise<PresignedUploadRecord>;
  findById(uploadId: string): Promise<PresignedUploadRecord | null>;
  updateScanStatus(
    uploadId: string,
    status: PresignedUploadRecord['malwareScanStatus'],
  ): Promise<PresignedUploadRecord | null>;
}

export class InMemoryUploadRepository implements UploadRepository {
  private readonly uploads = new Map<string, PresignedUploadRecord>();

  async save(record: Omit<PresignedUploadRecord, 'uploadId'>): Promise<PresignedUploadRecord> {
    const saved: PresignedUploadRecord = {
      ...record,
      uploadId: `upl-${crypto.randomUUID().slice(0, 8)}`,
    };
    this.uploads.set(saved.uploadId, saved);
    return saved;
  }

  async findById(uploadId: string): Promise<PresignedUploadRecord | null> {
    return this.uploads.get(uploadId) ?? null;
  }

  async updateScanStatus(
    uploadId: string,
    status: PresignedUploadRecord['malwareScanStatus'],
  ): Promise<PresignedUploadRecord | null> {
    const existing = this.uploads.get(uploadId);
    if (!existing) return null;
    const updated: PresignedUploadRecord = { ...existing, malwareScanStatus: status };
    this.uploads.set(uploadId, updated);
    return updated;
  }
}
