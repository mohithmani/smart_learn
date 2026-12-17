import type { RoadmapRecord } from '@focusly/shared';
import crypto from 'node:crypto';

export interface RoadmapRepository {
  listByUser(userId: string): Promise<RoadmapRecord[]>;
  findById(id: string): Promise<RoadmapRecord | null>;
  save(roadmap: Omit<RoadmapRecord, 'id'>): Promise<RoadmapRecord>;
  update(roadmap: RoadmapRecord): Promise<RoadmapRecord>;
}

export class InMemoryRoadmapRepository implements RoadmapRepository {
  private readonly roadmaps: RoadmapRecord[] = [];

  async listByUser(userId: string): Promise<RoadmapRecord[]> {
    return this.roadmaps.filter((r) => r.userId === userId).sort((a, b) => b.version - a.version);
  }

  async findById(id: string): Promise<RoadmapRecord | null> {
    return this.roadmaps.find((r) => r.id === id) ?? null;
  }

  async save(roadmap: Omit<RoadmapRecord, 'id'>): Promise<RoadmapRecord> {
    const saved: RoadmapRecord = {
      ...roadmap,
      id: `rm-${crypto.randomUUID().slice(0, 8)}`,
    };
    this.roadmaps.push(saved);
    return saved;
  }

  async update(roadmap: RoadmapRecord): Promise<RoadmapRecord> {
    const idx = this.roadmaps.findIndex((r) => r.id === roadmap.id);
    if (idx !== -1) {
      this.roadmaps[idx] = roadmap;
    }
    return roadmap;
  }
}
