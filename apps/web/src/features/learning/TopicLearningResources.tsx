import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button } from '../../components/ui/index.js';
import type { TopicLearningResources as TopicLearningResourcesData } from './topicResources.data.js';

function extractYouTubeVideoId(url: string): string | null {
  const match = /[?&]v=([a-zA-Z0-9_-]{6,})/.exec(url);
  return match?.[1] ?? null;
}

export function TopicLearningResources({ resources }: { resources: TopicLearningResourcesData }) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'docs' | 'youtube'>('docs');
  const totalCount = resources.documentation.length + resources.youtube.length;

  return (
    <div className="mt-2.5 w-full border-t border-[#EAE8E2] pt-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant={open ? 'secondary' : 'outline'}
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? 'Hide Learning Resources' : `Learning Resources (${totalCount})`}
        </Button>
      </div>

      {open && (
        <div className="mt-3 space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-3.5">
          <div
            role="tablist"
            aria-label="Topic learning resource categories"
            className="flex flex-wrap gap-2"
          >
            <Button
              type="button"
              role="tab"
              aria-selected={activeTab === 'docs'}
              size="sm"
              variant={activeTab === 'docs' ? 'primary' : 'outline'}
              onClick={() => setActiveTab('docs')}
            >
              Documentation &amp; Websites ({resources.documentation.length})
            </Button>
            <Button
              type="button"
              role="tab"
              aria-selected={activeTab === 'youtube'}
              size="sm"
              variant={activeTab === 'youtube' ? 'primary' : 'outline'}
              onClick={() => setActiveTab('youtube')}
            >
              Recommended YouTube Videos ({resources.youtube.length})
            </Button>
          </div>

          {activeTab === 'docs' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {resources.documentation.map((doc) => (
                <div
                  key={`${doc.title}-${doc.url}`}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E5D9CA] bg-[#FAF9F6] p-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <p className="font-bold text-[#1E2422]">{doc.title}</p>
                      <Badge tone="neutral">{doc.websiteName}</Badge>
                    </div>
                    <p className="text-[#5E6562]">{doc.description}</p>
                  </div>
                  <div>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center rounded-full border border-[#DFD2C3] bg-white px-3 py-1 text-[11px] font-semibold text-[#9A4B2C] hover:border-[#C26945]"
                    >
                      Open Resource ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'youtube' && (
            <div className="space-y-2.5">
              {resources.youtube.map((yt) => {
                const extractedVideoId = yt.kind === 'video' ? extractYouTubeVideoId(yt.url) : null;
                return (
                  <div
                    key={yt.url}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5D9CA] bg-[#FAF9F6] p-3 text-xs"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {extractedVideoId ? (
                        <Link
                          to={`/videos/${encodeURIComponent(extractedVideoId)}?title=${encodeURIComponent(yt.title)}&channel=${encodeURIComponent(yt.channelOrSource)}`}
                          className="group relative block h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-[#DFD2C3] bg-[#1E140E]"
                          title={`Watch ${yt.title} in Focusly`}
                        >
                          {yt.thumbnailUrl ? (
                            <img
                              src={yt.thumbnailUrl}
                              alt={yt.title}
                              className="h-full w-full object-cover transition group-hover:scale-105"
                              loading="lazy"
                            />
                          ) : (
                            <div className="h-full w-full bg-gradient-to-br from-[#2B1D16] to-[#140E0B]" />
                          )}
                          <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                            <svg
                              viewBox="0 0 24 24"
                              className="h-5 w-5 text-[#FF0000] drop-shadow"
                              fill="currentColor"
                              aria-label="YouTube"
                            >
                              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                            </svg>
                          </span>
                        </Link>
                      ) : (
                        <a
                          href={yt.url}
                          target="_blank"
                          rel="noreferrer"
                          className="group relative block h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-[#DFD2C3] bg-[#1E140E]"
                          title={yt.title}
                        >
                          <div className="h-full w-full bg-gradient-to-br from-[#2B1D16] to-[#140E0B]" />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                            <svg
                              viewBox="0 0 24 24"
                              className="h-5 w-5 text-[#FF0000] drop-shadow"
                              fill="currentColor"
                              aria-label="YouTube"
                            >
                              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                            </svg>
                          </span>
                        </a>
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-bold text-[#1E2422]">{yt.title}</p>
                          <Badge tone={yt.kind === 'video' ? 'brand' : 'neutral'}>
                            {yt.kind === 'video' ? yt.channelOrSource : 'YouTube Topic Search'}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-[#5E6562]">{yt.description}</p>
                      </div>
                    </div>
                    {extractedVideoId ? (
                      <Link
                        to={`/videos/${encodeURIComponent(extractedVideoId)}?title=${encodeURIComponent(yt.title)}&channel=${encodeURIComponent(yt.channelOrSource)}`}
                        className="tactile-pill-mint shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold"
                      >
                        Watch with AI Tutor
                      </Link>
                    ) : (
                      <a
                        href={yt.url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C3] bg-white px-3 py-1 text-[11px] font-semibold text-[#9A4B2C] hover:border-[#C26945]"
                      >
                        Discover Videos on YouTube ↗
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
