import type { PostLessonDashboardSummary } from '@focusly/shared';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Layers, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import { RemedialLearningPanel } from '../lessons/RemedialLearningPanel.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../../components/ui/index.js';
import { apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { usePreferencesStore } from '../../lib/preferencesStore.js';

export function DashboardPage() {
  const { accessToken, user } = useAuthStore();
  const { lowBandwidthMode, captionsEnabled, previewRole } = usePreferencesStore();
  const [sampleGoal, setSampleGoal] = useState('Build full-stack & AI engineering skills');
  const [activeTab, setActiveTab] = useState<'overview' | 'assessments' | 'controls'>('overview');

  const postLessonQuery = useQuery({
    queryKey: ['post-lesson-dashboard', user?.id],
    queryFn: () =>
      apiRequest<{ dashboard: PostLessonDashboardSummary }>('/assessments/post-lesson/history/me', {
        accessToken,
      }),
    enabled: Boolean(user && accessToken),
  });

  const postLesson = postLessonQuery.data?.dashboard;
  const heroMetric = postLesson ? `${postLesson.overallAveragePercentage}%` : '42%';
  const heroDelta = postLesson ? `+${postLesson.totalAssessments} Runs` : '+21% Delta';

  return (
    <PageSection
      title="Dashboard"
      description="All your learning workflows, mastery metrics, and personalized roadmaps in one 3D tactile workspace."
      stageTag="3D Neumorphic UI"
    >
      {/* Hero 3D Neumorphic Metric & Action Panel (matching reference Executions card) */}
      <motion.div
        initial={lowBandwidthMode ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <Card>
          <CardContent className="flex flex-col justify-between gap-6 py-6 lg:flex-row lg:items-center">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#63656B]">
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span>Mastery &amp; Progress</span>
              </div>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-5xl font-light tracking-tight text-[#1F2024]">
                  {heroMetric}
                </span>
                <Badge tone="success">{heroDelta}</Badge>
              </div>
              <p className="max-w-xl text-sm text-[#484A4F]">
                Explore Computer Science specializations, complete your 3-level knowledge
                assessment, and follow a personalized daily roadmap.
              </p>
              <div className="pt-1">
                <Link
                  to="/course-journey"
                  className="tactile-pill-neutral inline-flex min-h-[38px] items-center gap-2 rounded-2xl px-4 py-1.5 text-sm font-semibold text-[#1F2024] transition-all hover:-translate-y-[1px] active:shadow-[inset_4px_4px_9px_rgba(88,90,96,0.42),inset_-4px_-4px_9px_rgba(255,255,255,0.72)]"
                >
                  <span>See Report</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/cs-specializations"
                className="tactile-pill-mint inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-all hover:-translate-y-[1px] hover:brightness-105 active:shadow-[inset_3px_3px_7px_rgba(15,40,120,0.55),inset_-2px_-2px_6px_rgba(255,255,255,0.2)]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Explore CS Specializations</span>
              </Link>
              <Link
                to="/assessments/three-level"
                className="tactile-pill-espresso inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-all hover:-translate-y-[1px] hover:brightness-110 active:shadow-[inset_3px_3px_7px_rgba(0,0,0,0.65),inset_-2px_-2px_6px_rgba(255,255,255,0.12)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Start 3-Level Assessment</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Layered Navigation Tabs (matching reference Workflows / Permissions / Executions bar) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-black/[0.08] pb-3">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'assessments', label: 'Assessments & Remedial' },
            { id: 'controls', label: 'Controls & Accessibility' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-2xl px-4 py-2 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#27282C] ${
              activeTab === tab.id ? 'neu-option-active font-semibold' : 'neu-option font-medium'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {(activeTab === 'overview' || activeTab === 'controls') && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="overflow-hidden">
            <div className="neu-tint-lavender mx-4 mt-4 rounded-2xl px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider">Experience</p>
              <h2 className="mt-0.5 text-base font-bold">Theme &amp; Accessibility</h2>
            </div>
            <CardContent className="space-y-2.5 text-sm text-[#3F4B5E]">
              <div className="flex items-center justify-between">
                <span>Color Theme</span>
                <Badge tone="brand">5-Color 3D Light</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Low-Bandwidth Mode</span>
                <Badge tone={lowBandwidthMode ? 'warning' : 'neutral'}>
                  {lowBandwidthMode ? 'Enabled' : 'Standard'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Video Captions</span>
                <Badge tone={captionsEnabled ? 'success' : 'neutral'}>
                  {captionsEnabled ? 'Enabled' : 'Off'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Navigation Role</span>
                <Badge tone="brand">{previewRole}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="neu-tint-mint mx-4 mt-4 rounded-2xl px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider">Methodology</p>
              <h2 className="mt-0.5 text-base font-bold">Central Learning Loop</h2>
            </div>
            <CardContent className="space-y-2 text-sm text-[#3F4B5E]">
              <p>
                Discover goals &rarr; assess knowledge &rarr; build a roadmap &rarr; learn &rarr;
                practise &rarr; update mastery &rarr; discover opportunities.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" variant="primary">
                  Primary Action
                </Button>
                <Button size="sm" variant="outline">
                  Secondary
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="neu-tint-peach mx-4 mt-4 rounded-2xl px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider">Preferences</p>
              <h2 className="mt-0.5 text-base font-bold">Accessible Form Controls</h2>
            </div>
            <CardContent className="space-y-3">
              <Input
                label="Sample Learning Goal"
                value={sampleGoal}
                onChange={(e) => setSampleGoal(e.target.value)}
                hint="Keyboard-navigable with explicit label & focus ring"
              />
              <Select
                label="Study Mode"
                defaultValue="stream"
                options={[
                  { value: 'stream', label: 'Stream-Led Pathway' },
                  { value: 'standalone', label: 'Standalone Course' },
                ]}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {postLesson && (activeTab === 'overview' || activeTab === 'assessments') && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Post-Lesson Assessment Performance</CardTitle>
                <CardDescription>
                  Automatic 30-question evaluations across Easy, Medium, and Hard levels
                </CardDescription>
              </div>
              <Badge tone="brand">
                Overall Avg: {postLesson.overallAveragePercentage}% ({postLesson.totalAssessments}{' '}
                completed)
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            {postLesson.latestScores ? (
              <>
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="neu-tint-mint rounded-2xl p-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.9),4px_5px_12px_rgba(148,163,184,0.24)]">
                    <p className="text-xs font-semibold">Latest Easy</p>
                    <p className="mt-1 text-lg font-bold">
                      {postLesson.latestScores.easyScore} / 10
                    </p>
                  </div>
                  <div className="neu-tint-sky rounded-2xl p-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.9),4px_5px_12px_rgba(148,163,184,0.24)]">
                    <p className="text-xs font-semibold">Latest Medium</p>
                    <p className="mt-1 text-lg font-bold">
                      {postLesson.latestScores.mediumScore} / 10
                    </p>
                  </div>
                  <div className="neu-tint-lavender rounded-2xl p-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.9),4px_5px_12px_rgba(148,163,184,0.24)]">
                    <p className="text-xs font-semibold">Latest Hard</p>
                    <p className="mt-1 text-lg font-bold">
                      {postLesson.latestScores.hardScore} / 10
                    </p>
                  </div>
                  <div className="neu-tint-amber rounded-2xl p-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.9),4px_5px_12px_rgba(148,163,184,0.24)]">
                    <p className="text-xs font-semibold">Total Time Taken</p>
                    <p className="mt-1 text-lg font-bold">{postLesson.totalTimeSeconds}s</p>
                  </div>
                </div>

                {postLesson.conceptPerformance.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {postLesson.conceptPerformance.map((cp) => (
                      <Badge
                        key={cp.concept}
                        tone={
                          cp.result === 'Mastered' || cp.result === 'Good Understanding'
                            ? 'success'
                            : cp.result === 'Needs More Practice'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {cp.concept}: {cp.result} ({cp.scorePercentage}%)
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="font-semibold text-[#1F2024]">Strengths</p>
                    <p className="mt-1 text-[#484A4F]">
                      {postLesson.strengths.length > 0
                        ? postLesson.strengths.join(', ')
                        : 'Keep building mastery across concepts.'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1F2024]">Weak Areas</p>
                    <p className="mt-1 text-[#484A4F]">
                      {postLesson.weakAreas.length > 0
                        ? postLesson.weakAreas.join(', ')
                        : 'No weak areas flagged.'}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-[#63656B]">
                Complete a lesson in{' '}
                <Link to="/lessons/les-java-oop" className="font-semibold text-[#1F2024] underline">
                  Java OOP Lesson Workspace
                </Link>{' '}
                to unlock automatic 30-question post-lesson assessments.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {(activeTab === 'overview' || activeTab === 'assessments') && <RemedialLearningPanel />}

      <Alert tone="info" title="Keyboard & Screen-Reader Ready">
        Use Tab to navigate controls, Enter or Space to activate buttons, and the Skip to main
        content link at the top of the page.
      </Alert>
    </PageSection>
  );
}
