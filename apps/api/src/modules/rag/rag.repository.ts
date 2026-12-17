import type { RagResourceRecord, ResourceSourceInput, RetrievedPassage } from '@focusly/shared';
import crypto from 'node:crypto';

export interface RagRepository {
  addResource(input: ResourceSourceInput): Promise<RagResourceRecord>;
  retrieveRelevant(query: string, courseId?: string, limit?: number): Promise<RetrievedPassage[]>;
  listApproved(): Promise<RagResourceRecord[]>;
}

const SEED_RAG_RESOURCES: RagResourceRecord[] = [
  {
    id: 'rag-ts-strict',
    title: 'TypeScript Handbook — Strictness',
    url: 'https://www.typescriptlang.org/docs/handbook/2/basic-types.html',
    publisher: 'Microsoft TypeScript Official Docs',
    retrievedAt: '2026-12-01T00:00:00.000Z',
    excerpt:
      'Enabling strict mode in tsconfig turns on noImplicitAny and strictNullChecks, catching implicit any and null/undefined bugs at compile time.',
    courseId: 'course-ts-fullstack',
    conceptId: 'concept-ts-types',
    approved: true,
  },
  {
    id: 'rag-zod-runtime',
    title: 'Zod Documentation — Runtime Schema Validation',
    url: 'https://zod.dev/',
    publisher: 'Zod Official Documentation',
    retrievedAt: '2026-12-01T00:00:00.000Z',
    excerpt:
      'Zod validates untrusted runtime JSON payloads and infers static TypeScript types from schemas, protecting Express API boundaries.',
    courseId: 'course-ts-fullstack',
    conceptId: 'concept-zod-validation',
    approved: true,
  },
  {
    id: 'rag-owasp-jwt',
    title: 'OWASP Authentication & Session Management',
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
    publisher: 'OWASP Foundation',
    retrievedAt: '2026-12-01T00:00:00.000Z',
    excerpt:
      'Store refresh tokens in HttpOnly, SameSite cookies and rotate them on refresh to mitigate XSS token theft and replay attacks.',
    courseId: 'course-ts-fullstack',
    conceptId: 'concept-rest-auth',
    approved: true,
  },
  {
    id: 'rag-who-hygiene',
    title: 'WHO Guidelines on Hand Hygiene in Health Care',
    url: 'https://www.who.int/publications/i/item/9789241597906',
    publisher: 'World Health Organization',
    retrievedAt: '2026-12-01T00:00:00.000Z',
    excerpt:
      'The Five Moments for Hand Hygiene require cleaning hands before touching a patient, before aseptic procedures, and after body fluid exposure.',
    courseId: 'course-nursing-triage',
    conceptId: 'concept-hygiene',
    approved: true,
  },
];

function scoreOverlap(query: string, text: string): number {
  const tokens = query
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length >= 3);
  if (tokens.length === 0) return 0;
  const hay = text.toLowerCase();
  const hits = tokens.filter((t) => hay.includes(t)).length;
  return Number((hits / tokens.length).toFixed(2));
}

export class InMemoryRagRepository implements RagRepository {
  private readonly resources: RagResourceRecord[] = [...SEED_RAG_RESOURCES];

  async addResource(input: ResourceSourceInput): Promise<RagResourceRecord> {
    const record: RagResourceRecord = {
      id: `rag-${crypto.randomUUID().slice(0, 8)}`,
      title: input.title,
      url: input.url,
      publisher: input.publisher,
      retrievedAt: input.retrievedAt,
      excerpt: input.excerpt,
      courseId: input.courseId ?? null,
      conceptId: input.conceptId ?? null,
      approved: input.approved,
    };
    this.resources.unshift(record);
    return record;
  }

  async listApproved(): Promise<RagResourceRecord[]> {
    return this.resources.filter((r) => r.approved);
  }

  async retrieveRelevant(query: string, courseId?: string, limit = 3): Promise<RetrievedPassage[]> {
    const candidates = this.resources.filter(
      (r) => r.approved && (!courseId || r.courseId === courseId || r.courseId === null),
    );

    return candidates
      .map((r) => ({
        resourceId: r.id,
        title: r.title,
        url: r.url,
        publisher: r.publisher,
        retrievedAt: r.retrievedAt,
        excerpt: r.excerpt,
        score: scoreOverlap(query, `${r.title} ${r.excerpt}`),
      }))
      .filter((p) => p.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}
