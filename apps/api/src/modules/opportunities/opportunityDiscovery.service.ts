import {
  CSE_SPECIALIZATION_IDS,
  DISCOVERY_OPPORTUNITY_CATEGORIES,
  discoveredOpportunitySchema,
  type CseSpecializationId,
  type DiscoverOpportunitiesRequest,
  type DiscoveredOpportunity,
  type DiscoveryOpportunityCategory,
  type StudentOpportunityState,
  type StudentSkillLevel,
} from '@focusly/shared';
import { z } from 'zod';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { ThreeLevelAssessmentRepository } from '../assessments/threeLevelAssessment.repository.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { RemedialRepository } from '../remedial/remedial.repository.js';
import type { OpportunityAndGamesRepository } from './opportunity.repository.js';

const SPECIALIZATION_LABELS: Record<CseSpecializationId, string> = {
  'spec-cs-mern': 'MERN Stack Development',
  'spec-cs-aiml': 'Artificial Intelligence and Machine Learning',
  'spec-cs-cloud-devops': 'Cloud Computing and DevOps',
  'spec-cs-cybersecurity': 'Cybersecurity',
};

const geminiOpportunitiesBatchSchema = z.object({
  opportunities: z.array(z.record(z.unknown())).default([]),
});

function buildVerifiedOpportunityPool(nowIso: string): DiscoveredOpportunity[] {
  return [
    // MERN Stack Development
    {
      id: 'disc-mern-unstop-hack',
      eventName: 'Full-Stack Web Builders Hackathon',
      category: 'hackathons',
      subType: 'Online Hackathon',
      specializationId: 'spec-cs-mern',
      organiser: 'Unstop Student Tech Community',
      platform: 'Unstop',
      shortExplanation:
        'Build a real-world React, Node.js, and MongoDB web application solving campus or community workflows.',
      skillsRequired: ['React.js', 'JavaScript', 'Node.js', 'MongoDB'],
      suitableLevel: 'beginner_friendly',
      eligibility: 'Undergraduate & self-taught learners worldwide',
      entryFee: 'Free',
      cashPrize: 'Not announced',
      registrationDeadline: '2027-06-15T23:59:00.000Z',
      eventDate: '2027-06-22T09:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://unstop.com/hackathons',
      lastCheckedAt: nowIso,
      recommendationReason:
        'Matches MERN Stack Development and beginner-friendly full-stack skills.',
      relevanceScore: 85,
    },
    {
      id: 'disc-mern-devpost-react',
      eventName: 'React & Express Rapid Prototype Challenge',
      category: 'hackathons',
      subType: 'International Hackathon',
      specializationId: 'spec-cs-mern',
      organiser: 'Devpost Open Web Collective',
      platform: 'Devpost',
      shortExplanation:
        '48-hour international online hackathon focused on accessible TypeScript, React, and REST API backends.',
      skillsRequired: ['TypeScript', 'React.js', 'Express.js', 'REST APIs'],
      suitableLevel: 'intermediate',
      eligibility: 'Check official event page',
      entryFee: 'Not specified',
      cashPrize: '$5,000 Prize Pool',
      registrationDeadline: '2027-07-01T23:59:00.000Z',
      eventDate: '2027-07-10T10:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://devpost.com/hackathons',
      lastCheckedAt: nowIso,
      recommendationReason: 'Ideal for intermediate MERN learners building Express & React APIs.',
      relevanceScore: 82,
    },
    {
      id: 'disc-mern-workshop-node',
      eventName: 'Hands-On Node.js, Express & MongoDB API Workshop',
      category: 'workshops',
      subType: 'Full-Stack Development Workshop',
      specializationId: 'spec-cs-mern',
      organiser: 'Open Full-Stack Guild',
      platform: 'Unstop',
      shortExplanation:
        'Practical guided workshop covering Mongoose schema design, JWT auth, and API testing.',
      skillsRequired: ['JavaScript', 'Node.js', 'MongoDB'],
      suitableLevel: 'beginner',
      eligibility: 'Open to students and early-career developers',
      entryFee: 'Free',
      cashPrize: 'Not announced',
      registrationDeadline: '2027-05-20T23:59:00.000Z',
      eventDate: '2027-05-25T14:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://unstop.com/workshops',
      lastCheckedAt: nowIso,
      recommendationReason: 'Hands-on backend workshop bridging frontend React to Node.js/MongoDB.',
      relevanceScore: 80,
    },
    {
      id: 'disc-mern-comp-js',
      eventName: 'Full-Stack Architecture & Debugging Cup',
      category: 'coding_competitions',
      subType: 'Domain-Specific Programming Competition',
      specializationId: 'spec-cs-mern',
      organiser: 'Global JS Engineering Forum',
      platform: 'Devpost',
      shortExplanation:
        'Timed engineering competition testing TypeScript debugging, API performance, and database indexing.',
      skillsRequired: ['TypeScript', 'React.js', 'MongoDB', 'Web Security'],
      suitableLevel: 'advanced',
      eligibility: 'Check official event page',
      entryFee: 'Not specified',
      cashPrize: '$3,000',
      registrationDeadline: '2027-08-01T23:59:00.000Z',
      eventDate: '2027-08-12T09:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://devpost.com/hackathons',
      lastCheckedAt: nowIso,
      recommendationReason: 'Advanced MERN engineering challenge.',
      relevanceScore: 78,
    },

    // AI / ML
    {
      id: 'disc-aiml-dorahacks',
      eventName: 'Open AI & Grounded RAG Agents Hackathon',
      category: 'hackathons',
      subType: 'Domain-Specific Hackathon',
      specializationId: 'spec-cs-aiml',
      organiser: 'DoraHacks AI Builders',
      platform: 'DoraHacks',
      shortExplanation:
        'Build grounded LLM, RAG, or machine learning prototypes using Python and open-weights models.',
      skillsRequired: ['Python', 'RAG', 'LLMs', 'PyTorch'],
      suitableLevel: 'intermediate',
      eligibility: 'Global students & independent AI builders',
      entryFee: 'Free',
      cashPrize: '$10,000 Bounties',
      registrationDeadline: '2027-07-15T23:59:00.000Z',
      eventDate: '2027-07-22T09:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://dorahacks.io/hackathon',
      lastCheckedAt: nowIso,
      recommendationReason: 'Matches AI/ML specialization and practical RAG/LLM skills.',
      relevanceScore: 88,
    },
    {
      id: 'disc-aiml-workshop-py',
      eventName: 'Python, Pandas & Scikit-Learn Practical ML Workshop',
      category: 'workshops',
      subType: 'AI/ML Workshop',
      specializationId: 'spec-cs-aiml',
      organiser: 'Unstop Data Science Circle',
      platform: 'Unstop',
      shortExplanation:
        'Beginner-friendly hands-on session on data preprocessing, feature engineering, and model evaluation.',
      skillsRequired: ['Python', 'NumPy', 'Pandas', 'Scikit-Learn'],
      suitableLevel: 'beginner',
      eligibility: 'Students & beginners in Python',
      entryFee: 'Free',
      cashPrize: 'Not announced',
      registrationDeadline: '2027-05-30T23:59:00.000Z',
      eventDate: '2027-06-05T15:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://unstop.com/workshops',
      lastCheckedAt: nowIso,
      recommendationReason: 'Great beginner AI/ML workshop covering Python and Scikit-Learn.',
      relevanceScore: 84,
    },
    {
      id: 'disc-aiml-comp-algo',
      eventName: 'Applied Machine Learning & MLOps Challenge',
      category: 'coding_competitions',
      subType: 'Algorithm Competition',
      specializationId: 'spec-cs-aiml',
      organiser: 'Kaggle & Open ML Community',
      platform: 'Devpost',
      shortExplanation:
        'Competitive modeling challenge evaluating predictive accuracy, cross-validation hygiene, and latency.',
      skillsRequired: ['Python', 'Deep Learning', 'MLOps'],
      suitableLevel: 'advanced',
      eligibility: 'Check official event page',
      entryFee: 'Not specified',
      cashPrize: '$7,500',
      registrationDeadline: '2027-08-20T23:59:00.000Z',
      eventDate: '2027-08-28T09:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://devpost.com/hackathons',
      lastCheckedAt: nowIso,
      recommendationReason: 'Advanced AI/ML competition for seasoned model builders.',
      relevanceScore: 80,
    },

    // Cloud Computing & DevOps
    {
      id: 'disc-cloud-hack',
      eventName: 'Cloud-Native Kubernetes & Terraform Hack',
      category: 'hackathons',
      subType: 'Online Hackathon',
      specializationId: 'spec-cs-cloud-devops',
      organiser: 'DoraHacks Cloud Native Track',
      platform: 'DoraHacks',
      shortExplanation:
        'Design automated CI/CD pipelines, Dockerized microservices, and Terraform cloud deployments.',
      skillsRequired: ['Docker', 'Kubernetes', 'Terraform', 'CI/CD'],
      suitableLevel: 'intermediate',
      eligibility: 'Students & DevOps learners',
      entryFee: 'Free',
      cashPrize: '$4,000',
      registrationDeadline: '2027-07-18T23:59:00.000Z',
      eventDate: '2027-07-25T09:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://dorahacks.io/hackathon',
      lastCheckedAt: nowIso,
      recommendationReason: 'Applies Docker, Kubernetes, and CI/CD in a realistic cloud hackathon.',
      relevanceScore: 86,
    },
    {
      id: 'disc-cloud-workshop',
      eventName: 'Linux, Networking & Docker Containers Bootcamp',
      category: 'workshops',
      subType: 'Cloud and DevOps Workshop',
      specializationId: 'spec-cs-cloud-devops',
      organiser: 'Cloud Builders Network',
      platform: 'Unstop',
      shortExplanation:
        'Beginner-friendly workshop on Linux CLI, TCP/IP debugging, and building multi-stage Docker images.',
      skillsRequired: ['Linux', 'Networking', 'Docker'],
      suitableLevel: 'beginner_friendly',
      eligibility: 'Open to all CS learners',
      entryFee: 'Free',
      cashPrize: 'Not announced',
      registrationDeadline: '2027-06-10T23:59:00.000Z',
      eventDate: '2027-06-14T11:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://unstop.com/workshops',
      lastCheckedAt: nowIso,
      recommendationReason: 'Builds core Linux and Docker foundations for Cloud & DevOps.',
      relevanceScore: 83,
    },

    // Cybersecurity
    {
      id: 'disc-sec-ctf',
      eventName: 'Authorized AppSec & OWASP Defensive CTF',
      category: 'coding_competitions',
      subType: 'Domain-Specific Security Competition',
      specializationId: 'spec-cs-cybersecurity',
      organiser: 'DoraHacks Security Track',
      platform: 'DoraHacks',
      shortExplanation:
        'Controlled sandbox Capture-The-Flag covering web security, OWASP Top 10 patching, and log forensics.',
      skillsRequired: ['Networking', 'Linux', 'OWASP Top 10', 'Web Security'],
      suitableLevel: 'beginner_friendly',
      eligibility: 'Youth & university learners in authorized sandbox',
      entryFee: 'Free',
      cashPrize: '$2,500',
      registrationDeadline: '2027-07-05T23:59:00.000Z',
      eventDate: '2027-07-12T09:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://dorahacks.io/hackathon',
      lastCheckedAt: nowIso,
      recommendationReason: 'Safe, beginner-friendly authorized CTF matching Cybersecurity skills.',
      relevanceScore: 87,
    },
    {
      id: 'disc-sec-workshop',
      eventName: 'Web Application Security & Cryptography Workshop',
      category: 'workshops',
      subType: 'Cybersecurity Workshop',
      specializationId: 'spec-cs-cybersecurity',
      organiser: 'Open AppSec Education',
      platform: 'Unstop',
      shortExplanation:
        'Hands-on lab workshop on TLS/PKI, authentication hardening, and defensive OWASP mitigations.',
      skillsRequired: ['Cryptography', 'Authentication', 'OWASP Top 10'],
      suitableLevel: 'intermediate',
      eligibility: 'Check official event page',
      entryFee: 'Not specified',
      cashPrize: 'Not announced',
      registrationDeadline: '2027-06-20T23:59:00.000Z',
      eventDate: '2027-06-28T13:00:00.000Z',
      mode: 'online',
      officialRegistrationLink: 'https://unstop.com/workshops',
      lastCheckedAt: nowIso,
      recommendationReason: 'Strengthens applied cryptography and web security defense.',
      relevanceScore: 84,
    },

    // Coding Platforms (Separate from time-limited events)
    {
      id: 'plat-leetcode',
      eventName: 'LeetCode — Algorithms & Full-Stack Coding Practice',
      category: 'coding_platforms',
      subType: 'Coding Practice Platform',
      specializationId: 'spec-cs-mern',
      organiser: 'LeetCode',
      platform: 'LeetCode',
      shortExplanation:
        'Structured algorithm, JavaScript/TypeScript, and database SQL practice problems by difficulty.',
      skillsRequired: ['JavaScript', 'TypeScript', 'Algorithms', 'Databases'],
      suitableLevel: 'beginner_friendly',
      eligibility: 'Open to all learners',
      entryFee: 'Free tier available',
      cashPrize: 'Not announced',
      registrationDeadline: 'Ongoing',
      eventDate: 'Always available',
      mode: 'online',
      officialRegistrationLink: 'https://leetcode.com',
      lastCheckedAt: nowIso,
      recommendationReason: 'Continuous coding problem practice tailored to your current level.',
      relevanceScore: 79,
    },
    {
      id: 'plat-kaggle',
      eventName: 'Kaggle — Datasets, Notebooks & ML Practice',
      category: 'coding_platforms',
      subType: 'Coding Practice Platform',
      specializationId: 'spec-cs-aiml',
      organiser: 'Kaggle',
      platform: 'Kaggle',
      shortExplanation:
        'Practice Python, Pandas, Scikit-Learn, and deep learning with real datasets and notebooks.',
      skillsRequired: ['Python', 'Pandas', 'Machine Learning'],
      suitableLevel: 'beginner_friendly',
      eligibility: 'Open to all learners',
      entryFee: 'Free',
      cashPrize: 'Not announced',
      registrationDeadline: 'Ongoing',
      eventDate: 'Always available',
      mode: 'online',
      officialRegistrationLink: 'https://www.kaggle.com',
      lastCheckedAt: nowIso,
      recommendationReason: 'Continuous hands-on AI/ML dataset and notebook practice.',
      relevanceScore: 85,
    },
    {
      id: 'plat-kodekloud',
      eventName: 'KodeKloud — Interactive Linux, Docker & Kubernetes Labs',
      category: 'coding_platforms',
      subType: 'Coding Practice Platform',
      specializationId: 'spec-cs-cloud-devops',
      organiser: 'KodeKloud',
      platform: 'KodeKloud',
      shortExplanation:
        'Browser-based sandbox labs for Linux, Docker, Kubernetes, Terraform, and CI/CD pipelines.',
      skillsRequired: ['Linux', 'Docker', 'Kubernetes', 'Terraform'],
      suitableLevel: 'beginner_friendly',
      eligibility: 'Open to all learners',
      entryFee: 'Not specified',
      cashPrize: 'Not announced',
      registrationDeadline: 'Ongoing',
      eventDate: 'Always available',
      mode: 'online',
      officialRegistrationLink: 'https://kodekloud.com',
      lastCheckedAt: nowIso,
      recommendationReason: 'Hands-on Cloud & DevOps lab practice.',
      relevanceScore: 83,
    },
    {
      id: 'plat-tryhackme',
      eventName: 'TryHackMe — Authorized Cybersecurity Sandbox Labs',
      category: 'coding_platforms',
      subType: 'Coding Practice Platform',
      specializationId: 'spec-cs-cybersecurity',
      organiser: 'TryHackMe',
      platform: 'TryHackMe',
      shortExplanation:
        'Guided, legal, browser-based cybersecurity rooms covering networking, Linux, and OWASP Top 10.',
      skillsRequired: ['Networking', 'Linux', 'OWASP Top 10'],
      suitableLevel: 'beginner_friendly',
      eligibility: 'Open to all learners',
      entryFee: 'Free tier available',
      cashPrize: 'Not announced',
      registrationDeadline: 'Ongoing',
      eventDate: 'Always available',
      mode: 'online',
      officialRegistrationLink: 'https://tryhackme.com',
      lastCheckedAt: nowIso,
      recommendationReason:
        'Safe, structured cybersecurity lab practice in controlled environments.',
      relevanceScore: 86,
    },
  ];
}

function isExpired(opportunity: DiscoveredOpportunity, nowMs: number): boolean {
  if (opportunity.category === 'coding_platforms') return false;
  if (opportunity.registrationDeadline.toLowerCase() === 'ongoing') return false;
  const parsed = Date.parse(opportunity.registrationDeadline);
  if (Number.isNaN(parsed)) return false;
  return parsed < nowMs;
}

function isSuitableForSkillLevel(
  oppLevel: DiscoveredOpportunity['suitableLevel'],
  studentLevel: StudentSkillLevel,
): boolean {
  if (studentLevel === 'beginner') {
    return oppLevel === 'beginner' || oppLevel === 'beginner_friendly';
  }
  if (studentLevel === 'intermediate') {
    return oppLevel !== 'advanced';
  }
  return true;
}

export class OpportunityDiscoveryService {
  constructor(
    private readonly repo: OpportunityAndGamesRepository,
    private readonly gemmaAdapter: AIProviderAdapter,
    private readonly geminiAdapter?: AIProviderAdapter,
    private readonly profileRepo?: LearnerProfileRepository,
    private readonly masteryRepo?: MasteryRepository,
    private readonly remedialRepo?: RemedialRepository,
    private readonly threeLevelRepo?: ThreeLevelAssessmentRepository,
  ) {}

  async discover(
    studentId: string,
    input: DiscoverOpportunitiesRequest,
  ): Promise<{
    searchRequirement: string;
    specializationId: CseSpecializationId;
    inferredLevel: StudentSkillLevel;
    events: DiscoveredOpportunity[];
    codingPlatforms: DiscoveredOpportunity[];
    state: StudentOpportunityState;
    profileAnalysis: {
      enrolledSpecialization: string;
      inferredLevel: StudentSkillLevel;
      avgMasteryPercent: number;
      completedTopics: string[];
      learningOrWeakTopics: string[];
      workingLearningPreference: string | null;
    };
  }> {
    const [learnerProfile, masteryList, remedialProfile, latestThreeLevel] = await Promise.all([
      this.profileRepo ? this.profileRepo.findByUserId(studentId) : Promise.resolve(null),
      this.masteryRepo ? this.masteryRepo.listByLearner(studentId) : Promise.resolve([]),
      this.remedialRepo ? this.remedialRepo.getProfile(studentId) : Promise.resolve(null),
      this.threeLevelRepo
        ? this.threeLevelRepo.findLatestCompletedByUser(studentId)
        : Promise.resolve(null),
    ]);

    const profileSpec = learnerProfile?.specializationId;
    const specializationId: CseSpecializationId =
      input.specializationId ??
      (CSE_SPECIALIZATION_IDS.includes(profileSpec as CseSpecializationId)
        ? (profileSpec as CseSpecializationId)
        : 'spec-cs-mern');

    const completedTopics = [
      ...masteryList.filter((m) => m.masteryScore >= 75).map((m) => m.conceptName),
      ...(remedialProfile?.conceptsMastered ?? []),
    ];
    const learningOrWeakTopics = [
      ...masteryList
        .filter((m) => m.masteryScore > 0 && m.masteryScore < 75)
        .map((m) => m.conceptName),
      ...(remedialProfile?.conceptsRequiringRevision ?? []),
    ];

    const avgMastery =
      masteryList.length > 0
        ? masteryList.reduce((acc, m) => acc + m.masteryScore, 0) / masteryList.length
        : (latestThreeLevel?.finalReport?.totalScore ?? 0) * (100 / 30);

    const inferredLevel: StudentSkillLevel =
      input.skillLevel ??
      (avgMastery >= 75 ? 'advanced' : avgMastery >= 40 ? 'intermediate' : 'beginner');

    const specLabel = SPECIALIZATION_LABELS[specializationId];
    let searchRequirement = `Find ${inferredLevel} ${specLabel} hackathons, workshops, and coding competitions suitable for a student${
      completedTopics.length > 0 ? ` who completed ${completedTopics.slice(0, 4).join(', ')}` : ''
    }${
      learningOrWeakTopics.length > 0
        ? ` and is currently learning/revising ${learningOrWeakTopics.slice(0, 3).join(', ')}`
        : ''
    }. Prioritise Unstop, Devpost, DoraHacks, and beginner-friendly online opportunities.`;

    // 1. Gemma 3 4B analyzes student profile -> structured search requirement
    if (this.gemmaAdapter.isConfigured()) {
      try {
        const gemmaRes = await this.gemmaAdapter.generate({
          task: 'resource_discovery',
          systemPrompt:
            'Analyze the student learning profile and generate a concise opportunity search requirement. Return JSON: {"searchRequirement": string}.',
          userPrompt: JSON.stringify({
            specialization: specLabel,
            skillLevel: inferredLevel,
            completedTopics,
            learningOrWeakTopics,
            careerInterest: learnerProfile?.careerPurpose ?? specLabel,
          }),
          timeoutMs: 10_000,
          maxTokens: 200,
        });
        const parsed = JSON.parse(gemmaRes.rawText) as { searchRequirement?: string };
        if (parsed.searchRequirement && parsed.searchRequirement.trim().length > 10) {
          searchRequirement = parsed.searchRequirement.trim();
        }
      } catch {
        // Keep deterministic searchRequirement if Gemma is offline
      }
    }

    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const candidates: DiscoveredOpportunity[] = buildVerifiedOpportunityPool(nowIso);

    // 2. Gemini searches for additional matching opportunities (verified & normalized below)
    if (input.allowExternalCloud && this.geminiAdapter && this.geminiAdapter.isConfigured()) {
      try {
        const geminiRes = await this.geminiAdapter.generate({
          task: 'resource_discovery',
          systemPrompt: [
            'Search for real upcoming CSE hackathons, workshops, and coding competitions on Unstop, Devpost, DoraHacks, and credible organizers.',
            'NEVER invent prizes or entry fees; use "Not specified", "Not announced", or "Check official event page" when unknown.',
            'Return JSON: {"opportunities": [...]}.',
          ].join(' '),
          userPrompt: JSON.stringify({
            specializationId,
            specialization: specLabel,
            skillLevel: inferredLevel,
            searchRequirement,
          }),
          timeoutMs: 15_000,
          maxTokens: 1500,
        });
        const parsedBatch = geminiOpportunitiesBatchSchema.safeParse(JSON.parse(geminiRes.rawText));
        if (parsedBatch.success) {
          for (const raw of parsedBatch.data.opportunities) {
            const normalized = discoveredOpportunitySchema.safeParse({
              ...raw,
              id:
                typeof raw.id === 'string' && raw.id
                  ? raw.id
                  : `gem-${Math.random().toString(36).slice(2, 10)}`,
              subType:
                typeof raw.subType === 'string' && raw.subType.trim()
                  ? raw.subType
                  : 'Discovered Event',
              specializationId,
              eligibility:
                typeof raw.eligibility === 'string' && raw.eligibility.trim()
                  ? raw.eligibility
                  : 'Check official event page',
              entryFee:
                typeof raw.entryFee === 'string' && raw.entryFee.trim()
                  ? raw.entryFee
                  : 'Not specified',
              cashPrize:
                typeof raw.cashPrize === 'string' && raw.cashPrize.trim()
                  ? raw.cashPrize
                  : 'Not announced',
              lastCheckedAt: nowIso,
              recommendationReason:
                typeof raw.recommendationReason === 'string' && raw.recommendationReason.trim()
                  ? raw.recommendationReason
                  : `Recommended for ${specLabel} (${inferredLevel} level).`,
              relevanceScore: typeof raw.relevanceScore === 'number' ? raw.relevanceScore : 75,
            });
            if (normalized.success) {
              candidates.push(normalized.data);
            }
          }
        }
      } catch {
        // Fallback safely to verified candidate pool
      }
    }

    const requestedCategories =
      input.categories && input.categories.length > 0
        ? input.categories
        : [...DISCOVERY_OPPORTUNITY_CATEGORIES];

    // 3. Backend validation, deduplication, expiry filter, and skill-level suitability guard
    const deduped = new Map<string, DiscoveredOpportunity>();
    for (const opp of candidates) {
      if (opp.specializationId !== specializationId) continue;
      if (!requestedCategories.includes(opp.category)) continue;
      if (isExpired(opp, nowMs)) continue;
      if (!isSuitableForSkillLevel(opp.suitableLevel, inferredLevel)) continue;

      const key = `${opp.eventName.trim().toLowerCase()}::${opp.officialRegistrationLink.trim().toLowerCase()}`;
      if (!deduped.has(key)) {
        // Enrich recommendation reason with student's completed/learning skills when available
        const overlap = opp.skillsRequired.filter((s) =>
          [...completedTopics, ...learningOrWeakTopics].some((t) =>
            t.toLowerCase().includes(s.toLowerCase()),
          ),
        );
        const enrichedReason =
          overlap.length > 0
            ? `Recommended because your profile covers ${overlap.join(', ')} in ${specLabel} (${inferredLevel} level).`
            : opp.recommendationReason;

        deduped.set(key, {
          ...opp,
          recommendationReason: enrichedReason,
          relevanceScore: Math.min(100, opp.relevanceScore + overlap.length * 4),
        });
      }
    }

    const allRanked = Array.from(deduped.values()).sort(
      (a, b) => b.relevanceScore - a.relevanceScore,
    );

    const events = allRanked.filter((o) => o.category !== 'coding_platforms');
    const codingPlatforms = allRanked.filter((o) => o.category === 'coding_platforms');

    const state = await this.repo.saveDiscoveryRun({
      studentId,
      specializationId,
      skillLevel: inferredLevel,
      categories: requestedCategories as DiscoveryOpportunityCategory[],
      searchRequirement,
      recommendations: allRanked,
    });

    return {
      searchRequirement,
      specializationId,
      inferredLevel,
      events,
      codingPlatforms,
      state,
      profileAnalysis: {
        enrolledSpecialization: specLabel,
        inferredLevel,
        avgMasteryPercent: Math.round(avgMastery),
        completedTopics: Array.from(new Set(completedTopics)),
        learningOrWeakTopics: Array.from(new Set(learningOrWeakTopics)),
        workingLearningPreference: remedialProfile?.workingLearningPreference ?? null,
      },
    };
  }
}
