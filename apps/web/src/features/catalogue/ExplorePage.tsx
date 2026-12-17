import type { CourseEnrolment, CourseRecord, StreamSummary } from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageSection } from '../../components/layout/PageSection.js';
import { CsSpecializationExplorer } from './CsSpecializationExplorer.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmTextModal,
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

export function ExplorePage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();

  const [streamId, setStreamId] = useState('stream-computer-science');
  const [enrollmentFilter, setEnrollmentFilter] = useState<'all' | 'enrolled' | 'not_enrolled'>(
    'all',
  );
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);
  const [enrolNotice, setEnrolNotice] = useState<string | null>(null);
  const [enrolError, setEnrolError] = useState<string | null>(null);
  const [pendingEnrolCourse, setPendingEnrolCourse] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [enrolSubmitting, setEnrolSubmitting] = useState(false);

  const streamsQuery = useQuery({
    queryKey: ['catalog', 'streams'],
    queryFn: () => apiRequest<{ streams: StreamSummary[] }>('/catalog/streams'),
  });

  const coursesQuery = useQuery({
    queryKey: ['catalog', 'courses', streamId],
    queryFn: () => {
      const params = new URLSearchParams();
      if (streamId) params.set('streamId', streamId);
      const qs = params.toString();
      return apiRequest<{ courses: CourseRecord[] }>(`/catalog/courses${qs ? `?${qs}` : ''}`);
    },
  });

  const enrolmentsQuery = useQuery({
    queryKey: ['catalog', 'enrolments', user?.id],
    queryFn: () =>
      apiRequest<{ enrolments: CourseEnrolment[] }>('/catalog/enrolments/me', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const enrolledIds = new Set((enrolmentsQuery.data?.enrolments ?? []).map((e) => e.courseId));

  async function handleEnrol(courseId: string, title: string) {
    setEnrolNotice(null);
    setEnrolError(null);
    if (!accessToken) {
      setEnrolError('Please sign in to enrol in courses.');
      return;
    }
    setEnrolSubmitting(true);
    try {
      await apiRequest(`/catalog/courses/${courseId}/enrol`, {
        method: 'POST',
        accessToken,
      });
      setEnrolNotice(`Enrolled in "${title}".`);
      setPendingEnrolCourse(null);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'enrolments'] });
    } catch (err) {
      setEnrolError(err instanceof ApiError ? err.message : 'Unable to enrol');
    } finally {
      setEnrolSubmitting(false);
    }
  }

  const streams = (streamsQuery.data?.streams ?? []).filter(
    (s) => s.id === 'stream-computer-science',
  );
  const streamOptions =
    streams.length > 0
      ? streams.map((s) => ({ value: s.id, label: s.name }))
      : [{ value: 'stream-computer-science', label: 'Computer Science' }];
  const HIDDEN_COURSE_IDS = new Set([
    'course-ts-fullstack',
    'course-mern-react',
    'course-aiml-python',
    'course-cloud-devops',
    'course-cybersecurity',
  ]);
  const courses = (coursesQuery.data?.courses ?? [])
    .filter((c) => !HIDDEN_COURSE_IDS.has(c.id))
    .filter((c) => {
      if (enrollmentFilter === 'enrolled') return enrolledIds.has(c.id);
      if (enrollmentFilter === 'not_enrolled') return !enrolledIds.has(c.id);
      return true;
    });

  return (
    <PageSection
      title="Explore Catalogue"
      description="Discover stream-led and standalone courses, skills, qualifications, and regional career metadata."
      stageTag="Step 07"
    >
      <Alert tone="info" title="Regional & Qualification Note">
        Study durations, qualifications, and career mappings are initial curated guidance and vary
        by country. Always check the region, source, and last-reviewed date on each listing.
      </Alert>

      {enrolNotice && <Alert tone="success">{enrolNotice}</Alert>}
      {enrolError && <Alert tone="error">{enrolError}</Alert>}

      <Card>
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-3">
          <Select
            label="Filter by Stream"
            value={streamId}
            onChange={(e) => setStreamId(e.target.value)}
            options={streamOptions}
          />
          <Select
            label="Filter by Enrollment"
            value={enrollmentFilter}
            onChange={(e) =>
              setEnrollmentFilter(e.target.value as 'all' | 'enrolled' | 'not_enrolled')
            }
            options={[
              { value: 'all', label: 'All Courses' },
              { value: 'enrolled', label: 'Enrolled' },
              { value: 'not_enrolled', label: 'Not Enrolled' },
            ]}
          />
          <div className="flex flex-wrap items-end justify-end gap-2 pb-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setStreamId('stream-computer-science');
                setEnrollmentFilter('all');
              }}
            >
              Showing CS Specializations
            </Button>
          </div>
        </CardContent>
      </Card>

      {streamId === 'stream-computer-science' && (
        <CsSpecializationExplorer enrollmentFilter={enrollmentFilter} />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {courses.map((course, idx) => {
          const isEnrolled = enrolledIds.has(course.id);
          const isExpanded = expandedCourseId === course.id;
          const courseTints = [
            'neu-tint-sky',
            'neu-tint-peach',
            'neu-tint-mint',
            'neu-tint-lavender',
            'neu-tint-amber',
          ] as const;
          const tintClass = courseTints[idx % courseTints.length];
          return (
            <Card
              key={course.id}
              className={`overflow-hidden ${isExpanded ? 'md:col-span-2 ring-2 ring-[#2563EB]' : ''}`}
            >
              <div
                className={`${tintClass} mx-5 mt-5 rounded-2xl px-5 py-4 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider">
                      Computer Science Course
                    </p>
                    <h3 className="mt-0.5 text-lg font-bold">{course.title}</h3>
                    <p className="mt-1 text-xs opacity-90">{course.summary}</p>
                  </div>
                  <Badge tone="brand">Computer Science</Badge>
                </div>
              </div>
              <CardContent className="space-y-3 text-sm text-slate-700">
                <div className="flex flex-wrap gap-1.5">
                  {course.skills.map((skill) => (
                    <Badge key={skill} tone="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <span>Duration: {course.durationHours} hrs</span>
                  <span>Level: {course.difficulty}</span>
                  <span>Region: {course.region}</span>
                  <span>
                    Cost:{' '}
                    {course.estimatedCost === 0
                      ? 'Free'
                      : `${course.currency} ${course.estimatedCost}`}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Source: {course.source} &middot; Reviewed:{' '}
                  {new Date(course.lastReviewedAt).toLocaleDateString()}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant={isExpanded ? 'secondary' : 'outline'}
                    onClick={() => setExpandedCourseId(isExpanded ? null : course.id)}
                  >
                    {isExpanded ? 'Hide Syllabus' : 'View Syllabus'}
                  </Button>
                  <Button
                    size="sm"
                    variant={isEnrolled ? 'secondary' : 'primary'}
                    disabled={isEnrolled}
                    onClick={() => setPendingEnrolCourse({ id: course.id, title: course.title })}
                  >
                    {isEnrolled ? 'Enrolled' : 'Enroll'}
                  </Button>
                  {isExpanded && (
                    <Button size="sm" variant="outline" onClick={() => setExpandedCourseId(null)}>
                      Cancel
                    </Button>
                  )}
                  {isEnrolled && (
                    <Link
                      to="/lesson-workspace"
                      className="tactile-pill-neutral inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold"
                    >
                      Start Course
                    </Link>
                  )}
                </div>

                {isExpanded && (
                  <div className="mt-4 space-y-3 border-t border-[#EAE8E2] pt-4 text-xs">
                    {course.prerequisites.length > 0 && (
                      <div>
                        <span className="font-semibold text-[#1E2422]">Prerequisites: </span>
                        <span className="text-[#3F4643]">{course.prerequisites.join(', ')}</span>
                      </div>
                    )}
                    <div>
                      <p className="mb-1.5 font-semibold text-[#1E2422]">
                        Course Modules &amp; Syllabus
                      </p>
                      <div className="space-y-2">
                        {course.modules.map((mod) => (
                          <div
                            key={mod.id}
                            className="rounded-xl border border-[#DFDDD7] bg-[#FAF9F6] p-3"
                          >
                            <p className="font-semibold text-[#1E2422]">{mod.title}</p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#3F4643]">
                              {mod.lessons.map((lesson) => (
                                <li key={lesson.id}>
                                  {lesson.title} ({lesson.durationMinutes} min)
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <ConfirmTextModal
        open={Boolean(pendingEnrolCourse)}
        title="Confirm Course Enrollment"
        description={
          pendingEnrolCourse
            ? `Are you sure you want to enroll in "${pendingEnrolCourse.title}"?`
            : ''
        }
        confirmLabel="Confirm Enrollment"
        isPending={enrolSubmitting}
        onCancel={() => setPendingEnrolCourse(null)}
        onConfirm={() => {
          if (pendingEnrolCourse) {
            return handleEnrol(pendingEnrolCourse.id, pendingEnrolCourse.title);
          }
        }}
      />
    </PageSection>
  );
}
