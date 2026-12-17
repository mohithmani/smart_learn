import type {
  CourseEnrolment,
  CourseRecord,
  LearnerProfile,
  LearningTodoTask,
  MasteryRecord,
  RoadmapRecord,
  SpecializationSyllabus,
  StudentAdaptiveProfile,
} from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmTextModal,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

interface SpecProgressResponse {
  topicStatuses: Record<string, 'completed' | 'ongoing' | 'upcoming'>;
  roadmap?: RoadmapRecord | null;
  recommendedNext?: Array<{
    topicId: string;
    conceptId: string;
    title: string;
    estimatedHours: number;
    reason: string;
  }>;
}

function formatDurationSeconds(seconds: number): string {
  if (!seconds || seconds <= 0) return '0s';
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

function CourseUnderstandingPanel({
  courseTitle,
  studentId,
  goal,
  weeklyHours,
  roadmapVersion,
  adaptiveProfile,
  courseMastery,
  recommendedNext,
}: {
  courseTitle: string;
  studentId: string;
  goal: string;
  weeklyHours: number;
  roadmapVersion?: number;
  adaptiveProfile?: StudentAdaptiveProfile;
  courseMastery: MasteryRecord[];
  recommendedNext?: Array<{ topicId: string; title: string; reason: string }>;
}) {
  const conceptsMastered = adaptiveProfile?.conceptsMastered ?? [];
  const conceptsRequiringRevision = adaptiveProfile?.conceptsRequiringRevision ?? [];
  const previousScores = adaptiveProfile?.previousScores ?? [];
  const currentScorePercentage = adaptiveProfile?.currentScorePercentage ?? 0;
  const performanceImprovementDelta = adaptiveProfile?.performanceImprovementDelta ?? 0;
  const repeatedMistakes = adaptiveProfile?.repeatedMistakes ?? [];
  const attemptsEntries = Object.entries(adaptiveProfile?.attemptsByConcept ?? {});
  const timeEntries = Object.entries(adaptiveProfile?.timeByConceptSeconds ?? {});
  const workingLearningPreference =
    adaptiveProfile?.workingLearningPreference ?? 'Step-by-step with real-world analogies';

  return (
    <div className="space-y-4 border-t border-[#EAE8E2] pt-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-[#1E2422]">
          My Course Understanding &amp; Activity — {courseTitle}
        </p>
        <Badge tone="neutral">Student ID: {adaptiveProfile?.studentId ?? studentId}</Badge>
      </div>

      {/* Top Summary Metrics */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6155]">
            Current Score
          </p>
          <p className="mt-1 text-lg font-bold text-[#1E2422]">{currentScorePercentage}%</p>
        </div>
        <div className="rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6155]">
            Improvement Delta
          </p>
          <p className="mt-1 text-lg font-bold text-[#1E2422]">
            {performanceImprovementDelta >= 0 ? '+' : ''}
            {performanceImprovementDelta}%
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6155]">
            Weekly Study Target
          </p>
          <p className="mt-1 text-lg font-bold text-[#1E2422]">
            {weeklyHours} hrs/week
            {roadmapVersion ? (
              <span className="ml-1.5 text-xs font-normal text-[#5E6562]">
                (Roadmap v{roadmapVersion})
              </span>
            ) : null}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {/* Goal & Working Learning Preference */}
        <div className="space-y-2 rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#3B261D]">
            Learning Profile &amp; Goal
          </p>
          <div className="space-y-1.5 text-[#3F4643]">
            <p>
              <strong className="text-[#1E2422]">Goal:</strong> {goal}
            </p>
            <p>
              <strong className="text-[#1E2422]">Working Learning Preference:</strong>{' '}
              {workingLearningPreference}
            </p>
            <div>
              <strong className="text-[#1E2422]">Previous Scores:</strong>{' '}
              {previousScores.length === 0 ? (
                <span className="text-[#5E6562]">No previous scores recorded yet</span>
              ) : (
                <span className="mt-1 inline-flex flex-wrap gap-1.5">
                  {previousScores.map((score, idx) => (
                    <Badge key={`${score}-${idx}`} tone="neutral">
                      {score}%
                    </Badge>
                  ))}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Concept Mastery in This Course */}
        <div className="space-y-2 rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#3B261D]">
            Concept Mastery in This Course
          </p>
          {courseMastery.length === 0 ? (
            <p className="text-[#5E6562]">No concept assessments recorded yet for this course.</p>
          ) : (
            <ul className="space-y-1.5">
              {courseMastery.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5"
                >
                  <span className="font-medium text-[#1E2422]">{m.conceptName}</span>
                  <Badge tone={m.masteryScore >= 75 ? 'success' : 'brand'}>
                    {m.masteryScore}% ({m.trend})
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Concepts Mastered */}
        <div className="space-y-2 rounded-2xl border border-[#C6E8D8] bg-[#F2FBF6] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#174A32]">
            Concepts Mastered ({conceptsMastered.length})
          </p>
          {conceptsMastered.length === 0 ? (
            <p className="text-[#5E6562]">No mastered concepts recorded yet.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {conceptsMastered.map((c) => (
                <Badge key={c} tone="success">
                  {c}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Concepts Requiring Revision */}
        <div className="space-y-2 rounded-2xl border border-[#F0D9B5] bg-[#FFFBF2] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#6B4413]">
            Concepts Requiring Revision ({conceptsRequiringRevision.length})
          </p>
          {conceptsRequiringRevision.length === 0 ? (
            <p className="text-[#5E6562]">No concepts currently flagged for revision.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {conceptsRequiringRevision.map((c) => (
                <Badge key={c} tone="warning">
                  {c}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Attempts & Time Spent by Concept */}
        <div className="space-y-2 rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#3B261D]">
            Attempts &amp; Time by Concept
          </p>
          {attemptsEntries.length === 0 && timeEntries.length === 0 ? (
            <p className="text-[#5E6562]">No concept activity tracked yet.</p>
          ) : (
            <div className="space-y-1.5">
              {Array.from(
                new Set([...attemptsEntries.map(([k]) => k), ...timeEntries.map(([k]) => k)]),
              ).map((concept) => {
                const attempts = adaptiveProfile?.attemptsByConcept?.[concept] ?? 0;
                const seconds = adaptiveProfile?.timeByConceptSeconds?.[concept] ?? 0;
                return (
                  <div
                    key={concept}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5"
                  >
                    <span className="font-medium text-[#1E2422]">{concept}</span>
                    <div className="flex gap-1.5">
                      <Badge tone="neutral">{attempts} attempts</Badge>
                      <Badge tone="brand">{formatDurationSeconds(seconds)}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Repeated Mistakes & Recommended Next */}
        <div className="space-y-3 rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#3B261D]">
              Repeated Mistakes ({repeatedMistakes.length})
            </p>
            {repeatedMistakes.length === 0 ? (
              <p className="mt-1 text-[#5E6562]">No repeated mistakes recorded.</p>
            ) : (
              <ul className="mt-1.5 space-y-1.5">
                {repeatedMistakes.map((m, idx) => (
                  <li key={`${m.concept}-${idx}`} className="rounded-xl bg-white px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1E2422]">{m.concept}</span>
                      <Badge tone="warning">×{m.count}</Badge>
                    </div>
                    <p className="mt-0.5 text-[#5E6562]">{m.lastMistake}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {recommendedNext && recommendedNext.length > 0 && (
            <div className="border-t border-[#EAE8E2] pt-2.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#3B261D]">
                Recommended Next Focus
              </p>
              <ul className="mt-1.5 space-y-1">
                {recommendedNext.map((rec) => (
                  <li key={rec.topicId} className="text-[#3F4643]">
                    • <strong className="text-[#1E2422]">{rec.title}:</strong> {rec.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MyLearningPage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedProgressionIds, setExpandedProgressionIds] = useState<Record<string, boolean>>({});
  const [expandedMemoryIds, setExpandedMemoryIds] = useState<Record<string, boolean>>({});
  const [courseFilter, setCourseFilter] = useState<'all' | 'in_progression' | 'finished'>('all');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [pendingCancel, setPendingCancel] = useState<{
    kind: 'specialization' | 'course';
    id: string;
    title: string;
  } | null>(null);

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
      apiRequest<SpecProgressResponse>(`/catalog/specializations/${enrolledSpecId}/progress`, {
        accessToken,
      }),
    enabled: Boolean(enrolledSpecId && user && accessToken),
  });

  const enrolmentsQuery = useQuery({
    queryKey: ['catalog', 'enrolments', user?.id],
    queryFn: () =>
      apiRequest<{ enrolments: CourseEnrolment[] }>('/catalog/enrolments/me', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const coursesQuery = useQuery({
    queryKey: ['catalog', 'courses'],
    queryFn: () => apiRequest<{ courses: CourseRecord[] }>('/catalog/courses'),
    enabled: Boolean(user && accessToken),
  });

  const masteryQuery = useQuery({
    queryKey: ['learners', 'me', 'mastery', user?.id],
    queryFn: () =>
      apiRequest<{ mastery: MasteryRecord[] }>('/learners/me/mastery', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const remedialQuery = useQuery({
    queryKey: ['remedial', 'todos', user?.id],
    queryFn: () =>
      apiRequest<{ todos: LearningTodoTask[]; profile: StudentAdaptiveProfile }>(
        '/remedial/todos/me',
        { accessToken },
      ),
    enabled: Boolean(user && accessToken),
  });

  function toggleProgression(id: string) {
    setExpandedProgressionIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleMemory(id: string) {
    setExpandedMemoryIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleCancelSpecialization(specId: string, name: string) {
    if (!accessToken) return;
    setNotice(null);
    setError(null);
    setCancellingId(specId);
    try {
      await apiRequest(`/catalog/specializations/${specId}/enroll`, {
        method: 'DELETE',
        accessToken,
      });
      setNotice(`Cancelled enrollment for "${name}".`);
      setPendingCancel(null);
      await queryClient.invalidateQueries({ queryKey: ['learners', 'me', 'profile'] });
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'syllabus-progress'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to cancel enrollment');
    } finally {
      setCancellingId(null);
    }
  }

  async function handleCancelCourse(courseId: string, title: string) {
    if (!accessToken) return;
    setNotice(null);
    setError(null);
    setCancellingId(courseId);
    try {
      await apiRequest(`/catalog/courses/${courseId}/enrol`, {
        method: 'DELETE',
        accessToken,
      });
      setNotice(`Cancelled enrollment for "${title}".`);
      setPendingCancel(null);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'enrolments'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to cancel enrollment');
    } finally {
      setCancellingId(null);
    }
  }

  async function handleRequestReassessment(conceptId: string, conceptName: string) {
    setNotice(null);
    setError(null);
    if (!accessToken) return;
    try {
      await apiRequest(`/learners/me/mastery/${conceptId}/reassess-request`, {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          reason: `Learner requested reassessment for ${conceptName}.`,
        }),
      });
      setNotice(`Reassessment requested for "${conceptName}".`);
      await queryClient.invalidateQueries({ queryKey: ['learners', 'me', 'mastery'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to request reassessment');
    }
  }

  const records = masteryQuery.data?.mastery ?? [];
  const masteryByConcept = new Map(records.map((m) => [m.conceptId, m]));
  const syllabus = syllabusQuery.data?.syllabus ?? null;
  const topicStatuses = specProgressQuery.data?.topicStatuses ?? {};

  const enrolledCourseIds = new Set(
    (enrolmentsQuery.data?.enrolments ?? []).map((e) => e.courseId),
  );
  const enrolledCourses = (coursesQuery.data?.courses ?? []).filter((c) =>
    enrolledCourseIds.has(c.id),
  );

  const specAllTopics = syllabus ? syllabus.levels.flatMap((l) => l.topics) : [];
  const specCompletedTopics = specAllTopics.filter((t) => topicStatuses[t.id] === 'completed');
  const specPendingTopics = specAllTopics.filter((t) => topicStatuses[t.id] !== 'completed');
  const isSpecFinished = specAllTopics.length > 0 && specPendingTopics.length === 0;

  const showSpecCard =
    Boolean(syllabus) &&
    (courseFilter === 'all' ||
      (courseFilter === 'finished' && isSpecFinished) ||
      (courseFilter === 'in_progression' && !isSpecFinished));

  const visibleEnrolledCourses = enrolledCourses.filter((course) => {
    const courseLessons = course.modules.flatMap((m) => m.lessons);
    const completedCount = courseLessons.filter((lesson) =>
      lesson.conceptIds.some((cid) => (masteryByConcept.get(cid)?.masteryScore ?? 0) >= 75),
    ).length;
    const isFinished = courseLessons.length > 0 && completedCount === courseLessons.length;
    if (courseFilter === 'finished') return isFinished;
    if (courseFilter === 'in_progression') return !isFinished;
    return true;
  });

  const hasAnyEnrollment = Boolean(syllabus) || enrolledCourses.length > 0;
  const hasVisibleMatches = showSpecCard || visibleEnrolledCourses.length > 0;

  return (
    <PageSection
      title="My Learning & Concept Mastery"
      description="Manage your enrolled courses, track completed and pending topics, and review concept mastery."
      stageTag="Step 09"
    >
      {!user && (
        <Alert tone="warning" title="Sign in to view your enrolled courses & mastery">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          and enroll from{' '}
          <Link to="/explore" className="font-semibold underline">
            Explore
          </Link>{' '}
          to start learning and tracking progression.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Mastery updates only from scored assessments, practice, and instructor-reviewed work.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/assessment"
            className="tactile-pill-mint inline-flex min-h-[36px] items-center rounded-full px-4 py-1.5 text-sm font-semibold hover:brightness-[0.98]"
          >
            Take Diagnostic Assessment
          </Link>
        </div>
      </div>

      {/* Enrolled Courses & Progression */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#1E2422]">Enrolled Courses</h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'All Enrolled' },
                { id: 'in_progression', label: 'In Progression' },
                { id: 'finished', label: 'Finished' },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                size="sm"
                variant={courseFilter === opt.id ? 'primary' : 'outline'}
                onClick={() => setCourseFilter(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        {!hasAnyEnrollment ? (
          <Card>
            <CardHeader>
              <CardTitle>No Enrolled Courses Yet</CardTitle>
              <CardDescription>
                Visit the{' '}
                <Link to="/explore" className="font-semibold text-[#C26945] underline">
                  Explore
                </Link>{' '}
                page to view syllabuses and enroll in a Computer Science specialization.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : !hasVisibleMatches ? (
          <Card>
            <CardHeader>
              <CardTitle>No Matching Courses</CardTitle>
              <CardDescription>
                No enrolled courses match the &ldquo;
                {courseFilter === 'finished' ? 'Finished' : 'In Progression'}&rdquo; filter.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {showSpecCard && syllabus && (
              <Card
                className={
                  expandedProgressionIds[syllabus.specializationId] ||
                  expandedMemoryIds[syllabus.specializationId]
                    ? 'md:col-span-2 ring-2 ring-[#C26945]'
                    : ''
                }
              >
                <div className="neu-tint-mint mx-5 mt-5 rounded-2xl px-5 py-4 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider">
                        Active Specialization
                      </p>
                      <h3 className="mt-0.5 text-lg font-bold">{syllabus.name}</h3>
                      <p className="mt-1 text-xs opacity-90">{syllabus.shortDescription}</p>
                    </div>
                    <Badge tone="success">Enrolled</Badge>
                  </div>
                </div>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2 text-xs text-[#5E6562]">
                    <span>
                      Completed: <strong>{specCompletedTopics.length}</strong> /{' '}
                      {specAllTopics.length} topics
                    </span>
                    <span>&middot;</span>
                    <span>
                      Pending: <strong>{specPendingTopics.length}</strong> topics
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/assessments/three-level/${syllabus.specializationId}`}
                      className="tactile-pill-mint inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold hover:brightness-[0.98]"
                    >
                      Start Course
                    </Link>
                    <Button
                      size="sm"
                      variant={
                        expandedProgressionIds[syllabus.specializationId] ? 'secondary' : 'outline'
                      }
                      onClick={() => toggleProgression(syllabus.specializationId)}
                    >
                      {expandedProgressionIds[syllabus.specializationId]
                        ? 'Hide Progression'
                        : 'Progression'}
                    </Button>
                    <Button
                      size="sm"
                      variant={
                        expandedMemoryIds[syllabus.specializationId] ? 'secondary' : 'outline'
                      }
                      onClick={() => toggleMemory(syllabus.specializationId)}
                    >
                      {expandedMemoryIds[syllabus.specializationId]
                        ? 'Hide Understanding & Activity'
                        : 'My Course Understanding & Activity'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={cancellingId === syllabus.specializationId}
                      onClick={() =>
                        setPendingCancel({
                          kind: 'specialization',
                          id: syllabus.specializationId,
                          title: syllabus.name,
                        })
                      }
                    >
                      {cancellingId === syllabus.specializationId
                        ? 'Cancelling...'
                        : 'Cancel Enrollment'}
                    </Button>
                  </div>

                  {expandedMemoryIds[syllabus.specializationId] && (
                    <CourseUnderstandingPanel
                      courseTitle={syllabus.name}
                      studentId={user?.id ?? ''}
                      goal={specProgressQuery.data?.roadmap?.goal ?? `Complete ${syllabus.name}`}
                      weeklyHours={
                        specProgressQuery.data?.roadmap?.weeklyHours ??
                        profileQuery.data?.profile?.weeklyHoursTarget ??
                        8
                      }
                      roadmapVersion={specProgressQuery.data?.roadmap?.version}
                      adaptiveProfile={remedialQuery.data?.profile}
                      courseMastery={records.filter((r) =>
                        new Set(specAllTopics.map((t) => t.conceptId)).has(r.conceptId),
                      )}
                      recommendedNext={specProgressQuery.data?.recommendedNext}
                    />
                  )}

                  {expandedProgressionIds[syllabus.specializationId] && (
                    <div className="grid gap-4 border-t border-[#EAE8E2] pt-4 md:grid-cols-2">
                      <div className="rounded-2xl border border-[#C6E8D8] bg-[#F2FBF6] p-4">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#174A32]">
                          Completed Topics ({specCompletedTopics.length})
                        </p>
                        {specCompletedTopics.length === 0 ? (
                          <p className="text-xs text-[#5E6562]">
                            No topics completed yet. Start the course to begin mastering topics.
                          </p>
                        ) : (
                          <ul className="space-y-1.5 text-xs">
                            {specCompletedTopics.map((topic) => (
                              <li
                                key={topic.id}
                                className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2"
                              >
                                <span className="font-medium text-[#1E2422]">{topic.title}</span>
                                <Badge tone="success">Completed</Badge>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#64483A]">
                          Pending Topics ({specPendingTopics.length})
                        </p>
                        {specPendingTopics.length === 0 ? (
                          <p className="text-xs text-[#174A32]">
                            All topics in this specialization are completed!
                          </p>
                        ) : (
                          <ul className="space-y-1.5 text-xs">
                            {specPendingTopics.map((topic) => {
                              const st = topicStatuses[topic.id] ?? 'upcoming';
                              return (
                                <li
                                  key={topic.id}
                                  className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2"
                                >
                                  <span className="font-medium text-[#1E2422]">{topic.title}</span>
                                  <Badge tone={st === 'ongoing' ? 'brand' : 'warning'}>
                                    {st === 'ongoing' ? 'In Progress' : 'Pending'}
                                  </Badge>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {visibleEnrolledCourses.map((course) => {
              const isProgOpen = Boolean(expandedProgressionIds[course.id]);
              const isMemOpen = Boolean(expandedMemoryIds[course.id]);
              const courseLessons = course.modules.flatMap((m) => m.lessons);
              const courseConceptIds = new Set(courseLessons.flatMap((l) => l.conceptIds));
              const courseMastery = records.filter((r) => courseConceptIds.has(r.conceptId));
              const completedLessons = courseLessons.filter((lesson) =>
                lesson.conceptIds.some(
                  (cid) => (masteryByConcept.get(cid)?.masteryScore ?? 0) >= 75,
                ),
              );
              const pendingLessons = courseLessons.filter(
                (lesson) => !completedLessons.some((c) => c.id === lesson.id),
              );

              return (
                <Card
                  key={course.id}
                  className={isProgOpen || isMemOpen ? 'md:col-span-2 ring-2 ring-[#C26945]' : ''}
                >
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle>{course.title}</CardTitle>
                        <CardDescription>{course.summary}</CardDescription>
                      </div>
                      <Badge tone="success">Enrolled</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2 text-xs text-[#5E6562]">
                      <span>
                        Completed: <strong>{completedLessons.length}</strong> /{' '}
                        {courseLessons.length} topics
                      </span>
                      <span>&middot;</span>
                      <span>
                        Pending: <strong>{pendingLessons.length}</strong> topics
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to="/lesson-workspace"
                        className="tactile-pill-mint inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold hover:brightness-[0.98]"
                      >
                        Start Course
                      </Link>
                      <Button
                        size="sm"
                        variant={isProgOpen ? 'secondary' : 'outline'}
                        onClick={() => toggleProgression(course.id)}
                      >
                        {isProgOpen ? 'Hide Progression' : 'Progression'}
                      </Button>
                      <Button
                        size="sm"
                        variant={isMemOpen ? 'secondary' : 'outline'}
                        onClick={() => toggleMemory(course.id)}
                      >
                        {isMemOpen
                          ? 'Hide Understanding & Activity'
                          : 'My Course Understanding & Activity'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={cancellingId === course.id}
                        onClick={() =>
                          setPendingCancel({
                            kind: 'course',
                            id: course.id,
                            title: course.title,
                          })
                        }
                      >
                        {cancellingId === course.id ? 'Cancelling...' : 'Cancel Enrollment'}
                      </Button>
                    </div>

                    {isMemOpen && (
                      <CourseUnderstandingPanel
                        courseTitle={course.title}
                        studentId={user?.id ?? ''}
                        goal={`Complete ${course.title}`}
                        weeklyHours={profileQuery.data?.profile?.weeklyHoursTarget ?? 8}
                        adaptiveProfile={remedialQuery.data?.profile}
                        courseMastery={courseMastery}
                      />
                    )}

                    {isProgOpen && (
                      <div className="grid gap-4 border-t border-[#EAE8E2] pt-4 md:grid-cols-2">
                        <div className="rounded-2xl border border-[#C6E8D8] bg-[#F2FBF6] p-4">
                          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#174A32]">
                            Completed Topics ({completedLessons.length})
                          </p>
                          {completedLessons.length === 0 ? (
                            <p className="text-xs text-[#5E6562]">No topics completed yet.</p>
                          ) : (
                            <ul className="space-y-1.5 text-xs">
                              {completedLessons.map((lesson) => (
                                <li
                                  key={lesson.id}
                                  className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2"
                                >
                                  <span className="font-medium text-[#1E2422]">{lesson.title}</span>
                                  <Badge tone="success">Completed</Badge>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4">
                          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#64483A]">
                            Pending Topics ({pendingLessons.length})
                          </p>
                          {pendingLessons.length === 0 ? (
                            <p className="text-xs text-[#174A32]">All topics completed!</p>
                          ) : (
                            <ul className="space-y-1.5 text-xs">
                              {pendingLessons.map((lesson) => (
                                <li
                                  key={lesson.id}
                                  className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2"
                                >
                                  <span className="font-medium text-[#1E2422]">{lesson.title}</span>
                                  <Badge tone="warning">Pending</Badge>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Concept Mastery */}
      <div className="space-y-3 pt-2">
        <h2 className="text-lg font-bold text-[#1E2422]">Concept Mastery</h2>
        {records.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No Mastery Records Yet</CardTitle>
              <CardDescription>
                Complete a baseline diagnostic assessment to generate your initial concept mastery
                estimates.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {records.map((rec, idx) => {
              const masteryTints = [
                'neu-tint-mint',
                'neu-tint-sky',
                'neu-tint-lavender',
                'neu-tint-peach',
                'neu-tint-amber',
              ] as const;
              const tintClass = masteryTints[idx % masteryTints.length];
              return (
                <Card key={rec.id} className="overflow-hidden">
                  <div
                    className={`${tintClass} mx-5 mt-5 rounded-2xl px-4 py-3.5 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider">
                          Concept Mastery
                        </p>
                        <h3 className="mt-0.5 text-base font-bold">{rec.conceptName}</h3>
                        <p className="mt-0.5 text-xs opacity-85">
                          Last assessed: {new Date(rec.lastAssessedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <Badge tone="brand">{rec.masteryScore}% mastery</Badge>
                        <Badge
                          tone={
                            rec.trend === 'improving'
                              ? 'success'
                              : rec.trend === 'declining'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {rec.trend}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <CardContent className="space-y-3 text-sm text-slate-700">
                    <p className="text-xs text-slate-600">
                      Confidence: {Math.round(rec.confidence * 100)}% &middot; Evidence items:{' '}
                      {rec.evidence.length}
                    </p>
                    <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                      <p className="font-semibold text-slate-900">Why this recommendation:</p>
                      <p className="mt-1">{rec.recommendationReason}</p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      {rec.reassessmentRequested ? (
                        <Badge tone="warning">Reassessment Requested</Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRequestReassessment(rec.conceptId, rec.conceptName)}
                        >
                          Request Reassessment
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmTextModal
        open={Boolean(pendingCancel)}
        title="Confirm Cancel Enrollment"
        description={
          pendingCancel
            ? `Are you sure you want to cancel your enrollment in "${pendingCancel.title}"?`
            : ''
        }
        confirmLabel="Cancel Enrollment"
        tone="danger"
        isPending={Boolean(pendingCancel && cancellingId === pendingCancel.id)}
        onCancel={() => setPendingCancel(null)}
        onConfirm={() => {
          if (!pendingCancel) return;
          if (pendingCancel.kind === 'specialization') {
            return handleCancelSpecialization(pendingCancel.id, pendingCancel.title);
          }
          return handleCancelCourse(pendingCancel.id, pendingCancel.title);
        }}
      />
    </PageSection>
  );
}
