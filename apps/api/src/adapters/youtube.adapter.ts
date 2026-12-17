import type { VideoRecord } from '@focusly/shared';

export interface YouTubeAdapter {
  isConfigured(): boolean;
  searchVideos(query: string): Promise<VideoRecord[]>;
}

interface YouTubeSearchResponse {
  items?: Array<{
    id?: { videoId?: string };
    snippet?: {
      title?: string;
      channelTitle?: string;
      description?: string;
    };
  }>;
}

/**
 * YouTube Data API v3 adapter (Step 14).
 * Keeps YOUTUBE_API_KEY strictly server-side and respects YouTube API Services Terms.
 */
export class YouTubeDataApiAdapter implements YouTubeAdapter {
  constructor(private readonly apiKey: string) {}

  isConfigured(): boolean {
    return Boolean(this.apiKey.trim());
  }

  async searchVideos(query: string): Promise<VideoRecord[]> {
    if (!this.isConfigured()) {
      throw new Error('YOUTUBE_API_KEY is not configured');
    }

    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      maxResults: '5',
      q: query,
      key: this.apiKey,
    });

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
    );
    if (!response.ok) {
      throw new Error(`YouTube Data API returned HTTP ${response.status}`);
    }

    const data = (await response.json()) as YouTubeSearchResponse;
    return (data.items ?? [])
      .filter((item) => Boolean(item.id?.videoId && item.snippet?.title))
      .map((item) => ({
        videoId: item.id!.videoId!,
        title: item.snippet!.title!,
        channelTitle: item.snippet?.channelTitle ?? 'YouTube Creator',
        durationLabel: 'See player',
        attribution: `YouTube · ${item.snippet?.channelTitle ?? 'Creator'}`,
        relevanceRationale:
          item.snippet?.description?.slice(0, 180) || 'Discovered via YouTube Data API v3',
        courseId: null,
        transcriptProvenance: 'none' as const,
      }));
  }
}
