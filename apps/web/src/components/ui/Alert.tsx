import type { HTMLAttributes } from 'react';

type AlertTone = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title?: string;
}

const toneClasses: Record<AlertTone, string> = {
  info: 'border-[#133478] bg-[#EEF4FC] text-[#133478] shadow-[2px_3px_0px_rgba(19,52,120,0.14)]',
  success:
    'border-[#4F9B27] bg-[#EFF8EA] text-[#265D0E] shadow-[2px_3px_0px_rgba(79,155,39,0.16)]',
  warning:
    'border-[#D49B27] bg-[#FEF9E6] text-[#7D4E08] shadow-[2px_3px_0px_rgba(212,155,39,0.16)]',
  error:
    'border-[#B91C1C] bg-[#FEF2F2] text-[#991B1B] shadow-[2px_3px_0px_rgba(185,28,28,0.14)]',
};

export function Alert({ tone = 'info', title, className = '', children, ...props }: AlertProps) {
  const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';
  return (
    <div
      role={role}
      className={`rounded-xl border-2 px-4 py-3 text-sm font-medium ${toneClasses[tone]} ${className}`}
      {...props}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div className={title ? 'mt-1' : ''}>{children}</div>
    </div>
  );
}
