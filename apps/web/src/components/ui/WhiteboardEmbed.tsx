import { Copy, ExternalLink, Loader2, PenTool, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from './Alert.js';
import { Badge } from './Badge.js';
import { Button } from './Button.js';

const DEFAULT_WHITEBOARD_URL =
  (import.meta.env.VITE_WHITEBOARD_URL as string | undefined) || 'http://127.0.0.1:5173';

export interface WhiteboardEmbedProps {
  url?: string;
  contextHint?: string;
  minHeightClass?: string;
  onClose?: () => void;
}

export function WhiteboardEmbed({
  url = DEFAULT_WHITEBOARD_URL,
  contextHint,
  minHeightClass = 'h-[720px]',
  onClose,
}: WhiteboardEmbedProps) {
  const [status, setStatus] = useState<'checking' | 'ready' | 'error'>('checking');
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  const checkConnection = useCallback(async () => {
    setStatus('checking');
    setIframeLoaded(false);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    try {
      await fetch(url, { mode: 'no-cors', signal: controller.signal });
      setStatus('ready');
    } catch {
      setStatus('error');
    } finally {
      window.clearTimeout(timer);
    }
  }, [url]);

  useEffect(() => {
    void checkConnection();
  }, [checkConnection]);

  async function handleCopyContext() {
    if (!contextHint || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(contextHint);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div className="space-y-3">
      <div className="neu-tint-peach flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 shadow-[-2px_-2px_6px_rgba(255,255,255,0.85),3px_4px_10px_rgba(148,163,184,0.2)]">
        <div className="flex items-center gap-2.5">
          <PenTool className="h-4 w-4 text-[#9A4312]" aria-hidden="true" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider">
              Standalone AI Whiteboard (Gemma 3 4B)
            </p>
            <h3 className="text-sm font-bold">Interactive Visual Explanation Canvas</h3>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status === 'ready' ? 'success' : status === 'error' ? 'warning' : 'brand'}>
            {status === 'ready'
              ? 'Connected'
              : status === 'error'
                ? 'Unavailable'
                : 'Connecting...'}
          </Badge>
          <Button type="button" size="sm" variant="outline" onClick={() => void checkConnection()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="tactile-pill-neutral inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          >
            <span>Open Full</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          {onClose && (
            <Button type="button" size="sm" variant="ghost" onClick={onClose}>
              Hide
            </Button>
          )}
        </div>
      </div>

      {contextHint && (
        <div className="tactile-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs">
          <p className="min-w-0 flex-1 truncate text-[#3F4B5E]">
            <strong className="text-[#18212F]">Visual Prompt:</strong> {contextHint}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={handleCopyContext}>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copied ? 'Copied!' : 'Copy Prompt'}</span>
          </Button>
        </div>
      )}

      {status === 'checking' && (
        <div className="tactile-surface flex items-center justify-center gap-2.5 rounded-2xl p-8 text-sm text-[#3F4B5E]">
          <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" aria-hidden="true" />
          <span>Connecting to AI Whiteboard at {url}...</span>
        </div>
      )}

      {status === 'error' && (
        <Alert tone="warning" title="AI Whiteboard Service Unavailable">
          Could not reach the standalone AI Whiteboard frontend at <code>{url}</code>. Ensure the
          Whiteboard frontend (<code>http://127.0.0.1:5173</code>) and Python FastAPI backend (
          <code>http://127.0.0.1:8000</code> with Ollama Gemma 3 4B) are running, then click{' '}
          <strong>Retry</strong>.
        </Alert>
      )}

      {status === 'ready' && (
        <div
          className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-inner ${minHeightClass}`}
        >
          {!iframeLoaded && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-white/85 text-sm text-[#3F4B5E]">
              <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" aria-hidden="true" />
              <span>Loading Whiteboard canvas...</span>
            </div>
          )}
          <iframe
            src={url}
            title="Focusly AI Whiteboard"
            onLoad={() => setIframeLoaded(true)}
            onError={() => setStatus('error')}
            allow="microphone; clipboard-write"
            className={`h-full w-full border-0 ${minHeightClass}`}
          />
        </div>
      )}
    </div>
  );
}
