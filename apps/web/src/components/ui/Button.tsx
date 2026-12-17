import type { ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'tactile-pill-mint hover:-translate-y-[1px] hover:brightness-105 active:translate-y-0 active:shadow-[inset_3px_3px_7px_rgba(15,40,120,0.55),inset_-2px_-2px_6px_rgba(255,255,255,0.2)]',
  secondary:
    'tactile-pill-espresso hover:-translate-y-[1px] hover:brightness-110 active:translate-y-0 active:shadow-[inset_3px_3px_7px_rgba(0,0,0,0.65),inset_-2px_-2px_6px_rgba(255,255,255,0.12)]',
  outline:
    'tactile-pill-neutral hover:-translate-y-[1px] hover:bg-white active:translate-y-0 active:shadow-[inset_3px_3px_7px_rgba(148,160,178,0.36),inset_-3px_-3px_7px_rgba(255,255,255,0.9)]',
  ghost:
    'bg-transparent text-[#3F4B5E] hover:bg-white/70 hover:text-[#18212F] border border-transparent active:shadow-[inset_2px_2px_5px_rgba(148,160,178,0.28),inset_-2px_-2px_5px_rgba(255,255,255,0.85)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-4 py-1.5 text-sm min-h-[36px]',
  md: 'px-5 py-2 text-sm min-h-[40px]',
  lg: 'px-6 py-2.5 text-base min-h-[44px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-tight transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#DDE0E6] disabled:cursor-not-allowed disabled:bg-[#E2E6EC] disabled:text-[#94A3B8] disabled:border-[#CBD5E1] disabled:shadow-none disabled:opacity-80 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
