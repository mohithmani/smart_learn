import type { CreateMeetingInput, MeetingRecord } from '@focusly/shared';
import crypto from 'node:crypto';

export interface MeetingRepository {
  listAll(): Promise<MeetingRecord[]>;
  findById(id: string): Promise<MeetingRecord | null>;
  create(hostUserId: string, input: CreateMeetingInput): Promise<MeetingRecord>;
  update(record: MeetingRecord): Promise<MeetingRecord>;
}

const SEED_MEETINGS: MeetingRecord[] = [
  {
    id: 'mtg-ts-office-hours',
    title: 'TypeScript & Zod Live Q&A Session',
    courseId: 'course-ts-fullstack',
    hostUserId: 'inst-seed-1',
    provider: 'livekit',
    scheduledAt: '2026-12-20T16:00:00.000Z',
    durationMinutes: 60,
    waitingRoomEnabled: true,
    screenSharingAllowed: true,
    recordingEnabled: true,
    externalSpaceId: 'room-mtg-ts-office-hours',
    joinUrl: null,
    createdAt: '2026-12-13T00:00:00.000Z',
  },
];

export class InMemoryMeetingRepository implements MeetingRepository {
  private readonly meetings: MeetingRecord[] = [...SEED_MEETINGS];

  async listAll(): Promise<MeetingRecord[]> {
    return [...this.meetings];
  }

  async findById(id: string): Promise<MeetingRecord | null> {
    return this.meetings.find((m) => m.id === id) ?? null;
  }

  async create(hostUserId: string, input: CreateMeetingInput): Promise<MeetingRecord> {
    const id = `mtg-${crypto.randomUUID().slice(0, 8)}`;
    const record: MeetingRecord = {
      id,
      title: input.title,
      courseId: input.courseId ?? null,
      hostUserId,
      provider: input.provider,
      scheduledAt: input.scheduledAt,
      durationMinutes: input.durationMinutes,
      waitingRoomEnabled: input.waitingRoomEnabled,
      screenSharingAllowed: input.screenSharingAllowed,
      recordingEnabled: input.recordingEnabled,
      externalSpaceId: input.provider === 'livekit' ? `room-${id}` : null,
      joinUrl: null,
      createdAt: new Date().toISOString(),
    };
    this.meetings.unshift(record);
    return record;
  }

  async update(record: MeetingRecord): Promise<MeetingRecord> {
    const idx = this.meetings.findIndex((m) => m.id === record.id);
    if (idx !== -1) {
      this.meetings[idx] = record;
    }
    return record;
  }
}
