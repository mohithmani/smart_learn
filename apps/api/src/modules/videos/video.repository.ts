import type { VideoRecord } from '@focusly/shared';

export interface VideoRepository {
  search(query?: string, courseId?: string): Promise<VideoRecord[]>;
  findByVideoId(videoId: string): Promise<VideoRecord | null>;
}

const SEED_VIDEOS: VideoRecord[] = [
  {
    videoId: 'BwuLxPH8IDs',
    title: 'TypeScript & Zod Runtime Validation Walkthrough',
    channelTitle: 'FOCUSLY Curated Engineering',
    durationLabel: '14:20',
    attribution: 'YouTube · Creator-Provided Educational Resource',
    relevanceRationale:
      'Demonstrates TypeScript strict mode and Zod runtime schema parsing at Express API boundaries.',
    courseId: 'course-ts-fullstack',
    transcriptProvenance: 'creator_provided',
    authorizedTranscriptSegments: [
      {
        startSeconds: 0,
        endSeconds: 90,
        text: 'Welcome to TypeScript strict mode. Notice how static types are erased when compiled to JavaScript.',
      },
      {
        startSeconds: 91,
        endSeconds: 210,
        text: 'To validate untrusted JSON at runtime, define a Zod schema with z.object and infer the TypeScript type using z.infer.',
      },
      {
        startSeconds: 211,
        endSeconds: 360,
        text: 'Always return 400 Bad Request with field-level errors when safeParse fails.',
      },
    ],
  },
  {
    videoId: 'dQw4w9WgXcQ',
    title: 'Clinical Hand Hygiene & Infection Control Overview',
    channelTitle: 'Open Clinical Education',
    durationLabel: '08:45',
    attribution: 'YouTube · Open Clinical Education',
    relevanceRationale: 'Illustrates WHO Five Moments for Hand Hygiene in pre-clinical nursing.',
    courseId: 'course-nursing-triage',
    transcriptProvenance: 'none',
  },
  {
    videoId: 'geRlpbhSwqM',
    title: 'Responsive HTML & CSS Walkthrough',
    channelTitle: 'Coder Coder',
    durationLabel: 'Video Lesson',
    attribution: 'YouTube · Coder Coder',
    relevanceRationale:
      'Covers responsive HTML5 & CSS layout techniques for Level 1 MERN foundations.',
    courseId: 'spec-cs-mern',
    transcriptProvenance: 'none',
  },
  {
    videoId: 'pkKn8q5AvsY',
    title: 'Complete Authentication System — JWT, Refresh Tokens & Session Management',
    channelTitle: 'YouTube Learning',
    durationLabel: 'Video Lesson',
    attribution: 'YouTube · Educational Resource',
    relevanceRationale: 'Walks through JWT access tokens, refresh rotation, and session security.',
    courseId: 'spec-cs-mern',
    transcriptProvenance: 'none',
  },
  {
    videoId: 'XYjOteYbCMo',
    title: 'JWT Authentication & Refresh Tokens',
    channelTitle: 'YouTube Learning',
    durationLabel: 'Video Lesson',
    attribution: 'YouTube · Educational Resource',
    relevanceRationale: 'Practical Node.js & Express JWT authentication patterns.',
    courseId: 'spec-cs-mern',
    transcriptProvenance: 'none',
  },
  {
    videoId: '4Vz6L8B73i4',
    title: "Neuroscientist's Guide To 10X Your Focus & Memory",
    channelTitle: 'Raj Shamani · Dr. Sahar Yousef',
    durationLabel: 'Learning Strategy',
    attribution: 'YouTube · Raj Shamani',
    relevanceRationale: 'Pre-course cognitive focus & memory strategies for deep technical study.',
    courseId: null,
    transcriptProvenance: 'none',
  },
  {
    videoId: '8e3RC1L5V_Y',
    title: 'Tools to Improve Your Focus & Concentration',
    channelTitle: 'Andrew Huberman · Huberman Lab Essentials',
    durationLabel: 'Learning Strategy',
    attribution: 'YouTube · Huberman Lab Essentials',
    relevanceRationale: 'Science-backed focus protocols before starting technical modules.',
    courseId: null,
    transcriptProvenance: 'none',
  },
];

export class InMemoryVideoRepository implements VideoRepository {
  private readonly videos: VideoRecord[] = [...SEED_VIDEOS];

  async search(query?: string, courseId?: string): Promise<VideoRecord[]> {
    return this.videos.filter((v) => {
      if (courseId && v.courseId !== courseId) return false;
      if (query) {
        const needle = query.toLowerCase();
        const hay = `${v.title} ${v.channelTitle} ${v.relevanceRationale}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }

  async findByVideoId(videoId: string): Promise<VideoRecord | null> {
    return this.videos.find((v) => v.videoId === videoId) ?? null;
  }
}
