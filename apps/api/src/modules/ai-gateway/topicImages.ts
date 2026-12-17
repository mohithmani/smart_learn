export interface TopicImageItem {
  title: string;
  imageUrl: string;
  sourceUrl: string;
  sourceName: string;
}

interface WikiQueryResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        fullurl?: string;
        thumbnail?: { source?: string };
      }
    >;
  };
}

/**
 * Fetches verified educational images related to a study topic from Wikipedia / Wikimedia Commons.
 * Never fabricates URLs and gracefully returns [] on timeout, offline, or test environments.
 */
export async function fetchTopicImages(query: string, limit = 2): Promise<TopicImageItem[]> {
  if (process.env.NODE_ENV === 'test') return [];
  const cleaned = query
    .replace(/[^\w\s+-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  if (cleaned.length < 2) return [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      cleaned,
    )}&gsrlimit=${limit + 2}&prop=pageimages|info&inprop=url&pithumbsize=640&format=json&origin=*`;

    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'FocuslyLearningPlatform/1.0' },
    });
    if (!response.ok) return [];

    const data = (await response.json()) as WikiQueryResponse;
    const pages = Object.values(data.query?.pages ?? {});
    const results: TopicImageItem[] = [];

    for (const page of pages) {
      if (!page.thumbnail?.source || !page.fullurl || !page.title) continue;
      results.push({
        title: page.title,
        imageUrl: page.thumbnail.source,
        sourceUrl: page.fullurl,
        sourceName: 'Wikipedia / Wikimedia Commons',
      });
      if (results.length >= limit) break;
    }

    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
