import type { HTMLAttributes } from 'react';

type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'glass-aqua-pill',
  brand: 'glass-aqua-pill',
  success: 'glass-aqua-pill',
  warning: 'glass-aqua-pill',
};

export function Badge({ tone = 'neutral', className = '', children, ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-bold ${toneClasses[tone]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
