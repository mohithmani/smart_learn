import { X } from 'lucide-react';
import { useEffect } from 'react';
import { PencilSproutDoodle } from '../../components/ui/index.js';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#133478]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
    >
      <div className="w-full max-w-md rounded-[24px] border-2 border-[#133478] bg-[#FAFBFD] p-6 shadow-[6px_8px_0px_#133478]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <PencilSproutDoodle className="h-9 w-9 shrink-0" />
            <div>
              <h2
                id="signin-modal-title"
                className="font-sketch text-2xl font-bold tracking-wide text-[#1D3F8B]"
              >
                Sign in to FOCUSLY
              </h2>
              <p className="mt-0.5 text-sm text-[#4E5F80]">
                Continue your personalized learning roadmap
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#133478]/30 bg-white text-[#133478] transition-colors hover:border-[#133478] hover:bg-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F9B27]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <SignInForm onSuccess={onClose} onNavigateAway={onClose} />
      </div>
    </div>
  );
}

