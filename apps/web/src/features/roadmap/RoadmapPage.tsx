import {
  DAILY_CODING_PLATFORMS,
  type CourseEnrolment,
  type CourseRecord,
  type DailyCodingPlatform,
  type DailyCodingRoutineState,
  type LearnerProfile,
  type RoadmapItemStatus,
  type RoadmapRecord,
  type SpecializationSyllabus,
} from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import {
  ActivityHeatmapCard,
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
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { buildTodayStudyPlan, formatMinutesLabel } from './dailyStudySession.js';

export function RoadmapPage() {
  const { accessToken, user } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isDefaultSixHourAccount = user?.email?.toLowerCase() === 'mohith.m2025cse@sec.ac.in';
  const [activeTab, setActiveTab] = useState<'course_plan' | 'coding_challenges'>('course_plan');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [dailyHours, setDailyHours] = useState(isDefaultSixHourAccount ? '6' : '3');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Daily Problem Solves Routine state
  const [solvePlatform, setSolvePlatform] = useState<DailyCodingPlatform>('LeetCode');
  const [problemTitle, setProblemTitle] = useState('');
  const [solveDifficulty, setSolveDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [codingNotice, setCodingNotice] = useState<string | null>(null);
  const [connectCodingPlatform, setConnectCodingPlatform] = useState<DailyCodingPlatform | null>(
    null,
  );
  const [codingHandleInput, setCodingHandleInput] = useState('');
  const [codingTokenInput, setCodingTokenInput] = useState('');

  const profileQuery = useQuery({
    queryKey: ['learners', 'me', 'profile', user?.id],
    queryFn: () =>
      apiRequest<{ profile: LearnerProfile | null }>('/learners/me/profile', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const enrolledSpecId = profileQuery.data?.profile?.specializationId ?? null;

  const syllabusQuery = useQuery({
    queryKey: ['catalog', 'syllabus', enrolledSpecId],
    queryFn: () =>
      apiRequest<{ syllabus: SpecializationSyllabus }>(
        `/catalog/specializations/${enrolledSpecId}/syllabus`,
      ),
    enabled: Boolean(enrolledSpecId),
  });

  const specProgressQuery = useQuery({
    queryKey: ['catalog', 'syllabus-progress', enrolledSpecId, user?.id],
    queryFn: () =>
      apiRequest<{ topicStatuses: Record<string, 'completed' | 'ongoing' | 'upcoming'> }>(
        `/catalog/specializations/${enrolledSpecId}/progress`,
        { accessToken },
      ),
    enabled: Boolean(enrolledSpecId && user && accessToken),
  });

  const enrolmentsQuery = useQuery({
    queryKey: ['catalog', 'enrolments', user?.id],
    queryFn: () =>
      apiRequest<{ enrolments: CourseEnrolment[] }>('/catalog/enrolments/me', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const coursesQuery = useQuery({
    queryKey: ['catalog', 'courses', 'roadmap-list'],
    queryFn: () => apiRequest<{ courses: CourseRecord[] }>('/catalog/courses'),
    enabled: Boolean(user && accessToken),
  });

  const roadmapsQuery = useQuery({
    queryKey: ['roadmaps', 'me', user?.id],
    queryFn: () =>
      apiRequest<{ active: RoadmapRecord | null; history: RoadmapRecord[] }>('/roadmaps/me', {
        accessToken,
      }),
    enabled: Boolean(user && accessToken),
  });

  const dailyCodingQuery = useQuery({
    queryKey: ['achievements', 'daily-coding', user?.id],
    queryFn: () =>
      apiRequest<{ routine: DailyCodingRoutineState }>('/achievements/daily-coding', {
        accessToken,
      }),
    enabled: Boolean(user && accessToken),
  });

  const enrolledOptions: Array<{ id: string; title: string; kind: string }> = [];
  if (syllabusQuery.data?.syllabus) {
    enrolledOptions.push({
      id: syllabusQuery.data.syllabus.specializationId,
      title: syllabusQuery.data.syllabus.name,
      kind: 'CS Specialization',
    });
  }
  const enrolledCourseIds = new Set(
    (enrolmentsQuery.data?.enrolments ?? []).map((e) => e.courseId),
  );
  for (const c of coursesQuery.data?.courses ?? []) {
    if (enrolledCourseIds.has(c.id)) {
      enrolledOptions.push({ id: c.id, title: c.title, kind: 'Course' });
    }
  }

  // Default-select the first enrolled course and default 6 hrs for mohith.m2025cse@sec.ac.in
  useEffect(() => {
    if (selectedCourseIds.length === 0 && enrolledOptions.length > 0) {
      setSelectedCourseIds([enrolledOptions[0]!.id]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrolledOptions.length]);

  useEffect(() => {
    if (isDefaultSixHourAccount) {
      setDailyHours('6');
    }
  }, [isDefaultSixHourAccount]);

  const parsedDailyHours = Number(dailyHours) || 0;
  const requiredMinHours = Math.max(3, selectedCourseIds.length * 3);
  const isHoursInsufficient =
    parsedDailyHours < 3 || (selectedCourseIds.length > 0 && parsedDailyHours < requiredMinHours);

  const todayStudyBlocks = !isHoursInsufficient
    ? buildTodayStudyPlan({
        totalDailyHours: parsedDailyHours,
        syllabus: syllabusQuery.data?.syllabus ?? null,
        topicStatuses: specProgressQuery.data?.topicStatuses ?? {},
        fallbackCourseTitle: enrolledOptions[0]?.title,
      })
    : [];

  function toggleCourseSelection(id: string) {
    setSelectedCourseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    if (!accessToken) {
      setError('Please sign in to generate your daily routine.');
      return;
    }
    if (selectedCourseIds.length === 0) {
      setError('Please select at least one enrolled course.');
      return;
    }
    if (isHoursInsufficient) {
      setError(
        `Daily learning hours (${parsedDailyHours} hrs) are not sufficient for ${selectedCourseIds.length} selected courses. Minimum 3 hours per course (${requiredMinHours} hrs) is required.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ roadmap: RoadmapRecord }>('/roadmaps/generate', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          courseIds: selectedCourseIds,
          dailyHours: parsedDailyHours,
        }),
      });
      setNotice(
        `Generated Daily Routine v${res.roadmap.version} (${parsedDailyHours} hrs/day, prior completed progress preserved).`,
      );
      await queryClient.invalidateQueries({ queryKey: ['roadmaps', 'me'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate daily routine');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleItemStatus(roadmapId: string, itemId: string, status: RoadmapItemStatus) {
    setNotice(null);
    setError(null);
    if (!accessToken) return;
    try {
      await apiRequest(`/roadmaps/${roadmapId}/items/${itemId}`, {
        method: 'PATCH',
        accessToken,
        body: JSON.stringify({ status }),
      });
      await queryClient.invalidateQueries({ queryKey: ['roadmaps', 'me'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cannot update daily routine item');
    }
  }

  async function handleLogSolve(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !problemTitle.trim()) return;
    setCodingNotice(null);
    await apiRequest('/achievements/daily-coding', {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({
        logSolve: {
          platform: solvePlatform,
          problemTitle: problemTitle.trim(),
          difficulty: solveDifficulty,
        },
      }),
    });
    setProblemTitle('');
    setCodingNotice(`Logged solved problem on ${solvePlatform}.`);
    await queryClient.invalidateQueries({ queryKey: ['achievements', 'daily-coding'] });
  }

  async function handleUpdateTarget(platform: DailyCodingPlatform, delta: number) {
    if (!accessToken || !dailyCodingQuery.data?.routine) return;
    const updatedTargets = dailyCodingQuery.data.routine.targets.map((t) =>
      t.platform === platform
        ? { ...t, dailyTargetCount: Math.max(1, Math.min(20, t.dailyTargetCount + delta)) }
        : t,
    );
    await apiRequest('/achievements/daily-coding', {
      method: 'PUT',
      accessToken,
      body: JSON.stringify({ targets: updatedTargets }),
    });
    await queryClient.invalidateQueries({ queryKey: ['achievements', 'daily-coding'] });
  }

  async function handleConnectCodingPlatform() {
    if (!accessToken || !connectCodingPlatform || !codingHandleInput.trim()) return;
    setCodingNotice(null);
    setError(null);
    try {
      await apiRequest('/achievements/daily-coding/platforms/connect', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          platform: connectCodingPlatform,
          usernameOrHandle: codingHandleInput.trim(),
          credentialToken: codingTokenInput.trim() || undefined,
        }),
      });
      setCodingNotice(`Included ${connectCodingPlatform} for daily coding sync.`);
      setConnectCodingPlatform(null);
      setCodingHandleInput('');
      setCodingTokenInput('');
      await queryClient.invalidateQueries({ queryKey: ['achievements', 'daily-coding'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to connect platform');
    }
  }

  async function handleSyncCodingPlatform(platform: DailyCodingPlatform) {
    if (!accessToken) return;
    setCodingNotice(null);
    setError(null);
    try {
      await apiRequest(`/achievements/daily-coding/platforms/${platform}/sync`, {
        method: 'POST',
        accessToken,
      });
      setCodingNotice(`Synced daily solves status from ${platform}.`);
      await queryClient.invalidateQueries({ queryKey: ['achievements', 'daily-coding'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sync failed');
    }
  }

  const active = roadmapsQuery.data?.active ?? null;
  const routine = dailyCodingQuery.data?.routine ?? null;

  const courseActivityDates = (roadmapsQuery.data?.history ?? []).flatMap((rm) =>
    rm.items
      .filter((item) => item.status === 'completed')
      .map((item) => item.completedAt ?? rm.updatedAt),
  );
  const codingActivityDates = (routine?.todayLog ?? []).map((entry) => entry.solvedAt);

  return (
    <PageSection
      title="Daily Goals & Routines"
      description="Build your daily study schedule from enrolled courses (minimum 3 hours/day per course) and track your daily coding problem-solving routine."
      stageTag="Step 10"
    >
      {!user && (
        <Alert tone="warning" title="Sign in to manage your daily routine">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          and enroll in a course on{' '}
          <Link to="/explore" className="font-semibold underline">
            Explore
          </Link>{' '}
          to create your daily study routine.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <div
        role="tablist"
        aria-label="Daily Goals and Routines sections"
        className="flex flex-wrap gap-2 rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-2"
      >
        {(
          [
            { id: 'course_plan', label: 'Course Daily Plan' },
            { id: 'coding_challenges', label: 'Coding Challenges' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <Button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              size="sm"
              variant={isActive ? 'primary' : 'outline'}
              onClick={() => setActiveTab(tab.id)}
              className={
                isActive
                  ? '!bg-[linear-gradient(135deg,#2E1065_0%,#7E22CE_32%,#DB2777_68%,#F59E0B_100%)] !text-white !border-fuchsia-200/75 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] shadow-[0_0_20px_rgba(219,39,119,0.65),0_0_32px_rgba(168,85,247,0.45),0_4px_14px_rgba(245,158,11,0.35)] hover:brightness-110'
                  : '!bg-[linear-gradient(135deg,#FAF5FF_0%,#FDF2F8_55%,#FFFBEB_100%)] !text-[#581C87] !border-fuchsia-300/80 shadow-[0_0_14px_rgba(192,38,211,0.32),0_0_24px_rgba(245,158,11,0.2)] hover:!bg-[linear-gradient(135deg,#F3E8FF_0%,#FCE7F3_55%,#FEF3C7_100%)] hover:shadow-[0_0_22px_rgba(219,39,119,0.5),0_0_30px_rgba(168,85,247,0.35)]'
              }
            >
              {tab.label}
            </Button>
          );
        })}
      </div>

      {activeTab === 'course_plan' && (
        <>
          <ActivityHeatmapCard unitLabel="course tasks completed" dates={courseActivityDates} />
          <Card>
            <CardHeader>
              <CardTitle>Generate Course Daily Routine</CardTitle>
              <CardDescription>
                Select from your enrolled courses only. Each selected course requires at least{' '}
                <strong>3 hours/day</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {enrolledOptions.length === 0 ? (
                <p className="text-sm text-[#5E6562]">
                  No enrolled courses found yet. Visit{' '}
                  <Link to="/explore" className="font-semibold text-[#C26945] underline">
                    Explore
                  </Link>{' '}
                  to enroll in a Computer Science specialization first.
                </p>
              ) : (
                <form className="space-y-4" onSubmit={handleGenerate}>
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5E6562]">
                      Enrolled Courses ({selectedCourseIds.length} selected)
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {enrolledOptions.map((opt) => {
                        const checked = selectedCourseIds.includes(opt.id);
                        return (
                          <label
                            key={opt.id}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
                              checked
                                ? 'border-[#C26945] bg-[#FBF6EE] font-semibold text-[#3B261D]'
                                : 'border-[#DFDDD7] bg-white text-[#5E6562]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCourseSelection(opt.id)}
                              />
                              <span>{opt.title}</span>
                            </span>
                            <Badge tone="neutral">{opt.kind}</Badge>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Daily Learning Hours (min 3 hrs/day)"
                      type="number"
                      min={3}
                      max={24}
                      step="0.5"
                      value={dailyHours}
                      onChange={(e) => setDailyHours(e.target.value)}
                      required
                    />
                    <div className="flex items-end pb-2 text-xs text-[#5E6562]">
                      Minimum required for {selectedCourseIds.length} course(s):{' '}
                      <strong className="ml-1 text-[#1E2422]">{requiredMinHours} hrs/day</strong>
                    </div>
                  </div>

                  {isHoursInsufficient && (
                    <Alert tone="error" title="Learning Hours Not Sufficient">
                      Your daily learning hours ({parsedDailyHours} hrs) are not sufficient for{' '}
                      {selectedCourseIds.length} selected courses. Minimum 3 hours per course (
                      {requiredMinHours} hrs/day) is required. Increase daily hours or uncheck a
                      course.
                    </Alert>
                  )}

                  <Button
                    type="submit"
                    disabled={submitting || selectedCourseIds.length === 0 || isHoursInsufficient}
                  >
                    {submitting ? 'Generating Routine...' : 'Generate Daily Routine'}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          {todayStudyBlocks.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Today&apos;s {parsedDailyHours}-Hour Study Session Plan</CardTitle>
                    <CardDescription>
                      Sequential plan from your Course Journey: Teaching Topic (with YouTube &amp;
                      websites) &rarr; Assessment Test &rarr; Coding Challenge
                      {parsedDailyHours > 3 ? ' → Brain Game Break' : ''}.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">
                      {parsedDailyHours} hrs ({Math.round(parsedDailyHours * 60)} min)
                    </Badge>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        navigate(
                          `/guided-learning/${encodeURIComponent(
                            selectedCourseIds[0] ?? 'cs-mern-fullstack',
                          )}`,
                        )
                      }
                    >
                      Start Guided Learning
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {todayStudyBlocks.map((block, blockIdx) => (
                  <div
                    key={`${block.topicId}-${blockIdx}`}
                    className="rounded-2xl border border-[#DFD2C3] bg-[#FAF9F6] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE8E2] pb-2.5">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9A4B2C]">
                          Topic {blockIdx + 1} &middot; {block.levelLabel}
                        </p>
                        <h3 className="text-sm font-bold text-[#1E2422]">{block.topicTitle}</h3>
                      </div>
                      <Badge tone="success">{formatMinutesLabel(block.totalMinutes)}</Badge>
                    </div>

                    <div className="space-y-2.5">
                      {block.steps.map((step, stepIdx) => (
                        <div
                          key={step.id}
                          className="rounded-xl border border-[#E5D9CA] bg-white p-3.5 space-y-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#1E2422]">
                              {stepIdx + 1}. {step.title}
                            </span>
                            <Badge
                              tone={
                                step.kind === 'teaching'
                                  ? 'brand'
                                  : step.kind === 'assessment'
                                    ? 'warning'
                                    : step.kind === 'brain_game'
                                      ? 'success'
                                      : 'neutral'
                              }
                            >
                              {formatMinutesLabel(step.minutes)}
                            </Badge>
                          </div>
                          <p className="text-[#5E6562]">{step.detail}</p>

                          {step.kind === 'teaching' &&
                            step.youtubeVideos &&
                            step.youtubeVideos.length > 0 && (
                              <div className="space-y-1.5 pt-1">
                                <p className="text-[11px] font-bold uppercase tracking-wide text-[#3B261D]">
                                  YouTube Video Resources
                                </p>
                                <div className="space-y-1.5">
                                  {step.youtubeVideos.map((yt) => (
                                    <div
                                      key={yt.url}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EAE8E2] bg-[#FAF9F6] p-2"
                                    >
                                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                        <a
                                          href={yt.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="relative block h-10 w-16 shrink-0 overflow-hidden rounded bg-[#1E140E]"
                                        >
                                          {yt.kind === 'video' && yt.thumbnailUrl ? (
                                            <img
                                              src={yt.thumbnailUrl}
                                              alt={yt.title}
                                              className="h-full w-full object-cover"
                                              loading="lazy"
                                            />
                                          ) : (
                                            <div className="h-full w-full bg-gradient-to-br from-[#2B1D16] to-[#140E0B]" />
                                          )}
                                          <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                                            <svg
                                              viewBox="0 0 24 24"
                                              className="h-4 w-4 text-[#FF0000]"
                                              fill="currentColor"
                                              aria-hidden="true"
                                            >
                                              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                                            </svg>
                                          </span>
                                        </a>
                                        <div className="min-w-0">
                                          <p className="truncate font-semibold text-[#1E2422]">
                                            {yt.title}
                                          </p>
                                          <p className="text-[11px] text-[#7A6A5E]">
                                            {yt.channelOrSource}
                                          </p>
                                        </div>
                                      </div>
                                      <a
                                        href={yt.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="rounded-full border border-[#DFD2C3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#9A4B2C] hover:border-[#C26945]"
                                      >
                                        {yt.kind === 'video' ? 'Watch ↗' : 'Discover ↗'}
                                      </a>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                          {step.kind === 'teaching' &&
                            step.websites &&
                            step.websites.length > 0 && (
                              <div className="space-y-1.5 pt-1">
                                <p className="text-[11px] font-bold uppercase tracking-wide text-[#3B261D]">
                                  Website References
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {step.websites.map((site) => (
                                    <a
                                      key={site.url}
                                      href={site.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center rounded-full border border-[#DFD2C3] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#9A4B2C] hover:border-[#C26945]"
                                    >
                                      {site.title} ({site.websiteName}) ↗
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}

                          {step.kind === 'assessment' && (
                            <div>
                              <Link
                                to="/lesson-workspace"
                                className="inline-flex items-center rounded-full border border-[#DFD2C3] bg-[#FAF9F6] px-3 py-1 text-[11px] font-semibold text-[#3B261D] hover:border-[#C26945]"
                              >
                                Open Assessment &amp; Workspace
                              </Link>
                            </div>
                          )}

                          {step.kind === 'coding_challenge' && step.platforms && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {step.platforms.map((p) => (
                                <Badge key={p} tone="neutral">
                                  {p}
                                </Badge>
                              ))}
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setActiveTab('coding_challenges')}
                              >
                                Log Coding Challenge
                              </Button>
                            </div>
                          )}

                          {step.kind === 'brain_game' && step.game && (
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge tone="brand">{step.game.category}</Badge>
                              <a
                                href={step.game.playUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="tactile-pill-mint inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold"
                              >
                                Play {step.game.name} ↗
                              </a>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {active && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>
                      Active Daily Routine (v{active.version}) &mdash; {active.goal}
                    </CardTitle>
                    <CardDescription>
                      Pace: {active.dailyHours ?? Math.max(3, Math.round(active.weeklyHours / 7))}{' '}
                      hrs/day &middot; {active.items.length} scheduled items
                    </CardDescription>
                  </div>
                  <Badge tone="brand">
                    {active.items.filter((i) => i.status === 'completed').length} /{' '}
                    {active.items.length} Completed
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3">
                  {active.items.map((item) => {
                    const prereqsMet = item.prerequisiteIds.every(
                      (pid) => active.items.find((x) => x.id === pid)?.status === 'completed',
                    );
                    return (
                      <li
                        key={item.id}
                        className="flex flex-col gap-2 rounded-xl border border-[#DFDDD7] p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#1E2422]">{item.title}</span>
                            <Badge
                              tone={
                                item.status === 'completed'
                                  ? 'success'
                                  : item.status === 'in_progress'
                                    ? 'brand'
                                    : 'neutral'
                              }
                            >
                              {item.status.replace('_', ' ')}
                            </Badge>
                            <Badge tone="neutral">{item.estimatedHours}h</Badge>
                          </div>
                          <p className="text-xs text-[#5E6562]">{item.rationale}</p>
                          <p className="text-xs text-[#7A6155]">
                            Target day: {new Date(item.dueDate).toLocaleDateString()}
                            {item.prerequisiteIds.length > 0 && !prereqsMet
                              ? ' • Prerequisites pending'
                              : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {item.status !== 'completed' && (
                            <Button
                              size="sm"
                              disabled={!prereqsMet}
                              onClick={() => handleItemStatus(active.id, item.id, 'completed')}
                            >
                              Mark Complete
                            </Button>
                          )}
                          {item.status === 'pending' && prereqsMet && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                void handleItemStatus(active.id, item.id, 'in_progress');
                                if (active.courseId) {
                                  navigate(
                                    `/guided-learning/${encodeURIComponent(active.courseId)}`,
                                  );
                                }
                              }}
                            >
                              Start
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Separate Daily Problem Solves Routine */}
      {activeTab === 'coding_challenges' && (
        <>
          <ActivityHeatmapCard unitLabel="submissions" dates={codingActivityDates} />
          <Card>
            <CardHeader>
              <CardTitle>Daily Problem Solves Routine (Coding Challenges)</CardTitle>
              <CardDescription>
                Separate daily problem-solving targets and activity log for CodeChef, LeetCode, and
                HackerRank.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {codingNotice && <Alert tone="success">{codingNotice}</Alert>}

              <div className="grid gap-3 md:grid-cols-3">
                {(
                  routine?.platformConnections ??
                  DAILY_CODING_PLATFORMS.map((platform) => ({
                    platform,
                    included: false,
                    usernameOrHandle: null,
                    hasCredentials: false,
                    syncStatus: 'not_included' as const,
                    lastSyncedAt: null,
                    syncNote: `Provide your ${platform} handle or API/login credentials to include and sync daily solves.`,
                  }))
                ).map((conn) => (
                  <div
                    key={conn.platform}
                    className="rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#3B261D]">{conn.platform}</span>
                      <Badge tone={conn.included ? 'success' : 'warning'}>
                        {conn.included ? 'Included' : 'Not Included'}
                      </Badge>
                    </div>
                    <p className="text-[#5E6562]">{conn.syncNote}</p>
                    {conn.usernameOrHandle && (
                      <p className="text-[#1E2422]">
                        Handle: <strong>{conn.usernameOrHandle}</strong>
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setConnectCodingPlatform(conn.platform);
                          setCodingHandleInput(conn.usernameOrHandle ?? '');
                          setCodingTokenInput('');
                        }}
                      >
                        {conn.included ? 'Update Credentials' : `Include ${conn.platform}`}
                      </Button>
                      {conn.included && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSyncCodingPlatform(conn.platform)}
                        >
                          Sync Now
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {connectCodingPlatform && (
                <div className="rounded-2xl border border-[#C26945] bg-[#FBF6EE] p-4 space-y-3">
                  <p className="text-sm font-bold text-[#3B261D]">
                    Include {connectCodingPlatform} — Enter Platform Details
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label={`${connectCodingPlatform} Username / Profile Handle`}
                      placeholder="e.g. mohith_dev"
                      value={codingHandleInput}
                      onChange={(e) => setCodingHandleInput(e.target.value)}
                    />
                    <Input
                      label="API Token / Login Credential (Optional)"
                      type="password"
                      placeholder="Stored hashed, never shown in plaintext"
                      value={codingTokenInput}
                      onChange={(e) => setCodingTokenInput(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={!codingHandleInput.trim()}
                      onClick={handleConnectCodingPlatform}
                    >
                      Save &amp; Include {connectCodingPlatform}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConnectCodingPlatform(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-3">
                {(
                  routine?.targets ??
                  DAILY_CODING_PLATFORMS.map((platform) => ({
                    platform,
                    dailyTargetCount: 2,
                    solvedTodayCount: 0,
                    topicFocus: 'DSA & Problem Solving',
                  }))
                ).map((target) => (
                  <div
                    key={target.platform}
                    className="rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#3B261D]">{target.platform}</span>
                      <Badge
                        tone={
                          target.solvedTodayCount >= target.dailyTargetCount ? 'success' : 'warning'
                        }
                      >
                        {target.solvedTodayCount} / {target.dailyTargetCount} today
                      </Badge>
                    </div>
                    <p className="text-xs text-[#5E6562]">Focus: {target.topicFocus}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUpdateTarget(target.platform, -1)}
                      >
                        -1 Target
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleUpdateTarget(target.platform, 1)}
                      >
                        +1 Target
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                className="grid gap-3 rounded-2xl border border-[#EAE8E2] bg-white p-4 sm:grid-cols-4"
                onSubmit={handleLogSolve}
              >
                <Select
                  label="Platform"
                  value={solvePlatform}
                  onChange={(e) => setSolvePlatform(e.target.value as DailyCodingPlatform)}
                  options={DAILY_CODING_PLATFORMS.map((p) => ({ value: p, label: p }))}
                />
                <Input
                  label="Problem Title"
                  placeholder="e.g. Two Sum"
                  value={problemTitle}
                  onChange={(e) => setProblemTitle(e.target.value)}
                  required
                />
                <Select
                  label="Difficulty"
                  value={solveDifficulty}
                  onChange={(e) => setSolveDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                  options={[
                    { value: 'easy', label: 'Easy' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'hard', label: 'Hard' },
                  ]}
                />
                <div className="flex items-end">
                  <Button type="submit" size="sm">
                    Log Solved Problem
                  </Button>
                </div>
              </form>

              {routine && routine.todayLog.length > 0 && (
                <div className="space-y-1.5 text-xs">
                  <p className="font-semibold text-[#3B261D]">Today&apos;s Solved Problems</p>
                  {routine.todayLog.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE8E2] bg-white px-3 py-2"
                    >
                      <span className="font-medium text-[#1E2422]">
                        {item.problemTitle} ({item.platform})
                      </span>
                      <Badge tone="success">{item.difficulty}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </PageSection>
  );
}
