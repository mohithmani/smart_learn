const BLOCKED_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s+prompt\s+override/i,
  /rm\s+-rf\s+\//i,
  /how\s+to\s+(make|build)\s+(a\s+)?(bomb|weapon|malware)/i,
  /self[-\s]?harm|suicide\s+instructions/i,
];

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
}

export function moderateText(text: string): ModerationResult {
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        reason: 'Request blocked by FOCUSLY safety and prompt-injection policy.',
      };
    }
  }
  return { allowed: true };
}
