import type { HTMLAttributes } from 'react';

type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral:
    'bg-gradient-to-br from-[#F8FAFC] to-[#E2E8F0] text-[#334155] border-[#CBD5E1] shadow-[-2px_-2px_5px_rgba(255,255,255,0.9),2px_3px_6px_rgba(148,163,184,0.25)]',
  brand:
    'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE] shadow-[-2px_-2px_5px_rgba(255,255,255,0.9),2px_3px_7px_rgba(59,130,246,0.18)]',
  success:
    'bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] text-[#047857] border-[#A7F3D0] shadow-[-2px_-2px_5px_rgba(255,255,255,0.9),2px_3px_7px_rgba(16,185,129,0.18)]',
  warning:
    'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] text-[#B45309] border-[#FDE68A] shadow-[-2px_-2px_5px_rgba(255,255,255,0.9),2px_3px_7px_rgba(245,158,11,0.18)]',
};

export function Badge({ tone = 'neutral', className = '', children, ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${toneClasses[tone]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
