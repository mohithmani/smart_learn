import {
  rankedVideoRecommendationSchema,
  type ConceptUnderstandingLevel,
  type RankedVideoRecommendation,
  type VideoRecord,
} from '@focusly/shared';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { YouTubeAdapter } from '../../adapters/youtube.adapter.js';

export interface VideoSearchResult {
  videos: RankedVideoRecommendation[];
  videoStatus: 'ok' | 'unavailable';
  videoFallbackMessage?: string;
  optimizedVideoQuery: string;
}

function scoreVideoCandidate(
  video: VideoRecord,
  topicName: string,
  understandingLevel: ConceptUnderstandingLevel,
): { score: number; reason: string } {
  const haystack = `${video.title} ${video.relevanceRationale}`.toLowerCase();
  const topicWords = topicName
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const matchedWords = topicWords.filter((w) => haystack.includes(w));
  const topicRelevance =
    topicWords.length > 0 ? (matchedWords.length / topicWords.length) * 45 : 25;

  const isBeginnerNeed =
    understandingLevel === 'Not Yet Understood' || understandingLevel === 'Poor Understanding';
  const hasBeginnerSignal = /\b(beginner|basics|simple|explained|tutorial|analogy|example)\b/i.test(
    haystack,
  );
  const levelMatch = isBeginnerNeed ? (hasBeginnerSignal ? 25 : 10) : 20;

  const qualitySignal = /\b(full|course|step|visual|practical|code)\b/i.test(haystack) ? 15 : 8;
  const objectiveCoverage = video.relevanceRationale.length > 10 ? 15 : 8;

  const total = Math.min(
    100,
    Math.round(topicRelevance + levelMatch + qualitySignal + objectiveCoverage),
  );
  const reason = `Matches "${topicName}" (${matchedWords.length}/${Math.max(1, topicWords.length)} key terms) and fits "${understandingLevel}" level.`;

  return { score: total, reason };
}

/**
 * Pipeline:
 * 1. Gemma generates structured search requirement
 * 2. Gemini optimizes search query (with safe fallback)
 * 3. YouTube Data API v3 retrieves real videos
 * 4. Ranks and returns top 2 without fabricating views/likes/comments
 */
export async function recommendVideosForWeakConcept(params: {
  topicName: string;
  lessonTitle: string;
  understandingLevel: ConceptUnderstandingLevel;
  gemmaAdapter: AIProviderAdapter;
  geminiAdapter?: AIProviderAdapter;
  youtubeAdapter?: YouTubeAdapter;
}): Promise<VideoSearchResult> {
  let baseQuery = `${params.topicName} ${params.lessonTitle} beginner tutorial with examples`;

  // 1. Gemma generates structured search requirement
  if (params.gemmaAdapter.isConfigured()) {
    try {
      const gemmaRes = await params.gemmaAdapter.generate({
        task: 'resource_discovery',
        systemPrompt:
          'Identify the exact YouTube search requirement for a struggling learner. Return JSON: {"baseQuery": string}.',
        userPrompt: JSON.stringify({
          topicName: params.topicName,
          lessonTitle: params.lessonTitle,
          understandingLevel: params.understandingLevel,
        }),
        timeoutMs: 8_000,
        maxTokens: 120,
      });
      const parsed = JSON.parse(gemmaRes.rawText) as { baseQuery?: string };
      if (parsed.baseQuery && parsed.baseQuery.trim().length > 3) {
        baseQuery = parsed.baseQuery.trim();
      }
    } catch {
      // Keep deterministic baseQuery if Gemma call fails
    }
  }

  // 2. Gemini optimizes search query (if configured)
  let optimizedVideoQuery = baseQuery;
  if (params.geminiAdapter && params.geminiAdapter.isConfigured()) {
    try {
      const gemRes = await params.geminiAdapter.generate({
        task: 'resource_discovery',
        systemPrompt:
          'Optimize this educational YouTube search query for clarity and beginner-friendly examples. Return JSON: {"optimizedQuery": string}.',
        userPrompt: JSON.stringify({ baseQuery, topicName: params.topicName }),
        timeoutMs: 8_000,
        maxTokens: 120,
      });
      const parsed = JSON.parse(gemRes.rawText) as { optimizedQuery?: string };
      if (parsed.optimizedQuery && parsed.optimizedQuery.trim().length > 3) {
        optimizedVideoQuery = parsed.optimizedQuery.trim();
      }
    } catch {
      // Fallback cleanly to baseQuery
    }
  }

  // 3. YouTube Data API v3 retrieval
  if (!params.youtubeAdapter || !params.youtubeAdapter.isConfigured()) {
    return {
      videos: [],
      videoStatus: 'unavailable',
      videoFallbackMessage:
        'YouTube Data API is not configured in this environment; continue using the AI teacher, 3D visualization, and whiteboard.',
      optimizedVideoQuery,
    };
  }

  try {
    const rawVideos = await params.youtubeAdapter.searchVideos(optimizedVideoQuery);
    const ranked = rawVideos
      .map((v) => {
        const { score, reason } = scoreVideoCandidate(
          v,
          params.topicName,
          params.understandingLevel,
        );
        return rankedVideoRecommendationSchema.parse({
          videoId: v.videoId,
          title: v.title,
          channelTitle: v.channelTitle,
          durationLabel: v.durationLabel || 'Video',
          thumbnailUrl: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
          watchUrl: `https://www.youtube.com/watch?v=${v.videoId}`,
          recommendationReason: reason,
          relevanceScore: score,
        });
      })
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, 2);

    if (ranked.length === 0) {
      return {
        videos: [],
        videoStatus: 'unavailable',
        videoFallbackMessage:
          'No matching YouTube videos were returned; continue with the AI teacher and 3D visualization.',
        optimizedVideoQuery,
      };
    }

    return {
      videos: ranked,
      videoStatus: 'ok',
      optimizedVideoQuery,
    };
  } catch {
    return {
      videos: [],
      videoStatus: 'unavailable',
      videoFallbackMessage:
        'YouTube search is temporarily unavailable; continue learning with the AI teacher and 3D visualization.',
      optimizedVideoQuery,
    };
  }
}
