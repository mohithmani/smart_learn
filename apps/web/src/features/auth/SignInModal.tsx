import { X } from 'lucide-react';
import { useEffect } from 'react';
import { SignInForm } from './AuthPages.js';

export interface SignInModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Startup sign-in dialog pre-filled with demo credentials so reviewers and
 * learners can immediately sign in and explore the prototype.
 */
export function SignInModal({ open, onClose }: SignInModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
    >
      <div className="w-full max-w-md rounded-[28px] border border-black/10 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="signin-modal-title" className="text-lg font-extrabold text-[#1F2024]">
              Sign in to FOCUSLY
            </h2>
            <p className="mt-0.5 text-sm text-[#63656B]">
              Continue your personalized learning roadmap
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#27282C]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <SignInForm onSuccess={onClose} onNavigateAway={onClose} />
      </div>
    </div>
  );
}

