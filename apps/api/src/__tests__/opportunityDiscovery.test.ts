import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { CSE_SPECIALIZATION_IDS, type DiscoveredOpportunity } from '@focusly/shared';
import { createApp } from '../app.js';
import type {
  AIProviderAdapter,
  AIGenerateRequest,
  AIGenerateRawResponse,
} from '../adapters/ai.adapter.js';
import type { LearnerProfileRepository } from '../modules/learner-profiles/learnerProfile.repository.js';
import { loadApiEnv } from '../config/env.js';

function createInMemoryProfileRepo(): LearnerProfileRepository {
  const store = new Map<string, Awaited<ReturnType<LearnerProfileRepository['upsertByUserId']>>>();
  return {
    async findByUserId(userId) {
      return store.get(userId) ?? null;
    },
    async upsertByUserId(userId, input) {
      const profile = {
        userId,
        ...input,
        streamId: input.standaloneMode ? null : (input.streamId ?? null),
        specializationId: input.standaloneMode ? null : (input.specializationId ?? null),
        careerPathId: input.standaloneMode ? null : (input.careerPathId ?? null),
        updatedAt: new Date().toISOString(),
      };
      store.set(userId, profile);
      return profile;
    },
  };
}

function createMockOllamaAdapter(): AIProviderAdapter {
  return {
    id: 'ollama-gemma',
    model: 'gemma3:4b',
    isConfigured: () => true,
    generate: async (input: AIGenerateRequest): Promise<AIGenerateRawResponse> => {
      const prompt = input.userPrompt;
      const specMatch = prompt.match(/Specialization:\s*([^\n]+)/i);
      const levelMatch = prompt.match(/Skill Level:\s*([^\n]+)/i);
      const spec = specMatch?.[1]?.trim() ?? 'MERN Stack Development';
      const level = levelMatch?.[1]?.trim() ?? 'beginner';
      return {
        provider: 'ollama-gemma',
        model: 'gemma3:4b',
        rawText: JSON.stringify({
          searchRequirement: `Find ${level}-friendly hackathons, workshops, and coding competitions for ${spec}. Prioritise student-friendly online opportunities on Unstop, Devpost, and DoraHacks.`,
          reasonTemplate: `Recommended because your ${spec} profile at ${level} level aligns with the required skills.`,
        }),
      };
    },
  };
}

function createMockGeminiAdapter(): AIProviderAdapter {
  return {
    id: 'gemini',
    model: 'gemini-2.5-flash',
    isConfigured: () => true,
    generate: async (): Promise<AIGenerateRawResponse> => {
      const payload = {
        opportunities: [
          {
            eventName: 'Global Full-Stack Student Sprint',
            category: 'hackathons',
            organiser: 'OpenWeb Collective',
            platform: 'Devpost',
            shortExplanation:
              'Build an end-to-end web application using React, Express, and MongoDB in 48 hours.',
            skillsRequired: ['React', 'Node.js', 'MongoDB'],
            suitableLevel: 'beginner_friendly',
            mode: 'online',
            officialRegistrationLink: 'https://devpost.com/hackathons',
            eventDate: '2027-08-15',
            registrationDeadline: '2027-08-10',
          },
          {
            eventName: 'Expired Legacy Hackathon 2020',
            category: 'hackathons',
            organiser: 'Old Org',
            platform: 'Unstop',
            shortExplanation: 'This event already ended in 2020 and must be filtered out.',
            skillsRequired: ['React'],
            suitableLevel: 'beginner',
            eligibility: 'All students',
            entryFee: 'Free',
            cashPrize: '$500',
            mode: 'online',
            officialRegistrationLink: 'https://unstop.com/expired-2020',
            eventDate: '2020-05-01',
            registrationDeadline: '2020-04-20',
          },
          {
            eventName: 'Advanced Distributed Consensus Championship',
            category: 'coding_competitions',
            organiser: 'Systems Guild',
            platform: 'DoraHacks',
            shortExplanation:
              'High-complexity systems and distributed engineering competition for advanced builders.',
            skillsRequired: ['Kubernetes', 'Terraform', 'Go'],
            suitableLevel: 'advanced',
            eligibility: 'Experienced engineers',
            entryFee: 'Free',
            cashPrize: '$10,000',
            mode: 'online',
            officialRegistrationLink: 'https://dorahacks.io/hackathon',
            eventDate: '2027-09-20',
            registrationDeadline: '2027-09-10',
          },
        ],
      };

      return {
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        rawText: JSON.stringify(payload),
      };
    },
  };
}

describe('AI-Powered CSE Opportunity Discovery (/api/v1/opportunities/discover)', () => {
  const env = loadApiEnv({ NODE_ENV: 'test' });

  function signLearner(userId: string) {
    return jwt.sign(
      { sub: userId, email: `${userId}@example.com`, roles: ['learner'] },
      env.JWT_ACCESS_SECRET,
    );
  }

  it('tailors recommendations across all 4 CSE specializations and keeps coding platforms separate', async () => {
    const app = createApp(env, {
      learnerProfileRepository: createInMemoryProfileRepo(),
      aiProviderAdapter: createMockOllamaAdapter(),
      geminiAdapter: createMockGeminiAdapter(),
    });
    const token = signLearner('learner-cse-all');

    const topIdsBySpec = new Map<string, string[]>();

    for (const specializationId of CSE_SPECIALIZATION_IDS) {
      const res = await request(app)
        .post('/api/v1/opportunities/discover')
        .set('Authorization', `Bearer ${token}`)
        .send({
          specializationId,
          skillLevel: 'intermediate',
          allowExternalCloud: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.specializationId).toBe(specializationId);
      expect(res.body.searchRequirement).toBeTruthy();

      const events = res.body.events as DiscoveredOpportunity[];
      const platforms = res.body.codingPlatforms as DiscoveredOpportunity[];

      expect(events.length).toBeGreaterThanOrEqual(1);
      expect(platforms.length).toBeGreaterThanOrEqual(1);
      expect(events.every((item) => item.category !== 'coding_platforms')).toBe(true);
      expect(platforms.every((item) => item.category === 'coding_platforms')).toBe(true);

      for (const item of [...events, ...platforms]) {
        expect(item.entryFee.length).toBeGreaterThan(0);
        expect(item.cashPrize.length).toBeGreaterThan(0);
        expect(item.eligibility.length).toBeGreaterThan(0);
        expect(item.officialRegistrationLink).toMatch(/^https:\/\//);
        expect(item.recommendationReason.length).toBeGreaterThan(0);
      }

      topIdsBySpec.set(
        specializationId,
        events.slice(0, 3).map((item) => item.id),
      );
    }

    // Verify top recommendations differ across specializations
    const mernTop = topIdsBySpec.get('spec-cs-mern')?.[0];
    const cyberTop = topIdsBySpec.get('spec-cs-cybersecurity')?.[0];
    const aimlTop = topIdsBySpec.get('spec-cs-aiml')?.[0];
    expect(new Set([mernTop, cyberTop, aimlTop]).size).toBeGreaterThanOrEqual(2);
  });

  it('filters expired Gemini events, applies safe defaults, and guards beginners from advanced competitions', async () => {
    const app = createApp(env, {
      learnerProfileRepository: createInMemoryProfileRepo(),
      aiProviderAdapter: createMockOllamaAdapter(),
      geminiAdapter: createMockGeminiAdapter(),
    });
    const token = signLearner('learner-cse-levels');

    const beginnerRes = await request(app)
      .post('/api/v1/opportunities/discover')
      .set('Authorization', `Bearer ${token}`)
      .send({
        specializationId: 'spec-cs-mern',
        skillLevel: 'beginner',
        allowExternalCloud: true,
      });

    expect(beginnerRes.status).toBe(200);
    const beginnerEvents = beginnerRes.body.events as DiscoveredOpportunity[];

    // Expired 2020 event must never appear
    expect(beginnerEvents.some((e) => e.eventName.includes('Expired Legacy'))).toBe(false);

    // Beginner must not receive non-beginner-friendly advanced competitions
    expect(beginnerEvents.some((e) => e.suitableLevel === 'advanced')).toBe(false);

    // Gemini event with missing fields should have safe fallback labels
    const geminiSprint = beginnerEvents.find((e) =>
      e.eventName.includes('Global Full-Stack Student Sprint'),
    );
    expect(geminiSprint).toBeDefined();
    expect(geminiSprint?.entryFee).toBe('Not specified');
    expect(geminiSprint?.cashPrize).toBe('Not announced');
    expect(geminiSprint?.eligibility).toBe('Check official event page');

    // Advanced student CAN see advanced competitions
    const advancedRes = await request(app)
      .post('/api/v1/opportunities/discover')
      .set('Authorization', `Bearer ${token}`)
      .send({
        specializationId: 'spec-cs-cloud-devops',
        skillLevel: 'advanced',
        allowExternalCloud: true,
      });

    expect(advancedRes.status).toBe(200);
    const advancedEvents = advancedRes.body.events as DiscoveredOpportunity[];
    expect(advancedEvents.some((e) => e.suitableLevel === 'advanced')).toBe(true);
  });

  it('persists manual save, interested, and registered interactions without auto-registering', async () => {
    const app = createApp(env, {
      learnerProfileRepository: createInMemoryProfileRepo(),
      aiProviderAdapter: createMockOllamaAdapter(),
      geminiAdapter: createMockGeminiAdapter(),
    });
    const token = signLearner('learner-cse-state');

    const discoverRes = await request(app)
      .post('/api/v1/opportunities/discover')
      .set('Authorization', `Bearer ${token}`)
      .send({
        specializationId: 'spec-cs-aiml',
        skillLevel: 'intermediate',
        allowExternalCloud: false,
      });

    expect(discoverRes.status).toBe(200);
    const firstEventId = (discoverRes.body.events as DiscoveredOpportunity[])[0]?.id;
    expect(firstEventId).toBeTruthy();

    // Must not auto-mark registered
    expect(discoverRes.body.state.registeredOpportunityIds).toEqual([]);

    const saveRes = await request(app)
      .post('/api/v1/opportunities/discovery/interact')
      .set('Authorization', `Bearer ${token}`)
      .send({ opportunityId: firstEventId, action: 'save' });
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.state.savedOpportunityIds).toContain(firstEventId);

    const interestedRes = await request(app)
      .post('/api/v1/opportunities/discovery/interact')
      .set('Authorization', `Bearer ${token}`)
      .send({ opportunityId: firstEventId, action: 'interested' });
    expect(interestedRes.status).toBe(200);
    expect(interestedRes.body.state.interestedOpportunityIds).toContain(firstEventId);

    const registeredRes = await request(app)
      .post('/api/v1/opportunities/discovery/interact')
      .set('Authorization', `Bearer ${token}`)
      .send({ opportunityId: firstEventId, action: 'registered' });
    expect(registeredRes.status).toBe(200);
    expect(registeredRes.body.state.registeredOpportunityIds).toContain(firstEventId);

    const stateRes = await request(app)
      .get('/api/v1/opportunities/discovery/state')
      .set('Authorization', `Bearer ${token}`);
    expect(stateRes.status).toBe(200);
    expect(stateRes.body.state.preferredSpecialization).toBe('spec-cs-aiml');
    expect(stateRes.body.state.savedOpportunityIds).toContain(firstEventId);
    expect(stateRes.body.state.interestedOpportunityIds).toContain(firstEventId);
    expect(stateRes.body.state.registeredOpportunityIds).toContain(firstEventId);
  });
});
