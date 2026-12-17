export interface StudyRelevanceResult {
  isStudyRelated: boolean;
  reason?: string;
}

const STUDY_OR_TECH_KEYWORDS = [
  'code',
  'coding',
  'program',
  'programming',
  'javascript',
  'typescript',
  'python',
  'java',
  'react',
  'node',
  'express',
  'mongo',
  'mongodb',
  'sql',
  'database',
  'api',
  'rest',
  'html',
  'css',
  'docker',
  'kubernetes',
  'cloud',
  'aws',
  'azure',
  'gcp',
  'linux',
  'git',
  'ci/cd',
  'terraform',
  'security',
  'cyber',
  'owasp',
  'network',
  'algorithm',
  'data structure',
  'array',
  'tree',
  'graph',
  'dynamic programming',
  'machine learning',
  'deep learning',
  'neural',
  'ai',
  'llm',
  'rag',
  'math',
  'statistics',
  'probability',
  'calculus',
  'algebra',
  'physics',
  'chemistry',
  'biology',
  'exam',
  'syllabus',
  'study',
  'learn',
  'concept',
  'assignment',
  'homework',
  'project',
  'debug',
  'error',
  'function',
  'class',
  'object',
  'inheritance',
  'polymorphism',
  'abstraction',
  'encapsulation',
  'oop',
  'interview',
  'career',
  'resume',
  'internship',
];

const OFF_TOPIC_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(tell me a joke|funny joke|meme|roast me|riddle)\b/i,
    reason: 'Entertainment/joke requests are outside study and course learning.',
  },
  {
    pattern: /\b(movie|film|web series|netflix|song|lyrics|celebrity|actor|actress|gossip)\b/i,
    reason: 'Entertainment and media gossip are unrelated to your study topics.',
  },
  {
    pattern: /\b(cricket|ipl|football|fifa|nba|match score|who won the match)\b/i,
    reason: 'Sports scores and match updates are unrelated to study or coursework.',
  },
  {
    pattern: /\b(recipe|cook|biryani|pizza|pasta|breakfast|dinner)\b/i,
    reason: 'Cooking and food recipes are outside educational study topics.',
  },
  {
    pattern: /\b(weather|forecast|horoscope|zodiac|astrology|lottery)\b/i,
    reason: 'Weather, astrology, and general lifestyle queries are not study-related.',
  },
  {
    pattern: /\b(girlfriend|boyfriend|dating|crush|love advice)\b/i,
    reason: 'Personal relationship chatter is unrelated to academic or career learning.',
  },
];

/**
 * Fast zero-token pre-check to block clearly non-study / off-topic questions
 * before calling Gemini, preventing wasted AI tokens.
 */
export function checkStudyRelevance(
  question: string,
  selectedContext?: string,
): StudyRelevanceResult {
  const normalized = question.trim().toLowerCase();
  const hasStudyKeyword = STUDY_OR_TECH_KEYWORDS.some((kw) => normalized.includes(kw));

  if (!hasStudyKeyword) {
    for (const rule of OFF_TOPIC_PATTERNS) {
      if (rule.pattern.test(question)) {
        const contextLabel = selectedContext ? ` (${selectedContext})` : '';
        return {
          isStudyRelated: false,
          reason: `${rule.reason} Question blocked to avoid wasting tokens${contextLabel}.`,
        };
      }
    }
  }

  return { isStudyRelated: true };
}
