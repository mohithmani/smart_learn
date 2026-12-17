import type { HTMLAttributes } from 'react';

type AlertTone = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title?: string;
}

const toneClasses: Record<AlertTone, string> = {
  info: 'border-[#BFDBFE] bg-gradient-to-br from-[#FFFFFF] to-[#EFF6FF] text-[#1E3A8A] shadow-[-4px_-4px_10px_rgba(255,255,255,0.9),4px_6px_14px_rgba(59,130,246,0.14)]',
  success:
    'border-[#A7F3D0] bg-gradient-to-br from-[#FFFFFF] to-[#ECFDF5] text-[#065F46] shadow-[-4px_-4px_10px_rgba(255,255,255,0.9),4px_6px_14px_rgba(16,185,129,0.14)]',
  warning:
    'border-[#FDE68A] bg-gradient-to-br from-[#FFFFFF] to-[#FFFBEB] text-[#92400E] shadow-[-4px_-4px_10px_rgba(255,255,255,0.9),4px_6px_14px_rgba(245,158,11,0.14)]',
  error:
    'border-[#FECACA] bg-gradient-to-br from-[#FFFFFF] to-[#FEF2F2] text-[#991B1B] shadow-[-4px_-4px_10px_rgba(255,255,255,0.9),4px_6px_14px_rgba(239,68,68,0.14)]',
};

export function Alert({ tone = 'info', title, className = '', children, ...props }: AlertProps) {
  const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';
  return (
    <div
      role={role}
      className={`rounded-2xl border px-4 py-3 text-sm font-medium ${toneClasses[tone]} ${className}`}
      {...props}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div className={title ? 'mt-1' : ''}>{children}</div>
    </div>
  );
}
