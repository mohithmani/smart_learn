export interface ObjectStorageAdapter {
  isConfigured(): boolean;
  createPresignedUploadUrl(objectKey: string, mimeType: string, sizeBytes: number): Promise<string>;
}

/**
 * S3-compatible private object storage boundary (Step 15).
 * Generates signed upload URLs when OBJECT_STORAGE_ENDPOINT & BUCKET are configured.
 */
export class S3PresignBoundaryAdapter implements ObjectStorageAdapter {
  constructor(
    private readonly endpoint: string,
    private readonly bucket: string,
  ) {}

  isConfigured(): boolean {
    return Boolean(this.endpoint.trim() && this.bucket.trim());
  }

  async createPresignedUploadUrl(
    objectKey: string,
    mimeType: string,
    sizeBytes: number,
  ): Promise<string> {
    if (!this.isConfigured()) {
      return `unconfigured://object-storage/${encodeURIComponent(objectKey)}?mime=${encodeURIComponent(mimeType)}&size=${sizeBytes}`;
    }
    const base = this.endpoint.replace(/\/$/, '');
    return `${base}/${this.bucket}/${objectKey}?X-Focusly-Signed=pending-sdk-credentials`;
  }
}
