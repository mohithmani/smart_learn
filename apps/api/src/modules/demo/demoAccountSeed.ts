import type {
  DailyCodingPlatform,
  EventCompetitionPlatform,
  HackathonPlatform,
  InternshipPlatform,
  RoadmapItem,
} from '@focusly/shared';
import { findCsSyllabusById } from '../catalogue/csSpecializations.data.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import { MasteryService } from '../mastery/mastery.service.js';
import type { RemedialRepository } from '../remedial/remedial.repository.js';
import type { RoadmapRepository } from '../roadmaps/roadmap.repository.js';
import type { RoutineAndAchievementsRepository } from '../roadmaps/routineAndAchievements.repository.js';

export const DEMO_TARGET_EMAILS = [
  'mohith.m2025cse@sece.ac.in',
  'mohith.m2025cse@sec.ac.in',
] as const;

export const DEMO_TARGET_EMAIL = DEMO_TARGET_EMAILS[0];

export interface DemoSeedDeps {
  profileRepo: LearnerProfileRepository;
  masteryRepo: MasteryRepository;
  roadmapRepo: RoadmapRepository;
  remedialRepo: RemedialRepository;
  routineAndAchievementsRepo: RoutineAndAchievementsRepository;
}

export function isDemoTargetEmail(email?: string | null): boolean {
  const normalized = email?.trim().toLowerCase();
  return Boolean(normalized && (DEMO_TARGET_EMAILS as readonly string[]).includes(normalized));
}

const COMPLETED_TOPIC_DATES: string[] = [
  '2026-03-14T10:00:00.000Z',
  '2026-05-19T14:30:00.000Z',
  '2026-07-22T11:15:00.000Z',
  '2026-09-10T16:00:00.000Z',
  '2026-11-18T09:45:00.000Z',
];

const TOPIC_MASTERY_SCORES: Array<{ index: number; score: number }> = [
  { index: 0, score: 92 },
  { index: 1, score: 88 },
  { index: 2, score: 85 },
  { index: 3, score: 82 },
  { index: 4, score: 80 },
  { index: 5, score: 52 },
];

/**
 * Idempotently populates >=40% MERN Stack demo progression, adaptive understanding
 * profile, linked coding/event/hackathon/internship platforms, and 2026 heatmap
 * activity exclusively for DEMO_TARGET_EMAIL.
 */
export async function ensureDemoAccountSeeded(
  userId: string,
  email: string,
  deps: DemoSeedDeps,
): Promise<boolean> {
  if (!isDemoTargetEmail(email)) {
    return false;
  }

  const syllabus = findCsSyllabusById('spec-cs-mern');
  if (!syllabus) {
    return false;
  }

  const allTopics = syllabus.levels.flatMap((lvl) => lvl.topics);

  // 1. Learner Profile (enrolled in MERN Stack Development, 6 hrs/day => 42 hrs/week)
  const existingProfile = await deps.profileRepo.findByUserId(userId);
  if (!existingProfile || existingProfile.specializationId !== 'spec-cs-mern') {
    await deps.profileRepo.upsertByUserId(userId, {
      locale: existingProfile?.locale ?? 'en',
      timezone: existingProfile?.timezone ?? 'Asia/Kolkata',
      preferredLanguage: existingProfile?.preferredLanguage ?? 'en',
      educationLevel: existingProfile?.educationLevel ?? 'undergraduate',
      standaloneMode: false,
      streamId: syllabus.streamId,
      specializationId: syllabus.specializationId,
      careerPathId: existingProfile?.careerPathId ?? null,
      careerPurpose: existingProfile?.careerPurpose || 'Full-Stack MERN Engineer',
      weeklyHoursTarget: 42,
      accessibility: existingProfile?.accessibility ?? {
        captionsEnabled: true,
        lowBandwidthMode: false,
        highContrast: false,
        screenReaderOptimized: false,
      },
      onboardingCompleted: true,
    });
  }

  // 2. Mastery records (5 completed >= 80%, 1 in_progress at 52%)
  const existingMastery = await deps.masteryRepo.listByLearner(userId);
  if (existingMastery.length === 0) {
    const masteryService = new MasteryService(deps.masteryRepo);
    for (const entry of TOPIC_MASTERY_SCORES) {
      const topic = allTopics[entry.index];
      if (!topic) continue;
      const recordedAt = COMPLETED_TOPIC_DATES[entry.index] ?? '2026-12-05T10:00:00.000Z';
      await masteryService.recordScoredEvidence(userId, topic.conceptId, topic.title, {
        sourceType: 'diagnostic_assessment',
        sourceId: `demo-seed-${topic.id}`,
        summary: `Completed topic assessment for ${topic.title}`,
        score: entry.score,
        maxScore: 100,
        recordedAt,
      });
    }
  }

  // 3. Course Daily Plan Roadmap (6 hrs/day, 5 of 12 topics completed => ~42%, 1 in_progress)
  const existingRoadmaps = await deps.roadmapRepo.listByUser(userId);
  if (existingRoadmaps.length === 0) {
    const now = new Date();
    let prevId: string | null = null;
    let cumulativeHours = 0;

    const items: RoadmapItem[] = allTopics.map((topic, idx) => {
      const itemId = `item-${topic.conceptId}`;
      const estimatedHours = Math.min(6, Math.max(2, topic.estimatedHours));
      cumulativeHours += estimatedHours;
      const dueDate = new Date(
        now.getTime() + Math.max(1, Math.ceil(cumulativeHours / 6)) * 24 * 60 * 60 * 1000,
      ).toISOString();

      const status: RoadmapItem['status'] =
        idx < 5 ? 'completed' : idx === 5 ? 'in_progress' : 'pending';

      const item: RoadmapItem = {
        id: itemId,
        title: `Master: ${topic.title}`,
        kind: 'concept',
        conceptId: topic.conceptId,
        prerequisiteIds: prevId ? [prevId] : [],
        estimatedHours,
        dueDate: idx < 5 ? (COMPLETED_TOPIC_DATES[idx] ?? dueDate) : dueDate,
        status,
        completedAt: idx < 5 ? COMPLETED_TOPIC_DATES[idx] : undefined,
        rationale:
          status === 'completed'
            ? `Completed with strong assessment mastery (${TOPIC_MASTERY_SCORES[idx]?.score ?? 85}%).`
            : status === 'in_progress'
              ? 'Currently active in your 6 hrs/day MERN Stack routine.'
              : `Scheduled next in your 6 hrs/day routine (${estimatedHours}h).`,
      };
      prevId = itemId;
      return item;
    });

    const timestamp = now.toISOString();
    await deps.roadmapRepo.save({
      userId,
      courseId: syllabus.specializationId,
      courseIds: [syllabus.specializationId],
      goal: 'Daily routine for MERN Stack Development (6 hrs/day)',
      dailyHours: 6,
      weeklyHours: 42,
      version: 1,
      items,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  // 4. My Course Understanding & Activity (StudentAdaptiveProfile)
  const existingAdaptive = await deps.remedialRepo.getProfile(userId);
  if (!existingAdaptive) {
    await deps.remedialRepo.upsertProfile({
      studentId: userId,
      conceptsMastered: allTopics.slice(0, 5).map((t) => t.title),
      conceptsRequiringRevision: [
        allTopics[5]?.title ?? 'Node.js & Express.js Backend Services',
        allTopics[6]?.title ?? 'MongoDB & Database Design',
      ],
      previousScores: [64, 72, 79, 85],
      currentScorePercentage: 85,
      performanceImprovementDelta: 21,
      repeatedMistakes: [
        {
          concept: 'Node.js & Express.js Backend Services',
          count: 2,
          lastMistake: 'Express error-handling middleware signature order (err, req, res, next)',
        },
        {
          concept: 'React.js Architecture & State Management',
          count: 1,
          lastMistake: 'React useEffect cleanup for debounced API requests',
        },
      ],
      attemptsByConcept: {
        'HTML, CSS & Responsive Web Design': 2,
        'JavaScript Fundamentals & Modern ES6+': 2,
        'Git Workflows & Developer Tooling': 1,
        'Modern JavaScript & TypeScript': 2,
        'React.js Architecture & State Management': 3,
        'Node.js & Express.js Backend Services': 2,
      },
      timeByConceptSeconds: {
        'HTML, CSS & Responsive Web Design': 4200,
        'JavaScript Fundamentals & Modern ES6+': 5400,
        'Git Workflows & Developer Tooling': 2700,
        'Modern JavaScript & TypeScript': 4800,
        'React.js Architecture & State Management': 6300,
        'Node.js & Express.js Backend Services': 3900,
      },
      workingLearningPreference:
        'step-by-step with real-world analogies and interactive code drills',
      preferenceNote:
        'Learns fastest when concepts are paired with practical full-stack API examples and quick checkpoints.',
      updatedAt: new Date().toISOString(),
    });
  }

  // 5. Daily Coding Routine (CodeChef, LeetCode, HackerRank linked + 2026 solves for heatmap)
  const routine = await deps.routineAndAchievementsRepo.getDailyCodingRoutine(userId);
  const codingPlatforms: Array<{ platform: DailyCodingPlatform; handle: string }> = [
    { platform: 'CodeChef', handle: 'mohith_cc' },
    { platform: 'LeetCode', handle: 'mohith_lc' },
    { platform: 'HackerRank', handle: 'mohith_hr' },
  ];

  for (const cp of codingPlatforms) {
    const conn = routine.platformConnections.find((c) => c.platform === cp.platform);
    if (!conn?.included) {
      await deps.routineAndAchievementsRepo.connectCodingPlatform(userId, {
        platform: cp.platform,
        usernameOrHandle: cp.handle,
        credentialToken: `demo-sync-${cp.platform.toLowerCase()}`,
      });
      await deps.routineAndAchievementsRepo.syncCodingPlatform(userId, cp.platform);
    }
  }

  if (routine.todayLog.length === 0 && deps.routineAndAchievementsRepo.seedTodayLog) {
    await deps.routineAndAchievementsRepo.seedTodayLog(userId, [
      {
        id: 'demo-solve-01',
        platform: 'LeetCode',
        problemTitle: 'Two Sum',
        difficulty: 'easy',
        solvedAt: '2026-02-14T15:00:00.000Z',
      },
      {
        id: 'demo-solve-02',
        platform: 'HackerRank',
        problemTitle: 'JavaScript Loops & Arrays',
        difficulty: 'easy',
        solvedAt: '2026-03-08T17:30:00.000Z',
      },
      {
        id: 'demo-solve-03',
        platform: 'CodeChef',
        problemTitle: 'Chef and Operators',
        difficulty: 'easy',
        solvedAt: '2026-04-12T11:00:00.000Z',
      },
      {
        id: 'demo-solve-04',
        platform: 'LeetCode',
        problemTitle: 'Valid Parentheses',
        difficulty: 'easy',
        solvedAt: '2026-05-20T18:15:00.000Z',
      },
      {
        id: 'demo-solve-05',
        platform: 'LeetCode',
        problemTitle: 'Merge Intervals',
        difficulty: 'medium',
        solvedAt: '2026-06-15T16:40:00.000Z',
      },
      {
        id: 'demo-solve-06',
        platform: 'CodeChef',
        problemTitle: 'Subarray Sum Equals K',
        difficulty: 'medium',
        solvedAt: '2026-07-19T19:00:00.000Z',
      },
      {
        id: 'demo-solve-07',
        platform: 'HackerRank',
        problemTitle: 'REST API Pagination Challenge',
        difficulty: 'medium',
        solvedAt: '2026-08-22T14:20:00.000Z',
      },
      {
        id: 'demo-solve-08',
        platform: 'LeetCode',
        problemTitle: 'Longest Substring Without Repeating Characters',
        difficulty: 'medium',
        solvedAt: '2026-09-14T20:10:00.000Z',
      },
      {
        id: 'demo-solve-09',
        platform: 'CodeChef',
        problemTitle: 'Balanced Brackets',
        difficulty: 'medium',
        solvedAt: '2026-10-05T18:00:00.000Z',
      },
      {
        id: 'demo-solve-10',
        platform: 'LeetCode',
        problemTitle: 'Group Anagrams',
        difficulty: 'medium',
        solvedAt: '2026-11-03T16:25:00.000Z',
      },
      {
        id: 'demo-solve-11',
        platform: 'HackerRank',
        problemTitle: 'Async Promise Queue',
        difficulty: 'medium',
        solvedAt: '2026-11-24T17:50:00.000Z',
      },
      {
        id: 'demo-solve-12',
        platform: 'LeetCode',
        problemTitle: 'LRU Cache',
        difficulty: 'hard',
        solvedAt: '2026-12-08T19:30:00.000Z',
      },
    ]);
  }

  // 6. Achievements & Platforms (Unstop, Devpost, DoraHacks, Internshala)
  const achievements = await deps.routineAndAchievementsRepo.getAchievements(userId);

  const hackathonPlatforms: Array<{ platform: HackathonPlatform; handle: string }> = [
    { platform: 'Unstop', handle: 'mohith_unstop' },
    { platform: 'Devpost', handle: 'mohith_devpost' },
    { platform: 'DoraHacks', handle: 'mohith_dorahacks' },
  ];
  for (const hp of hackathonPlatforms) {
    const conn = achievements.platformConnections.find((c) => c.platform === hp.platform);
    if (!conn?.included) {
      await deps.routineAndAchievementsRepo.connectPlatform(userId, {
        platform: hp.platform,
        usernameOrHandle: hp.handle,
        credentialToken: `demo-hack-${hp.platform.toLowerCase()}`,
      });
      await deps.routineAndAchievementsRepo.syncPlatform(userId, hp.platform);
    }
  }

  const eventPlatforms: Array<{ platform: EventCompetitionPlatform; handle: string }> = [
    { platform: 'Unstop', handle: 'mohith_unstop' },
    { platform: 'Internshala', handle: 'mohith_internshala' },
  ];
  for (const ep of eventPlatforms) {
    const conn = achievements.eventPlatformConnections.find((c) => c.platform === ep.platform);
    if (!conn?.included) {
      await deps.routineAndAchievementsRepo.connectEventPlatform(userId, {
        platform: ep.platform,
        usernameOrHandle: ep.handle,
        credentialToken: `demo-evt-${ep.platform.toLowerCase()}`,
      });
      await deps.routineAndAchievementsRepo.syncEventPlatform(userId, ep.platform);
    }
  }

  const internPlatforms: Array<{ platform: InternshipPlatform; handle: string }> = [
    { platform: 'Unstop', handle: 'mohith_unstop' },
    { platform: 'Internshala', handle: 'mohith_internshala' },
  ];
  for (const ip of internPlatforms) {
    const conn = achievements.internshipPlatformConnections.find((c) => c.platform === ip.platform);
    if (!conn?.included) {
      await deps.routineAndAchievementsRepo.connectInternshipPlatform(userId, {
        platform: ip.platform,
        usernameOrHandle: ip.handle,
        credentialToken: `demo-intern-${ip.platform.toLowerCase()}`,
      });
      await deps.routineAndAchievementsRepo.syncInternshipPlatform(userId, ip.platform);
    }
  }

  if (achievements.hackathons.length === 0) {
    await deps.routineAndAchievementsRepo.addHackathon(userId, {
      title: 'Smart India Hackathon 2026 — EdTech Track',
      platform: 'Unstop',
      date: '2026-10-18',
      status: 'winner',
      projectTitle: 'Focusly Adaptive Peer Companion',
    });
    await deps.routineAndAchievementsRepo.addHackathon(userId, {
      title: 'Devpost Global Full-Stack Sprint',
      platform: 'Devpost',
      date: '2026-08-29',
      status: 'finalist',
      projectTitle: 'DevPulse API Monitor',
    });
    await deps.routineAndAchievementsRepo.addHackathon(userId, {
      title: 'DoraHacks Open Web Buildathon',
      platform: 'DoraHacks',
      date: '2026-06-14',
      status: 'participated',
      projectTitle: 'TypeSafe TaskFlow',
    });
  }

  if (achievements.eventsAndCompetitions.length === 0) {
    await deps.routineAndAchievementsRepo.addEventOrCompetition(userId, {
      title: 'Unstop National Coding League — Round 2',
      category: 'coding_competition',
      organizer: 'Unstop',
      date: '2026-11-08',
      outcome: 'Top 5% Percentile',
    });
    await deps.routineAndAchievementsRepo.addEventOrCompetition(userId, {
      title: 'Internshala Full-Stack React & TypeScript Bootcamp',
      category: 'event',
      organizer: 'Internshala',
      date: '2026-09-21',
      outcome: 'Completed with Distinction',
    });
  }

  if (achievements.internships.length === 0) {
    await deps.routineAndAchievementsRepo.addInternship(userId, {
      company: 'CloudPulse Labs',
      role: 'MERN Stack Developer Intern',
      domain: 'React, TypeScript & Express.js',
      duration: '2 months',
      startDate: '2026-05-01',
      endDate: '2026-07-01',
      status: 'completed',
    });
    await deps.routineAndAchievementsRepo.addInternship(userId, {
      company: 'FinEdge Systems',
      role: 'Backend Node.js Intern',
      domain: 'Node.js, MongoDB & API Security',
      duration: '3 months',
      startDate: '2026-11-01',
      status: 'ongoing',
    });
  }

  // 7. Resume-Based Learner Profile fields (only if not yet manually filled)
  const hasResumeData = Boolean(
    existingProfile?.resume?.careerObjective ||
    existingProfile?.resume?.education?.institutionName ||
    (existingProfile?.resume?.projects?.length ?? 0) > 0,
  );
  if (!hasResumeData && deps.profileRepo.updateResumeByUserId) {
    await deps.profileRepo.updateResumeByUserId(userId, {
      personal: {
        phoneNumber: '+91 98422 45120',
        location: 'Coimbatore, Tamil Nadu, India',
        linkedinUrl: 'https://linkedin.com/in/mohith-m-cse',
        githubUrl: 'https://github.com/mohith-cse',
        portfolioUrl: 'https://mohith-dev.vercel.app',
      },
      education: {
        institutionName: 'Sri Eshwar College of Engineering',
        degreeOrCourse: 'B.E. Computer Science and Engineering',
        academicYear: '2nd Year',
        graduationYear: '2029',
      },
      careerObjective:
        'Full-Stack MERN & TypeScript developer in training focused on building scalable, accessible web applications with clean REST APIs, MongoDB data modeling, and automated testing.',
      skills: {
        technical: [
          'REST API Design',
          'Database Modeling',
          'Responsive Web Design',
          'System Debugging',
        ],
        programmingLanguages: ['TypeScript', 'JavaScript (ES6+)', 'HTML5', 'CSS3', 'SQL'],
        frameworksAndTechnologies: [
          'React.js',
          'Node.js',
          'Express.js',
          'MongoDB',
          'Tailwind CSS',
          'Vitest',
        ],
        softSkills: [
          'Problem Solving',
          'Team Collaboration',
          'Technical Documentation',
          'Agile Time Management',
        ],
      },
      certifications: [
        {
          id: 'demo-cert-1',
          name: 'Responsive Web Design & Modern CSS',
          issuer: 'freeCodeCamp',
          issueDate: 'Aug 2026',
          credentialUrl: 'https://www.freecodecamp.org/certification',
        },
        {
          id: 'demo-cert-2',
          name: 'TypeScript & Full-Stack API Foundations',
          issuer: 'Focusly Academy',
          issueDate: 'Oct 2026',
          credentialUrl: '',
        },
      ],
      projects: [
        {
          id: 'demo-proj-1',
          name: 'Focusly Adaptive Peer Companion',
          description:
            'Built a full-stack React + TypeScript + Express workspace with JWT authentication, MongoDB persistence, and automated Vitest test coverage.',
          technologies: ['React', 'TypeScript', 'Express.js', 'MongoDB'],
          githubUrl: 'https://github.com/mohith-cse/focusly-peer-companion',
          liveDemoUrl: 'https://focusly-peer.vercel.app',
        },
        {
          id: 'demo-proj-2',
          name: 'DevPulse REST API Monitor',
          description:
            'Developed an endpoint health & latency tracker with Express middleware diagnostics and interactive dashboard charts.',
          technologies: ['Node.js', 'Express.js', 'Tailwind CSS', 'MongoDB'],
          githubUrl: 'https://github.com/mohith-cse/devpulse-monitor',
          liveDemoUrl: '',
        },
      ],
      careerPreferences: {
        targetJobRole: 'Full-Stack MERN Developer',
        preferredCareerDomain: 'Full-Stack Web Engineering & SaaS',
      },
    });
  }

  return true;
}
