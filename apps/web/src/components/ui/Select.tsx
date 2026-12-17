import { useId, type SelectHTMLAttributes } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  hint?: string;
}

export function Select({ label, options, hint, id, className = '', ...props }: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const hintId = hint ? `${selectId}-hint` : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={selectId} className="block text-sm font-semibold text-[#1F2024]">
        {label}
      </label>
      <select
        id={selectId}
        aria-describedby={hintId}
        className={`tactile-input block w-full rounded-2xl px-4 py-2.5 text-sm text-[#1F2024] transition-all focus-visible:border-[#27282C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#27282C]/15 ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint && (
        <p id={hintId} className="text-xs text-[#63656B]">
          {hint}
        </p>
      )}
    </div>
  );
}
