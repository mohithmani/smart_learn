import type { SpecializationSyllabus } from '@focusly/shared';
import { BRAIN_GAMES, type BrainGameRecommendation } from '../games/brainGames.data.js';
import {
  COURSE_TOPIC_RESOURCES,
  type TopicDocumentationResource,
  type TopicYouTubeResource,
} from '../learning/topicResources.data.js';

export interface DailySessionStep {
  id: string;
  kind: 'teaching' | 'assessment' | 'coding_challenge' | 'brain_game';
  title: string;
  minutes: number;
  detail: string;
  youtubeVideos?: TopicYouTubeResource[];
  websites?: TopicDocumentationResource[];
  platforms?: string[];
  game?: BrainGameRecommendation;
}

export interface DailyTopicBlock {
  topicId: string;
  topicTitle: string;
  topicDescription: string;
  levelLabel: string;
  totalMinutes: number;
  steps: DailySessionStep[];
}

export function formatMinutesLabel(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs} hr ${mins} min`;
}

/**
 * Builds today's sequential study plan from the learner's current ongoing Course Journey topic(s).
 * - Exactly 3 hours (180 min): 1 ongoing topic -> Teaching (YouTube + Websites) -> Assessment -> Coding Challenge.
 * - Beyond 3 hours (> 180 min): sequential topics -> Teaching -> Assessment -> Coding Challenge -> Brain Game Break.
 */
export function buildTodayStudyPlan(params: {
  totalDailyHours: number;
  syllabus: SpecializationSyllabus | null;
  topicStatuses: Record<string, 'completed' | 'ongoing' | 'upcoming'>;
  fallbackCourseTitle?: string;
}): DailyTopicBlock[] {
  const totalMinutes = Math.round(Math.max(3, params.totalDailyHours) * 60);
  const includeGameBreak = params.totalDailyHours > 3;

  const flatTopics: Array<{
    id: string;
    title: string;
    description: string;
    levelLabel: string;
    status: 'completed' | 'ongoing' | 'upcoming';
  }> = [];

  if (params.syllabus) {
    for (const level of params.syllabus.levels) {
      for (const topic of level.topics) {
        flatTopics.push({
          id: topic.id,
          title: topic.title,
          description: topic.description,
          levelLabel: `Level ${level.level}: ${level.title}`,
          status: params.topicStatuses[topic.id] ?? 'upcoming',
        });
      }
    }
  } else if (params.fallbackCourseTitle) {
    flatTopics.push({
      id: 'fallback-topic',
      title: params.fallbackCourseTitle,
      description: `Core concepts and practical implementation for ${params.fallbackCourseTitle}.`,
      levelLabel: 'Current Course',
      status: 'ongoing',
    });
  }

  if (flatTopics.length === 0) return [];

  const firstOngoingIdx = flatTopics.findIndex((t) => t.status === 'ongoing');
  const firstUpcomingIdx = flatTopics.findIndex((t) => t.status !== 'completed');
  const startIdx = firstOngoingIdx >= 0 ? firstOngoingIdx : Math.max(0, firstUpcomingIdx);

  const orderedTopics = flatTopics.slice(startIdx);
  const blocks: DailyTopicBlock[] = [];
  let remainingMinutes = totalMinutes;
  let topicCursor = 0;

  while (remainingMinutes >= 60 && topicCursor < orderedTopics.length) {
    const topic = orderedTopics[topicCursor]!;
    const blockMinutes =
      remainingMinutes >= 180 &&
      (topicCursor < orderedTopics.length - 1 || remainingMinutes === 180)
        ? 180
        : remainingMinutes >= 360
          ? 180
          : remainingMinutes;

    const resources = COURSE_TOPIC_RESOURCES[topic.id];
    const game = BRAIN_GAMES[topicCursor % BRAIN_GAMES.length]!;
    const gameMinutes = includeGameBreak ? 15 : 0;
    const studyMinutes = Math.max(45, blockMinutes - gameMinutes);

    const teachingMinutes = Math.round(studyMinutes * 0.58);
    const assessmentMinutes = Math.round(studyMinutes * 0.2);
    const codingMinutes = Math.max(15, studyMinutes - teachingMinutes - assessmentMinutes);

    const steps: DailySessionStep[] = [
      {
        id: `${topic.id}-teach`,
        kind: 'teaching',
        title: `Teaching Topic: ${topic.title}`,
        minutes: teachingMinutes,
        detail: topic.description,
        youtubeVideos: resources?.youtube ?? [],
        websites: resources?.documentation ?? [],
      },
      {
        id: `${topic.id}-assess`,
        kind: 'assessment',
        title: `Assessment Test: ${topic.title}`,
        minutes: assessmentMinutes,
        detail: `Complete a concept & practical assessment check for ${topic.title}.`,
      },
      {
        id: `${topic.id}-coding`,
        kind: 'coding_challenge',
        title: `Coding Challenge: ${topic.title}`,
        minutes: codingMinutes,
        detail: `Solve coding platform problems applying ${topic.title}.`,
        platforms: ['LeetCode', 'HackerRank', 'CodeChef'],
      },
    ];

    if (includeGameBreak) {
      steps.push({
        id: `${topic.id}-game`,
        kind: 'brain_game',
        title: `Brain Game Break: ${game.name}`,
        minutes: gameMinutes,
        detail: `Refresh focus after completing the coding challenge (${game.skills.slice(0, 3).join(', ')}).`,
        game,
      });
    }

    blocks.push({
      topicId: topic.id,
      topicTitle: topic.title,
      topicDescription: topic.description,
      levelLabel: topic.levelLabel,
      totalMinutes: blockMinutes,
      steps,
    });

    remainingMinutes -= blockMinutes;
    topicCursor += 1;
  }

  return blocks;
}
