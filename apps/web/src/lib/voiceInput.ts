export interface SpeechRecognitionHandle {
  stop: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechErrorMessage(code?: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied. Allow microphone access in your browser and try again.';
    case 'no-speech':
      return 'No speech detected. Please speak clearly into your microphone and try again.';
    case 'audio-capture':
      return 'No microphone was found. Check your audio input device and try again.';
    case 'network':
      return 'Speech recognition network error. Ensure you have an active internet connection.';
    case 'aborted':
      return 'Voice input stopped.';
    default:
      return 'Could not capture voice input. Please try again.';
  }
}

export interface StartVoiceRecognitionOptions {
  listeningPrompt: string;
  onInterim?: (transcript: string) => void;
  onFinal: (transcript: string) => void;
  onStatus: (message: string | null) => void;
  onListeningChange: (listening: boolean) => void;
}

/**
 * Starts browser Web Speech API recognition and returns a handle to stop it,
 * or null if SpeechRecognition is unavailable or failed to start.
 */
export function startVoiceRecognition(
  options: StartVoiceRecognitionOptions,
): SpeechRecognitionHandle | null {
  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? ((window as unknown as Record<string, unknown>).SpeechRecognition ??
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
      : undefined;

  if (typeof SpeechRecognitionCtor !== 'function') {
    options.onStatus(
      'Voice input (SpeechRecognition) is not supported in this browser. Please use Chrome or Edge, or type your question.',
    );
    options.onListeningChange(false);
    return null;
  }

  const recognition = new (SpeechRecognitionCtor as new () => SpeechRecognitionInstanceLike)();
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let submitted = false;

  recognition.onresult = (event) => {
    const results = event.results;
    if (!results || results.length === 0) return;

    let combined = '';
    let hasFinal = false;
    for (let i = 0; i < results.length; i += 1) {
      const item = results[i];
      const text = item?.[0]?.transcript ?? '';
      combined += text;
      // Treat undefined isFinal as final for simpler browser/mock compatibility
      if (item?.isFinal !== false) {
        hasFinal = true;
      }
    }

    const transcript = combined.trim();
    if (!transcript) return;

    if (hasFinal && !submitted) {
      submitted = true;
      options.onStatus(`Heard: "${transcript}"`);
      options.onFinal(transcript);
    } else if (!hasFinal) {
      options.onStatus(`Hearing: "${transcript}"...`);
      options.onInterim?.(transcript);
    }
  };

  recognition.onerror = (event) => {
    options.onListeningChange(false);
    options.onStatus(getSpeechErrorMessage(event?.error));
  };

  recognition.onend = () => {
    options.onListeningChange(false);
  };

  try {
    options.onStatus(options.listeningPrompt);
    options.onListeningChange(true);
    recognition.start();
    return recognition;
  } catch {
    options.onListeningChange(false);
    options.onStatus('Unable to start microphone recognition. Please check browser permissions.');
    return null;
  }
}

