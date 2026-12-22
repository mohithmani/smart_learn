import type { SVGProps } from 'react';

type DoodleProps = SVGProps<SVGSVGElement>;

/**
 * Hand-sketched colored-pencil SVG doodles matching the IDEA SPROUT poster aesthetic:
 * deep navy pencil outlines (#133478) with sprout green (#4F9B27) & navy hatch shading.
 */
export function PencilSproutDoodle({ className = 'h-7 w-7', ...props }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M32 52 C32 38 32 30 32 24"
        stroke="#133478"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M32 30 C20 28 11 20 12 10 C22 10 30 16 32 28 Z"
        fill="#55A630"
        fillOpacity="0.85"
        stroke="#133478"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 26 C42 24 52 16 51 7 C41 8 33 15 32 26 Z"
        fill="#72C14B"
        fillOpacity="0.85"
        stroke="#133478"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M18 16 L28 24 M45 13 L35 22" stroke="#133478" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M22 52 Q32 48 42 52"
        stroke="#4F9B27"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PencilRocketDoodle({ className = 'h-12 w-12', ...props }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M44 10 C34 12 24 22 20 34 L30 44 C42 40 52 30 54 20 C55 14 50 9 44 10 Z"
        fill="#E8F0FC"
        stroke="#133478"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M44 10 C49 11 53 15 54 20 C50 22 44 21 41 18 C39 15 41 11 44 10 Z"
        fill="#4F9B27"
        fillOpacity="0.85"
        stroke="#133478"
        strokeWidth="2"
      />
      <circle cx="37" cy="27" r="5" fill="#FFFFFF" stroke="#133478" strokeWidth="2.2" />
      <path
        d="M20 34 L12 36 L18 42 M30 44 L28 52 L22 46"
        fill="#D3E2FA"
        stroke="#133478"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M17 47 L9 55 M21 51 L15 57 M13 43 L7 49"
        stroke="#4F9B27"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PencilPaperPlaneDoodle({ className = 'h-10 w-10', ...props }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M56 12 L10 28 L27 35 L33 50 L56 12 Z"
        fill="#E8F0FC"
        stroke="#133478"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M56 12 L27 35" stroke="#133478" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M18 44 Q12 50 8 54"
        stroke="#4F9B27"
        strokeWidth="2.2"
        strokeDasharray="3 4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PencilLightbulbDoodle({ className = 'h-10 w-10', ...props }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M32 14 C23 14 17 20 17 28 C17 34 21 38 24 42 L24 47 L40 47 L40 42 C43 38 47 34 47 28 C47 20 41 14 32 14 Z"
        fill="#ECF7E6"
        stroke="#133478"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M27 31 C27 27 30 25 32 25 C34 25 37 27 37 31 C37 34 32 36 32 41"
        stroke="#4F9B27"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M26 51 H38 M28 55 H36" stroke="#133478" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M32 6 V10 M14 16 L17 19 M50 16 L47 19 M8 30 H12 M52 30 H56"
        stroke="#4F9B27"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PencilTargetDoodle({ className = 'h-10 w-10', ...props }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true" {...props}>
      <circle cx="30" cy="34" r="18" fill="#FFFFFF" stroke="#133478" strokeWidth="2.4" />
      <circle cx="30" cy="34" r="12" fill="#E8F5DF" stroke="#4F9B27" strokeWidth="2.4" />
      <circle cx="30" cy="34" r="5" fill="#4F9B27" stroke="#133478" strokeWidth="2" />
      <path
        d="M31 33 L52 12 M44 12 H52 V20"
        stroke="#133478"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PencilNotebookDoodle({ className = 'h-10 w-10', ...props }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true" {...props}>
      <rect
        x="14"
        y="12"
        width="30"
        height="40"
        rx="4"
        fill="#FFFFFF"
        stroke="#133478"
        strokeWidth="2.4"
      />
      <path
        d="M21 22 H37 M21 30 H37 M21 38 H32"
        stroke="#133478"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M42 46 L54 22 L58 24 L46 48 Z"
        fill="#55A630"
        stroke="#133478"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PencilLaptopDoodle({ className = 'h-10 w-10', ...props }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true" {...props}>
      <rect
        x="14"
        y="14"
        width="36"
        height="24"
        rx="3"
        fill="#E8F0FC"
        stroke="#133478"
        strokeWidth="2.4"
      />
      <rect x="19" y="19" width="26" height="14" rx="1.5" fill="#FFFFFF" stroke="#4F9B27" strokeWidth="1.8" />
      <path
        d="M8 42 H56 L51 50 H13 L8 42 Z"
        fill="#FFFFFF"
        stroke="#133478"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PencilBrushUnderline({ className = 'h-3 w-32', ...props }: DoodleProps) {
  return (
    <svg viewBox="0 0 200 14" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M4 9 C48 4 132 3 196 8"
        stroke="#4F9B27"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M12 12 C72 9 144 8 188 11"
        stroke="#133478"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
    </svg>
  );
}

