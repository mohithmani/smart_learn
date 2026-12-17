import type { PropsWithChildren } from 'react';
import { Badge } from '../ui/index.js';

interface PageSectionProps extends PropsWithChildren {
  title: string;
  description: string;
  stageTag?: string;
}

export function PageSection({ title, description, stageTag, children }: PageSectionProps) {
  return (
    <section aria-labelledby="page-heading" className="space-y-6">
      <div className="tactile-surface flex flex-wrap items-start justify-between gap-3 rounded-[22px] px-6 py-5">
        <div>
          <h1 id="page-heading" className="text-2xl font-bold tracking-tight text-[#1F2024]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[#63656B]">{description}</p>
        </div>
        {stageTag && <Badge tone="brand">{stageTag}</Badge>}
      </div>
      {children}
    </section>
  );
}
