import { useEffect, useState } from 'react';
import { Button } from './Button.js';
import { Input } from './Input.js';

export interface ConfirmTextModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  isPending?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmTextModal({
  open,
  title,
  description,
  confirmLabel,
  tone = 'primary',
  isPending = false,
  onConfirm,
  onCancel,
}: ConfirmTextModalProps) {
  const [typedText, setTypedText] = useState('');

  useEffect(() => {
    if (!open) {
      setTypedText('');
    }
  }, [open]);

  if (!open) return null;

  const trimmed = typedText.trim();
  const isConfirmed = trimmed === 'CONFIRM' || trimmed === 'CONFORM';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#DFD2C3] bg-[#FFFDF9] p-6 shadow-xl space-y-4">
        <div className="space-y-1.5">
          <h3 id="confirm-modal-title" className="text-base font-bold text-[#1E2422]">
            {title}
          </h3>
          <p className="text-sm text-[#5E6562]">{description}</p>
        </div>

        <div className="rounded-xl border border-[#EAE8E2] bg-[#FAF9F6] p-3 text-xs text-[#3B261D]">
          Type <strong className="font-mono">CONFIRM</strong> in all caps in the box below to
          finalize this action.
        </div>

        <Input
          label="Confirmation Text"
          placeholder="Type CONFIRM"
          value={typedText}
          onChange={(e) => setTypedText(e.target.value)}
          autoFocus
        />

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button type="button" size="sm" variant="outline" onClick={onCancel} disabled={isPending}>
            Back
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tone === 'danger' ? 'secondary' : 'primary'}
            disabled={!isConfirmed || isPending}
            onClick={() => {
              if (!isConfirmed) return;
              void onConfirm();
            }}
          >
            {isPending ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
