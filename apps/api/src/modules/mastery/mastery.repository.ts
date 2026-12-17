import type { MasteryRecord } from '@focusly/shared';
import crypto from 'node:crypto';

export interface MasteryRepository {
  listByLearner(learnerId: string): Promise<MasteryRecord[]>;
  findByLearnerAndConcept(learnerId: string, conceptId: string): Promise<MasteryRecord | null>;
  upsert(record: Omit<MasteryRecord, 'id'> & { id?: string }): Promise<MasteryRecord>;
}

export class InMemoryMasteryRepository implements MasteryRepository {
  private readonly records = new Map<string, MasteryRecord>();

  private key(learnerId: string, conceptId: string): string {
    return `${learnerId}::${conceptId}`;
  }

  async listByLearner(learnerId: string): Promise<MasteryRecord[]> {
    return Array.from(this.records.values()).filter((r) => r.learnerId === learnerId);
  }

  async findByLearnerAndConcept(
    learnerId: string,
    conceptId: string,
  ): Promise<MasteryRecord | null> {
    return this.records.get(this.key(learnerId, conceptId)) ?? null;
  }

  async upsert(record: Omit<MasteryRecord, 'id'> & { id?: string }): Promise<MasteryRecord> {
    const k = this.key(record.learnerId, record.conceptId);
    const existing = this.records.get(k);
    const saved: MasteryRecord = {
      ...record,
      id: existing?.id ?? record.id ?? `mast-${crypto.randomUUID().slice(0, 8)}`,
    };
    this.records.set(k, saved);
    return saved;
  }
}
