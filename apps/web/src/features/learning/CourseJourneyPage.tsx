import type {
  CourseEnrolment,
  CourseProgressRecord,
  CourseRecord,
  LearnerProfile,
  LearningPathStatus,
  MindTrainingVideoItem,
  MindTrainingVideoProgress,
  SpecializationSyllabus,
} from '@focusly/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
} from '../../components/ui/index.js';
import { apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { TopicLearningResources } from './TopicLearningResources.js';
import { COURSE_TOPIC_RESOURCES } from './topicResources.data.js';

interface SpecProgressResponse {
  topicStatuses: Record<string, 'completed' | 'ongoing' | 'upcoming'>;
}

type StepStatus = 'completed' | 'ongoing' | 'upcoming';
type StepKind = 'start' | 'mind_training' | 'course' | 'assessment' | 'challenge' | 'finish';

interface JourneySubStep {
  id: string;
  label: string;
  detail?: string;
  status: StepStatus;
  guidedStatus?: LearningPathStatus;
  topicId?: string;
  youtubeUrl?: string;
  videoId?: string;
}

interface JourneyMilestone {
  id: string;
  kind: StepKind;
  title: string;
  summary: string;
  status: StepStatus;
  subSteps: JourneySubStep[];
}

interface EnrolledCourseOption {
  id: string;
  kind: 'specialization' | 'course';
  title: string;
  subtitle: string;
  completedCount: number;
  totalCount: number;
  milestones: JourneyMilestone[];
}

const DEFAULT_MIND_TRAINING_VIDEOS: Array<
  Pick<MindTrainingVideoItem, 'videoId' | 'title' | 'channelName' | 'watchUrl'>
> = [
  {
    videoId: '4Vz6L8B73i4',
    title: 'Mind Training Session 1 — Focus & Cognitive Clarity',
    channelName: 'YouTube Learning Channel',
    watchUrl: 'https://www.youtube.com/watch?v=4Vz6L8B73i4',
  },
  {
    videoId: '8e3RC1L5V_Y',
    title: 'Mind Training Session 2 — Resilient Problem Solving',
    channelName: 'YouTube Learning Channel',
    watchUrl: 'https://www.youtube.com/watch?v=8e3RC1L5V_Y',
  },
];

function buildMindTrainingMilestone(
  videos: Array<Pick<MindTrainingVideoItem, 'videoId' | 'title' | 'channelName' | 'watchUrl'>>,
  progressList: MindTrainingVideoProgress[],
): JourneyMilestone {
  const completedIds = new Set(
    progressList.filter((p) => Boolean(p.completedAt)).map((p) => p.videoId),
  );
  const subSteps: JourneySubStep[] = videos.map((v) => ({
    id: `mind-train-${v.videoId}`,
    label: v.title,
    detail: v.channelName,
    status: completedIds.has(v.videoId) ? 'completed' : 'upcoming',
    youtubeUrl: v.watchUrl,
    videoId: v.videoId,
  }));
  const allDone = subSteps.length > 0 && subSteps.every((s) => s.status === 'completed');
  const someDone = subSteps.some((s) => s.status === 'completed');
  return {
    id: 'mind-training-start',
    kind: 'mind_training',
    title: 'Learning Strategy — Pre-Course Focus Sessions',
    summary:
      'Complete these focus & learning strategy YouTube sessions at the start of your course.',
    status: allDone ? 'completed' : someDone ? 'ongoing' : 'upcoming',
    subSteps,
  };
}

function mapGuidedStatusToStepStatus(status?: LearningPathStatus): StepStatus | null {
  if (!status) return null;
  if (status === 'Completed' || status === 'Mastered') return 'completed';
  if (
    status === 'In Progress' ||
    status === 'Teaching Completed' ||
    status === 'Assessment Pending' ||
    status === 'Revision Required' ||
    status === 'Scheduled'
  ) {
    return 'ongoing';
  }
  return 'upcoming';
}

function buildSpecializationMilestones(
  syllabus: SpecializationSyllabus,
  topicStatuses: Record<string, StepStatus>,
  mindTrainingMilestone: JourneyMilestone,
  guidedTopicStatuses: Record<string, LearningPathStatus> = {},
): JourneyMilestone[] {
  const milestones: JourneyMilestone[] = [];
  const allTopics = syllabus.levels.flatMap((l) => l.topics);
  const allCompleted =
    allTopics.length > 0 && allTopics.every((t) => topicStatuses[t.id] === 'completed');

  milestones.push({
    id: 'spec-start',
    kind: 'start',
    title: 'Course Started',
    summary: `Enrolled in ${syllabus.name}`,
    status: 'completed',
    subSteps: [
      {
        id: 'spec-start-1',
        label: 'Learning path initialized from fundamentals to industry mastery',
        status: 'completed',
      },
    ],
  });

  milestones.push(mindTrainingMilestone);

  const cumulativeTopics: string[] = [];

  for (const stage of syllabus.levels) {
    const topicSubSteps: JourneySubStep[] = stage.topics.map((topic) => {
      cumulativeTopics.push(topic.title);
      const guidedStatus = guidedTopicStatuses[topic.id];
      const st = mapGuidedStatusToStepStatus(guidedStatus) ?? topicStatuses[topic.id] ?? 'upcoming';
      return {
        id: topic.id,
        label: topic.title,
        detail: topic.description,
        status: st,
        guidedStatus,
        topicId: topic.id,
      };
    });

    const stageCompleted =
      topicSubSteps.length > 0 && topicSubSteps.every((t) => t.status === 'completed');
    const stageOngoing =
      !stageCompleted &&
      topicSubSteps.some((t) => t.status === 'completed' || t.status === 'ongoing');
    const stageStatus: StepStatus = stageCompleted
      ? 'completed'
      : stageOngoing
        ? 'ongoing'
        : 'upcoming';

    const stageTopicNames = stage.topics.map((t) => t.title).join(', ');
    const stageExercises = stage.topics.flatMap((t) => t.practicalExercises).slice(0, 3);

    milestones.push({
      id: `course-stage-${stage.level}`,
      kind: 'course',
      title: `Course — Level ${stage.level}: ${stage.title}`,
      summary: stage.summary,
      status: stageStatus,
      subSteps: topicSubSteps,
    });

    milestones.push({
      id: `assessment-stage-${stage.level}`,
      kind: 'assessment',
      title: `Assessment — Level ${stage.level} Practical Check`,
      summary: `Small challenge & practical build using ${stageTopicNames}`,
      status: stageCompleted ? 'completed' : stageOngoing ? 'ongoing' : 'upcoming',
      subSteps:
        stageExercises.length > 0
          ? stageExercises.map((ex, idx) => ({
              id: `assess-${stage.level}-${idx}`,
              label: ex,
              status: stageCompleted ? 'completed' : stageOngoing ? 'ongoing' : 'upcoming',
            }))
          : [
              {
                id: `assess-${stage.level}-default`,
                label: stage.projectMilestone,
                status: stageCompleted ? 'completed' : stageOngoing ? 'ongoing' : 'upcoming',
              },
            ],
    });

    const recentTopics = cumulativeTopics.slice(-4);
    milestones.push({
      id: `challenge-stage-${stage.level}`,
      kind: 'challenge',
      title: `Challenge — Coding Platform Practice (Level ${stage.level})`,
      summary:
        'Solve coding platform problems on LeetCode, HackerRank, or CodeChef for each topic:',
      status: stageCompleted ? 'completed' : 'upcoming',
      subSteps: recentTopics.map((topicTitle, idx) => ({
        id: `challenge-${stage.level}-${idx}`,
        label: topicTitle,
        detail: 'Practice problems on LeetCode, HackerRank, or CodeChef',
        status: stageCompleted ? 'completed' : 'upcoming',
      })),
    });
  }

  milestones.push({
    id: 'spec-finish',
    kind: 'finish',
    title: 'Course Completed & Portfolio Ready',
    summary: `All ${syllabus.levels.length} levels, assessments, and coding challenges finished`,
    status: allCompleted ? 'completed' : 'upcoming',
    subSteps: [
      {
        id: 'spec-finish-1',
        label: `Ready for ${syllabus.careerOpportunities.slice(0, 3).join(', ')} roles`,
        status: allCompleted ? 'completed' : 'upcoming',
      },
    ],
  });

  return milestones;
}

function buildCourseMilestones(
  course: CourseRecord,
  enrolment: CourseEnrolment,
  mindTrainingMilestone: JourneyMilestone,
): JourneyMilestone[] {
  const milestones: JourneyMilestone[] = [];
  const isCompleted = enrolment.status === 'completed';

  milestones.push({
    id: `${course.id}-start`,
    kind: 'start',
    title: 'Course Started',
    summary: `Enrolled in ${course.title}`,
    status: 'completed',
    subSteps: [
      {
        id: `${course.id}-start-1`,
        label: 'Course workspace and learning milestones initialized',
        status: 'completed',
      },
    ],
  });

  milestones.push(mindTrainingMilestone);

  const learnedSoFar: string[] = [];

  if (course.modules.length === 0) {
    const status: StepStatus = isCompleted ? 'completed' : 'ongoing';
    milestones.push({
      id: `${course.id}-core`,
      kind: 'course',
      title: `Course — ${course.title}`,
      summary: course.summary,
      status,
      subSteps: [{ id: `${course.id}-core-1`, label: 'Core concepts & guided lessons', status }],
    });
    milestones.push({
      id: `${course.id}-assess`,
      kind: 'assessment',
      title: `Assessment — ${course.title} Practical Build`,
      summary: 'Apply the concepts learned in a practical assessment',
      status,
      subSteps: [
        {
          id: `${course.id}-assess-1`,
          label: `Complete practical project using ${course.title}`,
          status,
        },
      ],
    });
    milestones.push({
      id: `${course.id}-challenge`,
      kind: 'challenge',
      title: 'Challenge — Coding Platform Practice',
      summary: 'Solve coding platform problems related to the course concepts',
      status: isCompleted ? 'completed' : 'upcoming',
      subSteps: [
        {
          id: `${course.id}-challenge-1`,
          label: 'Solve related challenges on LeetCode, HackerRank, or CodeChef',
          status: isCompleted ? 'completed' : 'upcoming',
        },
      ],
    });
  } else {
    course.modules.forEach((mod, idx) => {
      learnedSoFar.push(mod.title);
      const status: StepStatus = isCompleted ? 'completed' : idx === 0 ? 'ongoing' : 'upcoming';

      milestones.push({
        id: `${course.id}-mod-${mod.id}`,
        kind: 'course',
        title: `Course — ${mod.title}`,
        summary: `Core concepts and lessons for ${mod.title}`,
        status,
        subSteps:
          mod.lessons.length > 0
            ? mod.lessons.map((lesson) => ({
                id: lesson.id,
                label: lesson.title,
                status,
              }))
            : [{ id: `${mod.id}-overview`, label: mod.title, status }],
      });

      milestones.push({
        id: `${course.id}-assess-${mod.id}`,
        kind: 'assessment',
        title: `Assessment — ${mod.title} Challenge`,
        summary: `Small practical build & evaluation using ${mod.title}`,
        status,
        subSteps: [
          {
            id: `${mod.id}-assess-sub`,
            label: `Build and verify a practical task applying ${mod.title}`,
            status,
          },
        ],
      });

      const recentTopics = learnedSoFar.slice(-3);
      milestones.push({
        id: `${course.id}-challenge-${mod.id}`,
        kind: 'challenge',
        title: 'Challenge — Coding Platform Practice',
        summary:
          'Solve coding platform problems on LeetCode, HackerRank, or CodeChef for each topic:',
        status: status === 'completed' ? 'completed' : 'upcoming',
        subSteps: recentTopics.map((topicTitle, idx) => ({
          id: `${mod.id}-challenge-sub-${idx}`,
          label: topicTitle,
          detail: 'Practice problems on LeetCode, HackerRank, or CodeChef',
          status: status === 'completed' ? 'completed' : 'upcoming',
        })),
      });
    });
  }

  milestones.push({
    id: `${course.id}-finish`,
    kind: 'finish',
    title: 'Course Completed',
    summary: `Finished all modules, assessments, and challenges for ${course.title}`,
    status: isCompleted ? 'completed' : 'upcoming',
    subSteps: [
      {
        id: `${course.id}-finish-1`,
        label: 'All course milestones achieved',
        status: isCompleted ? 'completed' : 'upcoming',
      },
    ],
  });

  return milestones;
}

const KIND_BADGE: Record<
  StepKind,
  { label: string; tone: 'success' | 'brand' | 'warning' | 'neutral' }
> = {
  start: { label: 'Start', tone: 'success' },
  mind_training: { label: 'Learning Strategy', tone: 'brand' },
  course: { label: 'Course', tone: 'brand' },
  assessment: { label: 'Assessment', tone: 'warning' },
  challenge: { label: 'Challenge', tone: 'neutral' },
  finish: { label: 'End', tone: 'success' },
};

export function CourseJourneyPage() {
  const { accessToken, user } = useAuthStore();
  const navigate = useNavigate();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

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

  const mindVideosQuery = useQuery({
    queryKey: ['mind-training', 'videos'],
    queryFn: () => apiRequest<{ videos: MindTrainingVideoItem[] }>('/games/mind-training/videos'),
  });

  const mindProgressQuery = useQuery({
    queryKey: ['mind-training', 'progress', user?.id],
    queryFn: () =>
      apiRequest<{ progress: MindTrainingVideoProgress[] }>('/games/mind-training/progress/me', {
        accessToken,
      }),
    enabled: Boolean(user && accessToken),
  });

  const guidedProgressQuery = useQuery({
    queryKey: [
      'guided-learning',
      'course-progress',
      syllabusQuery.data?.syllabus?.specializationId,
      user?.id,
    ],
    queryFn: () =>
      apiRequest<{ courseProgress: CourseProgressRecord }>(
        `/guided-learning/courses/${encodeURIComponent(
          syllabusQuery.data!.syllabus!.specializationId,
        )}/progress`,
        { accessToken },
      ),
    enabled: Boolean(user && accessToken && syllabusQuery.data?.syllabus?.specializationId),
  });

  const mindTrainingMilestone = buildMindTrainingMilestone(
    mindVideosQuery.data?.videos ?? DEFAULT_MIND_TRAINING_VIDEOS,
    mindProgressQuery.data?.progress ?? [],
  );

  const enrolledOptions: EnrolledCourseOption[] = [];

  if (syllabusQuery.data?.syllabus) {
    const syllabus = syllabusQuery.data.syllabus;
    const topicStatuses = specProgressQuery.data?.topicStatuses ?? {};
    const guidedTopicStatuses: Record<string, LearningPathStatus> = {};
    for (const t of guidedProgressQuery.data?.courseProgress?.topics ?? []) {
      guidedTopicStatuses[t.topicId] = t.status;
    }
    const milestones = buildSpecializationMilestones(
      syllabus,
      topicStatuses,
      mindTrainingMilestone,
      guidedTopicStatuses,
    );
    const allTopics = syllabus.levels.flatMap((l) => l.topics);
    const completedTopics = allTopics.filter((t) => topicStatuses[t.id] === 'completed').length;

    enrolledOptions.push({
      id: `spec:${syllabus.specializationId}`,
      kind: 'specialization',
      title: syllabus.name,
      subtitle: `${completedTopics} of ${allTopics.length} topics completed`,
      completedCount: milestones.filter((m) => m.status === 'completed').length,
      totalCount: milestones.length,
      milestones,
    });
  }

  const coursesById = new Map((coursesQuery.data?.courses ?? []).map((c) => [c.id, c]));
  for (const enrolment of enrolmentsQuery.data?.enrolments ?? []) {
    const course = coursesById.get(enrolment.courseId);
    if (!course) continue;
    const milestones = buildCourseMilestones(course, enrolment, mindTrainingMilestone);
    enrolledOptions.push({
      id: `course:${course.id}`,
      kind: 'course',
      title: course.title,
      subtitle: enrolment.status === 'completed' ? 'Completed' : 'In Progress',
      completedCount: milestones.filter((m) => m.status === 'completed').length,
      totalCount: milestones.length,
      milestones,
    });
  }

  const activeCourse =
    enrolledOptions.find((opt) => opt.id === selectedCourseId) ?? enrolledOptions[0] ?? null;

  return (
    <PageSection
      title="Course Journey"
      description="Follow your start-to-end learning roadmap for each enrolled course across Course modules, Assessments, and Coding Challenges."
      stageTag="Course Roadmap"
    >
      {!user && (
        <Alert tone="warning" title="Sign in to view your course journey">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to see your enrolled courses and their start-to-end roadmap journey.
        </Alert>
      )}

      {user && enrolledOptions.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>No Enrolled Courses Yet</CardTitle>
            <CardDescription>
              Enroll in a specialization or course from Explore to unlock its start-to-end journey
              roadmap.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/explore">
              <Button size="sm">Browse Explore</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {enrolledOptions.length > 0 && (
        <>
          {/* Enrolled Courses Selector */}
          <Card>
            <CardHeader>
              <CardTitle>Enrolled Courses</CardTitle>
              <CardDescription>
                Select an enrolled course to view its complete start-to-end roadmap journey.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {enrolledOptions.map((opt) => {
                  const isSelected = activeCourse?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedCourseId(opt.id)}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        isSelected
                          ? 'border-[#C26945] bg-[#FBF6EE] shadow-sm ring-1 ring-[#C26945]'
                          : 'border-[#E5D9CA] bg-[#FAF9F6] hover:border-[#C9B9A6]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={isSelected ? 'brand' : 'neutral'}>
                          {opt.kind === 'specialization' ? 'Specialization' : 'Course'}
                        </Badge>
                        <span className="text-xs font-semibold text-[#5E6562]">
                          {opt.completedCount}/{opt.totalCount} steps
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-[#1E2422]">{opt.title}</p>
                      <p className="mt-1 text-xs text-[#5E6562]">{opt.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Start-to-End Flipkart-style Vertical Timeline Journey (No Dates / Times) */}
          {activeCourse && (
            <Card className="overflow-hidden">
              <div className="neu-tint-sky mx-5 mt-5 rounded-2xl px-5 py-4 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider">
                      Learning Roadmap
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold">
                      {activeCourse.title} — Roadmap Journey
                    </h2>
                    <p className="mt-1 text-xs opacity-90">
                      Sequential journey from Start to End across Course topics, practical
                      Assessments, and Coding Challenges.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge tone="brand">
                      {activeCourse.completedCount} / {activeCourse.totalCount} Milestones Done
                    </Badge>
                    <Button
                      size="sm"
                      onClick={() =>
                        navigate(
                          `/guided-learning/${encodeURIComponent(
                            activeCourse.id.replace(/^spec:/, ''),
                          )}`,
                        )
                      }
                      className="!bg-[linear-gradient(135deg,#2E1065_0%,#7E22CE_32%,#DB2777_68%,#F59E0B_100%)] !text-white !border-fuchsia-200/75 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] shadow-[0_0_20px_rgba(219,39,119,0.65),0_0_32px_rgba(168,85,247,0.45),0_4px_14px_rgba(245,158,11,0.35)] hover:brightness-110"
                    >
                      Start Course
                    </Button>
                  </div>
                </div>
              </div>
              <CardContent className="pt-5">
                <ol className="relative space-y-0 pl-2">
                  {activeCourse.milestones.map((milestone, index) => {
                    const isLast = index === activeCourse.milestones.length - 1;
                    const badge = KIND_BADGE[milestone.kind];

                    const lineColor =
                      milestone.status === 'completed' ? 'bg-[#16A34A]' : 'bg-[#E5D9CA]';

                    const dotClass =
                      milestone.status === 'completed'
                        ? 'h-3.5 w-3.5 rounded-full bg-[#16A34A] ring-4 ring-[#DCFCE7]'
                        : milestone.status === 'ongoing'
                          ? 'h-4 w-4 rounded-full bg-[#EA580C] ring-4 ring-[#FFEDD5]'
                          : 'h-3.5 w-3.5 rounded-full border-2 border-[#C7BFB5] bg-white';

                    const titleColor =
                      milestone.status === 'upcoming' ? 'text-[#7A6A5E]' : 'text-[#1E2422]';

                    const kindTints: Record<JourneyMilestone['kind'], string> = {
                      start: 'neu-tint-mint',
                      mind_training: 'neu-tint-lavender',
                      course: 'neu-tint-sky',
                      assessment: 'neu-tint-peach',
                      challenge: 'neu-tint-amber',
                      finish: 'neu-tint-mint',
                    };
                    const milestoneTint = kindTints[milestone.kind];

                    return (
                      <li key={milestone.id} className="relative flex gap-4 pb-6 last:pb-0">
                        {/* Vertical connector line & status dot */}
                        <div className="relative flex flex-col items-center pt-1">
                          <span className={`z-10 shrink-0 ${dotClass}`} aria-hidden="true" />
                          {!isLast && (
                            <span className={`mt-1 w-0.5 flex-1 ${lineColor}`} aria-hidden="true" />
                          )}
                        </div>

                        {/* Milestone Content */}
                        <div className="flex-1 min-w-0 pb-1">
                          <div
                            className={`${milestoneTint} rounded-2xl px-4 py-3 shadow-[-2px_-2px_6px_rgba(255,255,255,0.85),3px_4px_10px_rgba(148,163,184,0.2)]`}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-sm font-bold ${titleColor}`}>
                                {milestone.title}
                              </span>
                              <Badge tone={badge.tone}>{badge.label}</Badge>
                              {milestone.status === 'ongoing' && (
                                <Badge tone="warning">Current Step</Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs opacity-90">{milestone.summary}</p>
                          </div>

                          {/* Indented sub-steps (Flipkart facility-style breakdown, no dates/times) */}
                          {milestone.subSteps.length > 0 && (
                            <ul className="mt-2.5 ml-2 space-y-2 border-l border-[#EAE8E2] pl-4">
                              {milestone.subSteps.map((sub) => {
                                const topicResources = sub.topicId
                                  ? COURSE_TOPIC_RESOURCES[sub.topicId]
                                  : undefined;
                                return (
                                  <li
                                    key={sub.id}
                                    className="rounded-xl bg-[#FAF9F6]/70 px-3 py-2 text-xs"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                      <div className="flex min-w-0 flex-1 items-center gap-3">
                                        {sub.videoId && sub.youtubeUrl && (
                                          <Link
                                            to={`/videos/${encodeURIComponent(sub.videoId)}?title=${encodeURIComponent(sub.label)}&channel=${encodeURIComponent(sub.detail ?? 'YouTube')}`}
                                            className="group relative block h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-[#DFD2C3] bg-[#1E140E]"
                                            title={`Watch ${sub.label} inside Focusly`}
                                          >
                                            <img
                                              src={`https://img.youtube.com/vi/${sub.videoId}/mqdefault.jpg`}
                                              alt={sub.label}
                                              className="h-full w-full object-cover transition group-hover:scale-105"
                                              loading="lazy"
                                            />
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
                                        )}
                                        <div className="min-w-0">
                                          <div className="flex flex-wrap items-center gap-2">
                                            {sub.videoId ? (
                                              <Link
                                                to={`/videos/${encodeURIComponent(sub.videoId)}?title=${encodeURIComponent(sub.label)}&channel=${encodeURIComponent(sub.detail ?? 'YouTube')}`}
                                                className={`font-semibold underline-offset-2 hover:underline ${
                                                  sub.status === 'completed'
                                                    ? 'text-[#15803D]'
                                                    : 'text-[#1E2422]'
                                                }`}
                                              >
                                                {sub.label}
                                              </Link>
                                            ) : sub.youtubeUrl ? (
                                              <a
                                                href={sub.youtubeUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className={`font-semibold underline-offset-2 hover:underline ${
                                                  sub.status === 'completed'
                                                    ? 'text-[#15803D]'
                                                    : 'text-[#1E2422]'
                                                }`}
                                              >
                                                {sub.label} ↗
                                              </a>
                                            ) : (
                                              <span
                                                className={
                                                  sub.status === 'completed'
                                                    ? 'font-medium text-[#15803D]'
                                                    : sub.status === 'ongoing'
                                                      ? 'font-semibold text-[#C2410C]'
                                                      : 'text-[#3F4643]'
                                                }
                                              >
                                                {sub.label}
                                              </span>
                                            )}
                                          </div>
                                          {sub.detail && (
                                            <p className="mt-0.5 text-[11px] text-[#7A6A5E]">
                                              {sub.detail}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                      <span
                                        className={`shrink-0 text-[11px] font-semibold ${
                                          sub.status === 'completed'
                                            ? 'text-[#16A34A]'
                                            : sub.status === 'ongoing'
                                              ? 'text-[#EA580C]'
                                              : 'text-[#9A8F84]'
                                        }`}
                                      >
                                        {sub.guidedStatus ??
                                          (sub.status === 'completed'
                                            ? 'Completed'
                                            : sub.status === 'ongoing'
                                              ? 'In Progress'
                                              : 'Not Started')}
                                      </span>
                                    </div>
                                    {topicResources && (
                                      <TopicLearningResources resources={topicResources} />
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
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
    </PageSection>
  );
}
