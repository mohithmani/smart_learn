import jwt from 'jsonwebtoken';

export type MeetingProviderId = 'livekit' | 'google_meet';

export interface CreateMeetingSpaceInput {
  meetingId: string;
  title: string;
  hostUserId: string;
}

export interface MeetingSpaceResult {
  provider: MeetingProviderId;
  externalSpaceId: string;
  joinUrl?: string;
}

export interface MeetingProviderAdapter {
  readonly id: MeetingProviderId;
  isConfigured(): boolean;
  createSpace(input: CreateMeetingSpaceInput): Promise<MeetingSpaceResult>;
}

/**
 * LiveKit/WebRTC adapter for Focusly-owned native meeting UI (Step 17).
 * Issues short-lived room tokens signed with LIVEKIT_API_SECRET when configured.
 */
export class LiveKitAdapter implements MeetingProviderAdapter {
  readonly id = 'livekit' as const;

  constructor(
    private readonly url: string,
    private readonly apiKey: string,
    private readonly apiSecret: string,
  ) {}

  isConfigured(): boolean {
    return Boolean(this.url.trim() && this.apiKey.trim() && this.apiSecret.trim());
  }

  async createSpace(input: CreateMeetingSpaceInput): Promise<MeetingSpaceResult> {
    return {
      provider: 'livekit',
      externalSpaceId: `room-${input.meetingId}`,
    };
  }

  issueJoinToken(params: {
    roomName: string;
    participantId: string;
    isHost: boolean;
    canPublish: boolean;
  }): { token: string; serverUrl: string } {
    if (!this.isConfigured()) {
      throw new Error(
        'LiveKit credentials (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET) are not configured',
      );
    }

    const token = jwt.sign(
      {
        iss: this.apiKey,
        sub: params.participantId,
        video: {
          room: params.roomName,
          roomJoin: true,
          roomAdmin: params.isHost,
          canPublish: params.canPublish,
          canSubscribe: true,
        },
      },
      this.apiSecret,
      { expiresIn: 3600 },
    );

    return { token, serverUrl: this.url };
  }
}

/**
 * Google Meet REST API adapter (Step 17).
 * Creates spaces via server-side OAuth + Meet REST API; never promises arbitrary Meet iframe embedding.
 */
export class GoogleMeetAdapter implements MeetingProviderAdapter {
  readonly id = 'google_meet' as const;

  constructor(
    private readonly clientId: string,
    private readonly clientSecret: string,
  ) {}

  isConfigured(): boolean {
    return Boolean(this.clientId.trim() && this.clientSecret.trim());
  }

  async createSpace(): Promise<MeetingSpaceResult> {
    if (!this.isConfigured()) {
      throw new Error(
        'Google Meet OAuth credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET) are not configured',
      );
    }
    throw new Error('Google Meet REST API space creation requires active user OAuth grant');
  }
}
