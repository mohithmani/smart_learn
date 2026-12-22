import type { PropsWithChildren } from 'react';
import { Badge, PencilBrushUnderline } from '../ui/index.js';

interface PageSectionProps extends PropsWithChildren {
  title: string;
  description: string;
  stageTag?: string;
}

export function PageSection({ title, description, stageTag, children }: PageSectionProps) {
  return (
    <section aria-labelledby="page-heading" className="space-y-6">
      <div className="tactile-surface sketch-hatch-navy flex flex-wrap items-start justify-between gap-3 rounded-[20px] px-6 py-5">
        <div>
          <h1
            id="page-heading"
            className="font-sketch text-2xl font-bold tracking-wide text-[#1D3F8B] sm:text-3xl"
          >
            {title}
          </h1>
          <PencilBrushUnderline className="mt-1 h-2.5 w-36" />
          <p className="mt-2 text-sm text-[#4E5F80]">{description}</p>
        </div>
        {stageTag && <Badge tone="success">{stageTag}</Badge>}
      </div>
      {children}
    </section>
  );
}
