import type { ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'tactile-pill-mint hover:-translate-y-[1px] hover:brightness-105 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none',
  secondary:
    'tactile-pill-espresso hover:-translate-y-[1px] hover:brightness-110 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none',
  outline:
    'tactile-pill-neutral font-sketch tracking-wide hover:-translate-y-[1px] hover:brightness-[0.98] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none',
  ghost:
    'bg-transparent text-[#133478] hover:bg-[#E9F2FD] hover:text-[#0C2354] border-2 border-transparent',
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
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-tight transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F9B27] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAFBFD] ${variantClasses[variant]} ${sizeClasses[size]} disabled:cursor-not-allowed disabled:!bg-none disabled:!bg-[#E8EEF6] disabled:!text-[#64748B] disabled:!border-[#C7D4E8] disabled:!shadow-none disabled:translate-x-0 disabled:translate-y-0 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
