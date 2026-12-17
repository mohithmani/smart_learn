import crypto from 'node:crypto';
import type {
  AiHallucinationReview,
  BetaMetricEvent,
  CreateAiHallucinationReviewInput,
  CreateBetaMetricEventInput,
  ResolveAiHallucinationReviewInput,
} from '@focusly/shared';

export interface TelemetryRepository {
  recordEvent(userId: string, input: CreateBetaMetricEventInput): Promise<BetaMetricEvent>;
  listEvents(): Promise<BetaMetricEvent[]>;
  createAiReview(
    reportedByUserId: string,
    input: CreateAiHallucinationReviewInput,
  ): Promise<AiHallucinationReview>;
  listAiReviews(): Promise<AiHallucinationReview[]>;
  resolveAiReview(
    reviewId: string,
    reviewedByUserId: string,
    input: ResolveAiHallucinationReviewInput,
  ): Promise<AiHallucinationReview | null>;
}

/** In-memory telemetry repository for closed-beta KPIs and AI hallucination reviews. */
export class InMemoryTelemetryRepository implements TelemetryRepository {
  private readonly events: BetaMetricEvent[] = [];
  private readonly reviews = new Map<string, AiHallucinationReview>();

  async recordEvent(userId: string, input: CreateBetaMetricEventInput): Promise<BetaMetricEvent> {
    const event: BetaMetricEvent = {
      id: `evt_${crypto.randomUUID()}`,
      userId,
      recordedAt: new Date().toISOString(),
      ...input,
    };
    this.events.push(event);
    return event;
  }

  async listEvents(): Promise<BetaMetricEvent[]> {
    return [...this.events];
  }

  async createAiReview(
    reportedByUserId: string,
    input: CreateAiHallucinationReviewInput,
  ): Promise<AiHallucinationReview> {
    const now = new Date().toISOString();
    const review: AiHallucinationReview = {
      id: `rev_${crypto.randomUUID()}`,
      reportedByUserId,
      status: 'open',
      createdAt: now,
      updatedAt: now,
      ...input,
    };
    this.reviews.set(review.id, review);
    return review;
  }

  async listAiReviews(): Promise<AiHallucinationReview[]> {
    return Array.from(this.reviews.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async resolveAiReview(
    reviewId: string,
    reviewedByUserId: string,
    input: ResolveAiHallucinationReviewInput,
  ): Promise<AiHallucinationReview | null> {
    const existing = this.reviews.get(reviewId);
    if (!existing) return null;
    const updated: AiHallucinationReview = {
      ...existing,
      status: input.status,
      resolutionNotes: input.resolutionNotes,
      reviewedByUserId,
      updatedAt: new Date().toISOString(),
    };
    this.reviews.set(reviewId, updated);
    return updated;
  }
}
