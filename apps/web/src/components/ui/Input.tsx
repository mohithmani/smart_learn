import { useId, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export function Input({ label, hint, error, id, className = '', ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-semibold text-[#1F2024]">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={`tactile-input block w-full rounded-2xl px-4 py-2.5 text-sm text-[#1F2024] placeholder:text-[#6E7075] transition-all focus-visible:border-[#27282C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#27282C]/15 ${
          error ? 'border-[#A33A2E]' : ''
        } ${className}`}
        {...props}
      />
      {hint && (
        <p id={hintId} className="text-xs text-[#63656B]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-semibold text-[#8E2A20]">
          {error}
        </p>
      )}
    </div>
  );
}
