import {
  CODING_PRACTICE_DIFFICULTIES,
  codingChallengeSchema,
  type CodingChallenge,
  type CodingConceptTodoInput,
  type CodingPlatformInfo,
  type CodingPracticeDifficulty,
  type CodingPracticeRecommendRequest,
  type CseSpecializationId,
  type LearningTodoTask,
  type StudentCodingPracticeState,
} from '@focusly/shared';
import { z } from 'zod';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { ThreeLevelAssessmentRepository } from '../assessments/threeLevelAssessment.repository.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { RemedialRepository } from '../remedial/remedial.repository.js';
import type { OpportunityAndGamesRepository } from './opportunity.repository.js';

const SPEC_LABELS: Record<CseSpecializationId, string> = {
  'spec-cs-mern': 'MERN Stack Development',
  'spec-cs-aiml': 'Artificial Intelligence & Machine Learning',
  'spec-cs-cloud-devops': 'Cloud Computing & DevOps',
  'spec-cs-cybersecurity': 'Cybersecurity',
};

export const PROFESSIONAL_CODING_PLATFORMS: CodingPlatformInfo[] = [
  {
    id: 'leetcode',
    name: 'LeetCode',
    purpose:
      'Data Structures and Algorithms, problem-solving, interview preparation, and coding contests.',
    focusAreas: ['Data Structures & Algorithms', 'Problem Solving', 'Interview Prep', 'Contests'],
    suitableSkillLevel: 'beginner_to_advanced',
    officialUrl: 'https://leetcode.com',
    isCompetitiveProgramming: true,
  },
  {
    id: 'codeforces',
    name: 'Codeforces',
    purpose:
      'Competitive programming, algorithmic problem-solving, timed contests, and rating-based progression.',
    focusAreas: ['Competitive Programming', 'Algorithms', 'Timed Contests', 'Rating Progression'],
    suitableSkillLevel: 'intermediate',
    officialUrl: 'https://codeforces.com',
    isCompetitiveProgramming: true,
  },
  {
    id: 'codechef',
    name: 'CodeChef',
    purpose: 'Competitive programming, coding contests, and structured algorithm practice.',
    focusAreas: ['Competitive Programming', 'Starters Contests', 'Algorithm Practice'],
    suitableSkillLevel: 'beginner_to_advanced',
    officialUrl: 'https://www.codechef.com',
    isCompetitiveProgramming: true,
  },
  {
    id: 'hackerrank',
    name: 'HackerRank',
    purpose:
      'Programming challenges, language-specific practice, SQL challenges, and domain-specific skill assessments.',
    focusAreas: ['Language Practice', 'SQL', 'Problem Solving', 'Skill Assessments'],
    suitableSkillLevel: 'beginner_to_advanced',
    officialUrl: 'https://www.hackerrank.com',
    isCompetitiveProgramming: true,
  },
  {
    id: 'atcoder',
    name: 'AtCoder',
    purpose:
      'Algorithmic programming, beginner-friendly contests (ABC), and advanced competitive programming.',
    focusAreas: ['AtCoder Beginner Contest', 'Algorithms', 'Competitive Programming'],
    suitableSkillLevel: 'beginner_to_advanced',
    officialUrl: 'https://atcoder.jp',
    isCompetitiveProgramming: true,
  },
  {
    id: 'geeksforgeeks',
    name: 'GeeksforGeeks',
    purpose: 'DSA practice, programming exercises, interview preparation, and technical learning.',
    focusAreas: ['DSA Practice', 'Programming Exercises', 'Interview Preparation'],
    suitableSkillLevel: 'beginner_to_advanced',
    officialUrl: 'https://www.geeksforgeeks.org',
    isCompetitiveProgramming: true,
  },
];

const CURATED_CODING_CHALLENGES: CodingChallenge[] = [
  // ================= MERN STACK =================
  {
    id: 'cp-mern-beg-js',
    title: 'JavaScript 10 Days: Loops, Conditions & Functions',
    platform: 'HackerRank',
    programmingLanguage: 'JavaScript',
    relatedConcept: 'Variables, Conditions, Loops & Functions',
    difficulty: 'beginner',
    specializationId: 'spec-cs-mern',
    skillsRequired: ['JavaScript', 'Variables', 'Loops', 'Functions'],
    shortExplanation:
      'Core JavaScript syntax exercises covering conditionals, loops, arrays, and function declarations.',
    challengeUrl: 'https://www.hackerrank.com/domains/tutorials/10-days-of-javascript',
    recommendationReason:
      'Builds fluent JavaScript control flow and function fundamentals needed for React and Node.js.',
    source: 'curated',
    relevanceScore: 93,
  },
  {
    id: 'cp-mern-beg-arrays',
    title: 'Array Manipulation & Basic Problem Solving',
    platform: 'GeeksforGeeks',
    programmingLanguage: 'JavaScript',
    relatedConcept: 'Basic Arrays & Problem Solving',
    difficulty: 'beginner',
    specializationId: 'spec-cs-mern',
    skillsRequired: ['JavaScript', 'Arrays', 'Loops'],
    shortExplanation:
      'Beginner-friendly array traversal, filtering, and aggregation exercises with step-by-step practice.',
    challengeUrl: 'https://www.geeksforgeeks.org/explore?page=1&category=Arrays&difficulty=Basic',
    recommendationReason:
      'Strengthens array manipulation skills used daily in React state rendering and API responses.',
    source: 'curated',
    relevanceScore: 88,
  },
  {
    id: 'cp-mern-int-arrays-strings',
    title: 'Arrays, Hashing & Two-Pointer Interview Set',
    platform: 'LeetCode',
    programmingLanguage: 'JavaScript / TypeScript',
    relatedConcept: 'Arrays, Strings & Hashing',
    difficulty: 'intermediate',
    specializationId: 'spec-cs-mern',
    skillsRequired: ['JavaScript', 'Arrays', 'Strings', 'Hash Maps'],
    shortExplanation:
      'Solve practical array, string, and hash-map problems common in full-stack technical interviews.',
    challengeUrl: 'https://leetcode.com/problemset/?topicSlugs=array%2Chash-table',
    recommendationReason:
      'Ideal intermediate step bridging JavaScript fundamentals with efficient data lookup.',
    source: 'curated',
    relevanceScore: 91,
  },
  {
    id: 'cp-mern-int-sql-node',
    title: 'REST Data Queries, Sorting & Searching Challenges',
    platform: 'CodeChef',
    programmingLanguage: 'JavaScript / Node.js',
    relatedConcept: 'Searching, Sorting & Recursion',
    difficulty: 'intermediate',
    specializationId: 'spec-cs-mern',
    skillsRequired: ['Node.js', 'Searching', 'Sorting', 'Recursion'],
    shortExplanation:
      'Practice searching, sorting, and recursive logic problems suited for backend API data handling.',
    challengeUrl: 'https://www.codechef.com/practice/searching-sorting',
    recommendationReason:
      'Develops algorithmic efficiency for backend filtering, pagination, and Node.js services.',
    source: 'curated',
    relevanceScore: 85,
  },
  {
    id: 'cp-mern-adv-dp-graphs',
    title: 'Graphs, Trees & Dynamic Programming Track',
    platform: 'LeetCode',
    programmingLanguage: 'TypeScript',
    relatedConcept: 'Trees, Graphs & Dynamic Programming',
    difficulty: 'advanced',
    specializationId: 'spec-cs-mern',
    skillsRequired: ['TypeScript', 'Trees', 'Graphs', 'Dynamic Programming'],
    shortExplanation:
      'Tackle advanced graph traversal, tree balancing, and dynamic programming optimization problems.',
    challengeUrl: 'https://leetcode.com/problemset/?difficulty=HARD',
    recommendationReason:
      'Prepares advanced full-stack engineers for senior algorithmic and system optimization rounds.',
    source: 'curated',
    relevanceScore: 87,
  },

  // ================= AI / ML =================
  {
    id: 'cp-aiml-beg-python',
    title: 'Python Fundamentals: Loops, Functions & Data Types',
    platform: 'HackerRank',
    programmingLanguage: 'Python',
    relatedConcept: 'Python Variables, Loops & Functions',
    difficulty: 'beginner',
    specializationId: 'spec-cs-aiml',
    skillsRequired: ['Python', 'Data Types', 'Loops', 'Functions'],
    shortExplanation:
      'Hands-on Python warm-up challenges covering lists, dictionaries, loops, and functions.',
    challengeUrl: 'https://www.hackerrank.com/domains/python',
    recommendationReason:
      'Establishes clean Python syntax before diving into NumPy, Pandas, and ML pipelines.',
    source: 'curated',
    relevanceScore: 94,
  },
  {
    id: 'cp-aiml-beg-gfg-py',
    title: 'Python Basic Problem Solving & List Comprehensions',
    platform: 'GeeksforGeeks',
    programmingLanguage: 'Python',
    relatedConcept: 'Basic Problem Solving & Python Collections',
    difficulty: 'beginner',
    specializationId: 'spec-cs-aiml',
    skillsRequired: ['Python', 'Lists', 'Dictionaries'],
    shortExplanation:
      'Beginner exercises focused on Pythonic data transformations and basic algorithmic logic.',
    challengeUrl:
      'https://www.geeksforgeeks.org/python-exercises-practice-questions-and-solutions/',
    recommendationReason:
      'Directly reinforces Python data handling used in data preprocessing and feature engineering.',
    source: 'curated',
    relevanceScore: 88,
  },
  {
    id: 'cp-aiml-int-numpy-pandas',
    title: 'Data Preprocessing, Matrix & Hashing Challenges',
    platform: 'HackerRank',
    programmingLanguage: 'Python',
    relatedConcept: 'NumPy, Pandas & Data Preprocessing',
    difficulty: 'intermediate',
    specializationId: 'spec-cs-aiml',
    skillsRequired: ['Python', 'NumPy', 'Arrays', 'Matrices'],
    shortExplanation:
      'Solve matrix manipulation, statistical aggregation, and array transformation challenges in Python.',
    challengeUrl: 'https://www.hackerrank.com/domains/ai',
    recommendationReason:
      'Connects Python array/matrix operations directly with machine learning preprocessing.',
    source: 'curated',
    relevanceScore: 92,
  },
  {
    id: 'cp-aiml-int-atcoder',
    title: 'AtCoder Beginner Contest Algorithmic Warmups',
    platform: 'AtCoder',
    programmingLanguage: 'Python',
    relatedConcept: 'Searching, Sorting & Basic Data Structures',
    difficulty: 'intermediate',
    specializationId: 'spec-cs-aiml',
    skillsRequired: ['Python', 'Searching', 'Sorting', 'Recursion'],
    shortExplanation:
      'Structured A–C problems from AtCoder Beginner Contests to sharpen algorithmic thinking in Python.',
    challengeUrl: 'https://atcoder.jp/contests/archive',
    recommendationReason:
      'Builds speed and precision in translating mathematical ML ideas into clean Python code.',
    source: 'curated',
    relevanceScore: 86,
  },
  {
    id: 'cp-aiml-adv-dp-graphs',
    title: 'Dynamic Programming, Graphs & Search Algorithms',
    platform: 'Codeforces',
    programmingLanguage: 'Python / C++',
    relatedConcept: 'Trees, Graphs & Dynamic Programming',
    difficulty: 'advanced',
    specializationId: 'spec-cs-aiml',
    skillsRequired: ['Graphs', 'Dynamic Programming', 'Optimization'],
    shortExplanation:
      'Competitive programming problems involving state-space search, DP, and graph optimization.',
    challengeUrl: 'https://codeforces.com/problemset?tags=dp,graphs',
    recommendationReason:
      'Challenges advanced AI/ML learners with rigorous optimization and graph-search problems.',
    source: 'curated',
    relevanceScore: 89,
  },

  // ================= CLOUD COMPUTING & DEVOPS =================
  {
    id: 'cp-cloud-beg-linux',
    title: 'Linux Shell, Permissions & Text Processing Challenges',
    platform: 'HackerRank',
    programmingLanguage: 'Bash / Shell',
    relatedConcept: 'Linux Fundamentals & Shell Scripting',
    difficulty: 'beginner',
    specializationId: 'spec-cs-cloud-devops',
    skillsRequired: ['Linux', 'Bash', 'Loops', 'Conditions'],
    shortExplanation:
      'Practice shell scripting, grep/awk pipelines, file permissions, and conditional logic.',
    challengeUrl: 'https://www.hackerrank.com/domains/shell',
    recommendationReason:
      'Builds essential Linux CLI and Bash automation skills required for Docker and CI/CD.',
    source: 'curated',
    relevanceScore: 95,
  },
  {
    id: 'cp-cloud-beg-sql',
    title: 'Database & Cloud Query Basics',
    platform: 'GeeksforGeeks',
    programmingLanguage: 'Python / Bash',
    relatedConcept: 'Basic Scripting & Automation Logic',
    difficulty: 'beginner',
    specializationId: 'spec-cs-cloud-devops',
    skillsRequired: ['Linux', 'Scripting', 'Functions'],
    shortExplanation:
      'Introductory scripting and automation problem-solving exercises for cloud beginners.',
    challengeUrl: 'https://www.geeksforgeeks.org/linux-tutorial/',
    recommendationReason:
      'Reinforces core Linux commands and basic scripting before containerization.',
    source: 'curated',
    relevanceScore: 86,
  },
  {
    id: 'cp-cloud-int-docker-cicd',
    title: 'Docker, Git & CI/CD Pipeline Practical Challenges',
    platform: 'KodeKloud',
    programmingLanguage: 'YAML / Bash',
    relatedConcept: 'Docker, Git & CI/CD Pipelines',
    difficulty: 'intermediate',
    specializationId: 'spec-cs-cloud-devops',
    skillsRequired: ['Docker', 'Git', 'CI/CD', 'Linux'],
    shortExplanation:
      'Hands-on containerization, Dockerfile optimization, and automated pipeline troubleshooting labs.',
    challengeUrl: 'https://kodekloud.com/free-labs',
    recommendationReason:
      'Applies Linux and Git knowledge directly to Docker and CI/CD infrastructure workflows.',
    source: 'curated',
    relevanceScore: 93,
  },
  {
    id: 'cp-cloud-int-algo',
    title: 'System Scheduling & Hash-Based Resource Allocation',
    platform: 'LeetCode',
    programmingLanguage: 'Python / Go',
    relatedConcept: 'Hashing, Queues & Scheduling',
    difficulty: 'intermediate',
    specializationId: 'spec-cs-cloud-devops',
    skillsRequired: ['Hashing', 'Queues', 'Arrays'],
    shortExplanation:
      'Solve rate-limiting, caching (LRU), and task scheduling problems relevant to cloud services.',
    challengeUrl: 'https://leetcode.com/problemset/?topicSlugs=hash-table%2Cdesign',
    recommendationReason:
      'Connects core data structures with real distributed cloud engineering patterns.',
    source: 'curated',
    relevanceScore: 87,
  },
  {
    id: 'cp-cloud-adv-k8s-graphs',
    title: 'Distributed Graphs & Infrastructure Dependency Challenges',
    platform: 'Codeforces',
    programmingLanguage: 'Go / Python',
    relatedConcept: 'Graphs, Topological Sort & Complex Scheduling',
    difficulty: 'advanced',
    specializationId: 'spec-cs-cloud-devops',
    skillsRequired: ['Graphs', 'Topological Sort', 'Dynamic Programming'],
    shortExplanation:
      'Advanced dependency resolution and network routing problems mirroring orchestrator internals.',
    challengeUrl: 'https://codeforces.com/problemset?tags=graphs,trees',
    recommendationReason:
      'Tests advanced algorithmic reasoning behind Kubernetes scheduling and DAG pipelines.',
    source: 'curated',
    relevanceScore: 85,
  },

  // ================= CYBERSECURITY =================
  {
    id: 'cp-sec-beg-bandit',
    title: 'Linux Security & Command-Line Fundamentals (Bandit Lab)',
    platform: 'TryHackMe',
    programmingLanguage: 'Bash / Linux',
    relatedConcept: 'Linux & Networking Fundamentals',
    difficulty: 'beginner',
    specializationId: 'spec-cs-cybersecurity',
    skillsRequired: ['Linux', 'File Permissions', 'Networking'],
    shortExplanation:
      'Authorized, guided beginner sandbox rooms teaching Linux navigation, permissions, and SSH.',
    challengeUrl: 'https://tryhackme.com/path/outline/presecurity',
    recommendationReason:
      'Provides a legal, controlled environment to master Linux & networking security basics.',
    source: 'curated',
    relevanceScore: 95,
  },
  {
    id: 'cp-sec-beg-python',
    title: 'Security Scripting Basics: String Parsing & Input Validation',
    platform: 'HackerRank',
    programmingLanguage: 'Python',
    relatedConcept: 'Input Validation & Basic Scripting',
    difficulty: 'beginner',
    specializationId: 'spec-cs-cybersecurity',
    skillsRequired: ['Python', 'Strings', 'Conditions'],
    shortExplanation:
      'Practice defensive input validation, regex matching, and string sanitization in Python.',
    challengeUrl: 'https://www.hackerrank.com/domains/python',
    recommendationReason:
      'Builds foundational scripting skills for log analysis and defensive automation.',
    source: 'curated',
    relevanceScore: 88,
  },
  {
    id: 'cp-sec-int-owasp',
    title: 'OWASP Top 10 & Authorized Web Security Labs',
    platform: 'TryHackMe',
    programmingLanguage: 'HTTP / JavaScript / Python',
    relatedConcept: 'Web Security & OWASP Top 10',
    difficulty: 'intermediate',
    specializationId: 'spec-cs-cybersecurity',
    skillsRequired: ['Web Security', 'OWASP Top 10', 'Authentication'],
    shortExplanation:
      'Identify and remediate injection, broken auth, and XSS vulnerabilities in authorized sandboxes.',
    challengeUrl: 'https://tryhackme.com/module/owasp-top-10',
    recommendationReason:
      'Direct hands-on practice with web application security in a controlled lab.',
    source: 'curated',
    relevanceScore: 94,
  },
  {
    id: 'cp-sec-int-crypto-hash',
    title: 'Hashing, Encoding & Number Theory Challenges',
    platform: 'CodeChef',
    programmingLanguage: 'Python',
    relatedConcept: 'Hashing, Modular Arithmetic & Cryptography Basics',
    difficulty: 'intermediate',
    specializationId: 'spec-cs-cybersecurity',
    skillsRequired: ['Hashing', 'Modular Arithmetic', 'Python'],
    shortExplanation:
      'Algorithmic challenges involving modular arithmetic, prime factorization, and hash collisions.',
    challengeUrl: 'https://www.codechef.com/practice/number-theory',
    recommendationReason:
      'Strengthens the mathematical foundation behind TLS, RSA, and cryptographic hashing.',
    source: 'curated',
    relevanceScore: 84,
  },
  {
    id: 'cp-sec-adv-ctf-algo',
    title: 'Authorized CTF Forensics, Binary & Graph Analysis',
    platform: 'Codeforces',
    programmingLanguage: 'Python / C++',
    relatedConcept: 'Advanced Bitwise, Graph & Cryptographic Analysis',
    difficulty: 'advanced',
    specializationId: 'spec-cs-cybersecurity',
    skillsRequired: ['Bitwise Operations', 'Graphs', 'Cryptography'],
    shortExplanation:
      'High-difficulty bitwise manipulation, state analysis, and algorithmic puzzle solving for CTFs.',
    challengeUrl: 'https://codeforces.com/problemset?tags=bitmasks,number+theory',
    recommendationReason:
      'Sharpens advanced analytical and bitwise reasoning required in authorized CTF competitions.',
    source: 'curated',
    relevanceScore: 86,
  },
];

const gemmaSearchSchema = z.object({
  searchRequirement: z.string().min(10),
  recommendedFocus: z.string().optional(),
});

const geminiChallengesBatchSchema = z.object({
  challenges: z.array(z.record(z.unknown())).default([]),
});

function inferDifficultyFromSignals(
  avgMasteryPercent: number,
  assessmentScoreOutOf30: number | null,
): CodingPracticeDifficulty {
  if (assessmentScoreOutOf30 !== null) {
    if (assessmentScoreOutOf30 >= 22) return 'advanced';
    if (assessmentScoreOutOf30 >= 12) return 'intermediate';
    return 'beginner';
  }
  if (avgMasteryPercent >= 78) return 'advanced';
  if (avgMasteryPercent >= 45) return 'intermediate';
  return 'beginner';
}

function isChallengeSuitableForStudent(
  challengeDifficulty: CodingPracticeDifficulty,
  studentDifficulty: CodingPracticeDifficulty,
  explicitFilterDifficulty?: CodingPracticeDifficulty,
): boolean {
  if (explicitFilterDifficulty) {
    return challengeDifficulty === explicitFilterDifficulty;
  }
  if (studentDifficulty === 'beginner') {
    return challengeDifficulty === 'beginner';
  }
  if (studentDifficulty === 'intermediate') {
    return challengeDifficulty === 'beginner' || challengeDifficulty === 'intermediate';
  }
  return true;
}

export class CodingPracticeService {
  constructor(
    private readonly repo: OpportunityAndGamesRepository,
    private readonly gemmaAdapter: AIProviderAdapter,
    private readonly geminiAdapter?: AIProviderAdapter,
    private readonly profileRepo?: LearnerProfileRepository,
    private readonly masteryRepo?: MasteryRepository,
    private readonly remedialRepo?: RemedialRepository,
    private readonly threeLevelRepo?: ThreeLevelAssessmentRepository,
  ) {}

  async getState(studentId: string): Promise<StudentCodingPracticeState> {
    return this.repo.getCodingPracticeState(studentId);
  }

  async recordAction(
    studentId: string,
    input: Parameters<OpportunityAndGamesRepository['recordCodingChallengeAction']>[1],
  ): Promise<StudentCodingPracticeState> {
    const matched = CURATED_CODING_CHALLENGES.find((c) => c.id === input.challengeId);
    return this.repo.recordCodingChallengeAction(studentId, {
      ...input,
      challengeTitle: input.challengeTitle ?? matched?.title,
      platform: input.platform ?? matched?.platform,
      relatedConcept: input.relatedConcept ?? matched?.relatedConcept,
      difficulty: input.difficulty ?? matched?.difficulty,
    });
  }

  async addConceptToTodo(
    studentId: string,
    input: CodingConceptTodoInput,
  ): Promise<LearningTodoTask> {
    if (!this.remedialRepo) {
      throw new Error('Remedial To-Do repository is not configured');
    }
    const specLabel = input.specializationId
      ? SPEC_LABELS[input.specializationId]
      : 'Coding Practice';
    const title = `Practice ${input.topicName}`;
    const reason =
      input.reason?.trim() ||
      (input.challengeTitle
        ? `Added from Coding Practice challenge "${input.challengeTitle}" because ${input.topicName} needs extra practice.`
        : `Added from Coding Practice (${specLabel}) for targeted revision.`);

    return this.remedialRepo.upsertTodoByTopic({
      studentId,
      sourceAssessmentId: 'coding-practice',
      lessonTitle: `Coding Practice (${specLabel})`,
      topicName: input.topicName,
      title,
      reason,
      currentUnderstandingLevel: 'Needs More Practice',
      priority: 'medium',
      recommendedTeachingApproach:
        'Break the concept down with guided coding examples, trace edge cases step by step, and re-attempt a beginner/intermediate challenge.',
      status: 'pending',
      previousExplanationsUsed: [],
      attempts: 0,
    });
  }

  async recommend(studentId: string, input: CodingPracticeRecommendRequest) {
    const profile = this.profileRepo ? await this.profileRepo.findByUserId(studentId) : null;
    const masteryRecords = this.masteryRepo ? await this.masteryRepo.listByLearner(studentId) : [];
    const todos = this.remedialRepo ? await this.remedialRepo.listTodosByStudent(studentId) : [];

    const profileSpec = profile?.specializationId;
    const specializationId: CseSpecializationId =
      input.specializationId ??
      (profileSpec && profileSpec in SPEC_LABELS
        ? (profileSpec as CseSpecializationId)
        : 'spec-cs-mern');

    const latestAssessment = this.threeLevelRepo
      ? await this.threeLevelRepo.findLatestByUserAndSpecialization(studentId, specializationId)
      : null;

    const completedConcepts = masteryRecords
      .filter((m) => m.masteryScore >= 70)
      .map((m) => m.conceptName || m.conceptId)
      .slice(0, 12);

    const learningOrWeakConcepts = [
      ...masteryRecords.filter((m) => m.masteryScore < 70).map((m) => m.conceptName || m.conceptId),
      ...todos.filter((t) => t.status !== 'completed').map((t) => t.topicName),
    ].slice(0, 12);

    const avgMastery =
      masteryRecords.length > 0
        ? Math.round(
            masteryRecords.reduce((acc, m) => acc + m.masteryScore, 0) / masteryRecords.length,
          )
        : 0;

    const inferredDifficulty = inferDifficultyFromSignals(
      avgMastery,
      latestAssessment?.finalReport ? latestAssessment.finalReport.totalScore : null,
    );
    const activeDifficulty = input.difficulty ?? inferredDifficulty;
    const specLabel = SPEC_LABELS[specializationId];

    // 1. Gemma 3 4B generates structured coding challenge search requirement
    let searchRequirement = `Find ${activeDifficulty}-level coding challenges for ${specLabel}${
      completedConcepts.length > 0 ? ` building on ${completedConcepts.slice(0, 4).join(', ')}` : ''
    }${
      learningOrWeakConcepts.length > 0
        ? ` and strengthening ${learningOrWeakConcepts.slice(0, 4).join(', ')}`
        : ''
    }.`;

    if (this.gemmaAdapter.isConfigured()) {
      try {
        const gemmaRes = await this.gemmaAdapter.generate({
          task: 'resource_discovery',
          systemPrompt:
            'You are FOCUSLY Coding Practice Advisor. Output JSON with keys "searchRequirement" (string) and "recommendedFocus" (string). Do not invent external user scores.',
          userPrompt: [
            `Specialization: ${specLabel}`,
            `Skill Level: ${activeDifficulty}`,
            `Completed Concepts: ${completedConcepts.join(', ') || 'Fundamentals in progress'}`,
            `Learning / Weak Concepts: ${learningOrWeakConcepts.join(', ') || 'Core practice'}`,
            'Generate a concise search requirement for coding challenges on LeetCode, Codeforces, CodeChef, HackerRank, AtCoder, GeeksforGeeks, or authorized labs.',
          ].join('\n'),
          timeoutMs: 12_000,
          maxTokens: 300,
        });
        const parsed = gemmaSearchSchema.safeParse(JSON.parse(gemmaRes.rawText));
        if (parsed.success) {
          searchRequirement = parsed.data.searchRequirement;
        }
      } catch {
        // Keep deterministic search requirement fallback
      }
    }

    const candidates: CodingChallenge[] = [...CURATED_CODING_CHALLENGES];

    // 2. Optional Gemini discovery for additional official coding challenges
    if (input.allowExternalCloud && this.geminiAdapter && this.geminiAdapter.isConfigured()) {
      try {
        const geminiRes = await this.geminiAdapter.generate({
          task: 'resource_discovery',
          systemPrompt: [
            'Recommend real, official coding practice challenges from LeetCode, Codeforces, CodeChef, HackerRank, AtCoder, GeeksforGeeks, or authorized labs (TryHackMe/KodeKloud).',
            'Never invent external user scores, ratings, or unofficial links. Return JSON: {"challenges": [...]}.',
          ].join(' '),
          userPrompt: JSON.stringify({
            specializationId,
            specialization: specLabel,
            difficulty: activeDifficulty,
            searchRequirement,
          }),
          timeoutMs: 15_000,
          maxTokens: 1200,
        });
        const parsedBatch = geminiChallengesBatchSchema.safeParse(JSON.parse(geminiRes.rawText));
        if (parsedBatch.success) {
          for (const raw of parsedBatch.data.challenges) {
            const normalized = codingChallengeSchema.safeParse({
              ...raw,
              id:
                typeof raw.id === 'string' && raw.id
                  ? raw.id
                  : `cp-gem-${Math.random().toString(36).slice(2, 10)}`,
              specializationId,
              difficulty: CODING_PRACTICE_DIFFICULTIES.includes(
                raw.difficulty as CodingPracticeDifficulty,
              )
                ? raw.difficulty
                : activeDifficulty,
              source: 'gemini',
              recommendationReason:
                typeof raw.recommendationReason === 'string' && raw.recommendationReason.trim()
                  ? raw.recommendationReason
                  : `Recommended for ${specLabel} (${activeDifficulty} level).`,
            });
            if (normalized.success) {
              candidates.push(normalized.data);
            }
          }
        }
      } catch {
        // Fallback safely to curated challenge pool
      }
    }

    // 3. Filter by specialization, beginner-safety/difficulty, optional platform, and deduplicate
    const deduped = new Map<string, CodingChallenge>();
    for (const ch of candidates) {
      if (ch.specializationId !== specializationId) continue;
      if (!isChallengeSuitableForStudent(ch.difficulty, inferredDifficulty, input.difficulty)) {
        continue;
      }
      if (
        input.platform &&
        input.platform !== 'all' &&
        ch.platform.toLowerCase() !== input.platform.toLowerCase()
      ) {
        continue;
      }

      const key = `${ch.title.trim().toLowerCase()}::${ch.challengeUrl.trim().toLowerCase()}`;
      if (!deduped.has(key)) {
        const matchedWeak = learningOrWeakConcepts.find(
          (w) =>
            ch.relatedConcept.toLowerCase().includes(w.toLowerCase()) ||
            ch.skillsRequired.some((s) => w.toLowerCase().includes(s.toLowerCase())),
        );
        const matchedCompleted = completedConcepts.find(
          (c) =>
            ch.relatedConcept.toLowerCase().includes(c.toLowerCase()) ||
            ch.skillsRequired.some((s) => c.toLowerCase().includes(s.toLowerCase())),
        );

        let reason = ch.recommendationReason;
        if (matchedWeak) {
          reason = `Recommended to strengthen "${matchedWeak}" in ${specLabel} (${ch.difficulty} level).`;
        } else if (matchedCompleted) {
          reason = `Builds on your completed "${matchedCompleted}" knowledge in ${specLabel}.`;
        }

        const scoreBoost = (matchedWeak ? 8 : 0) + (matchedCompleted ? 4 : 0);
        deduped.set(key, {
          ...ch,
          recommendationReason: reason,
          relevanceScore: Math.min(100, ch.relevanceScore + scoreBoost),
        });
      }
    }

    const challenges = Array.from(deduped.values()).sort(
      (a, b) => b.relevanceScore - a.relevanceScore,
    );
    const state = await this.repo.getCodingPracticeState(studentId);

    return {
      specializationId,
      specializationLabel: specLabel,
      inferredDifficulty,
      activeDifficulty,
      searchRequirement,
      profileSignals: {
        completedConcepts,
        learningOrWeakConcepts,
        avgMasteryPercent: avgMastery,
      },
      challenges,
      platforms: PROFESSIONAL_CODING_PLATFORMS,
      state,
    };
  }
}
