import type {
  LearnerProfile,
  RoadmapRecord,
  SpecializationAssessmentLevel,
  SpecializationSyllabus,
} from '@focusly/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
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
  Input,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

interface CsSpecializationCard {
  specializationId: string;
  streamId: string;
  name: string;
  shortDescription: string;
  importantTechnologies: string[];
  careerOpportunities: string[];
  totalEstimatedHours: number;
}

interface RecommendedTopic {
  topicId: string;
  conceptId: string;
  title: string;
  estimatedHours: number;
  reason: string;
}

interface ProgressResponse {
  topicStatuses: Record<string, 'completed' | 'ongoing' | 'upcoming'>;
  roadmap: RoadmapRecord | null;
  recommendedNext: RecommendedTopic[];
}

interface EnrollResponse extends ProgressResponse {
  syllabus: SpecializationSyllabus;
}

export function CsSpecializationExplorer({
  enrollmentFilter = 'all',
}: {
  enrollmentFilter?: 'all' | 'enrolled' | 'not_enrolled';
} = {}) {
  const { accessToken, user } = useAuthStore();
  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null);
  const [expandedLevels, setExpandedLevels] = useState<Record<number, boolean>>({ 1: true });
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [assessmentAnswers, setAssessmentAnswers] = useState<
    Record<string, SpecializationAssessmentLevel>
  >({});
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cardsQuery = useQuery({
    queryKey: ['catalog', 'cs-specializations'],
    queryFn: () =>
      apiRequest<{ specializations: CsSpecializationCard[] }>('/catalog/cs-specializations'),
  });

  const profileQuery = useQuery({
    queryKey: ['learners', 'me', 'profile', user?.id],
    queryFn: () =>
      apiRequest<{ profile: LearnerProfile | null }>('/learners/me/profile', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const syllabusQuery = useQuery({
    queryKey: ['catalog', 'syllabus', selectedSpecId],
    queryFn: () =>
      apiRequest<{ syllabus: SpecializationSyllabus }>(
        `/catalog/specializations/${selectedSpecId}/syllabus`,
      ),
    enabled: Boolean(selectedSpecId),
  });

  const progressQuery = useQuery({
    queryKey: ['catalog', 'syllabus-progress', selectedSpecId, user?.id],
    queryFn: () =>
      apiRequest<ProgressResponse>(`/catalog/specializations/${selectedSpecId}/progress`, {
        accessToken,
      }),
    enabled: Boolean(selectedSpecId && user && accessToken),
  });

  function toggleLevel(level: number) {
    setExpandedLevels((prev) => ({ ...prev, [level]: !prev[level] }));
  }

  function toggleTopic(topicId: string) {
    setExpandedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  }

  const [enrolledSpecIds, setEnrolledSpecIds] = useState<Record<string, boolean>>({});
  const [pendingEnrolSpec, setPendingEnrolSpec] = useState<{ id: string; name: string } | null>(
    null,
  );

  async function handleEnrollAndPersonalize(targetSpecId = selectedSpecId) {
    if (!targetSpecId) return;
    setSelectedSpecId(targetSpecId);
    setActionError(null);
    setActionNotice(null);
    if (!accessToken) {
      setActionError(
        'Please sign in first to save this specialization to your profile and generate your personalized roadmap.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<EnrollResponse>(
        `/catalog/specializations/${targetSpecId}/enroll`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({
            answers: assessmentAnswers,
            weeklyHours,
          }),
        },
      );
      setEnrolledSpecIds((prev) => ({ ...prev, [targetSpecId]: true }));
      setPendingEnrolSpec(null);
      setActionNotice(
        `Saved ${res.syllabus.name} to your profile and generated personalized roadmap v${res.roadmap?.version ?? 1}!`,
      );
      await progressQuery.refetch();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Unable to personalize specialization.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkTopicComplete(topicId: string, topicTitle: string) {
    if (!selectedSpecId || !accessToken) return;
    setActionError(null);
    setActionNotice(null);
    try {
      await apiRequest(`/catalog/specializations/${selectedSpecId}/topics/${topicId}/complete`, {
        method: 'POST',
        accessToken,
      });
      setActionNotice(
        `Marked "${topicTitle}" as completed and updated your mastery & recommendations.`,
      );
      await progressQuery.refetch();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update topic progress.');
    }
  }

  const cards = cardsQuery.data?.specializations ?? [];
  const syllabus = syllabusQuery.data?.syllabus;
  const topicStatuses = progressQuery.data?.topicStatuses ?? {};
  const recommendedNext = progressQuery.data?.recommendedNext ?? [];
  const roadmap = progressQuery.data?.roadmap ?? null;

  const allTopicsById = new Map(
    (syllabus?.levels ?? []).flatMap((l) => l.topics).map((t) => [t.id, t]),
  );

  const activeProfileSpecId = profileQuery.data?.profile?.specializationId ?? null;
  const filteredCards = cards.filter((spec) => {
    const enrolled = Boolean(
      enrolledSpecIds[spec.specializationId] || activeProfileSpecId === spec.specializationId,
    );
    if (enrollmentFilter === 'enrolled') return enrolled;
    if (enrollmentFilter === 'not_enrolled') return !enrolled;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#1E2422]">
            Computer Science Specializations
          </h2>
          <p className="text-sm text-[#5E6562]">
            Choose a specialization to explore its 5-level industry syllabus before enrolling.
          </p>
        </div>
        <Badge tone="brand">4 Specializations</Badge>
      </div>

      {cardsQuery.isLoading && (
        <p className="text-sm text-[#5E6562]">Loading Computer Science specializations...</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {filteredCards.length === 0 && !cardsQuery.isLoading && (
          <Card className="md:col-span-2">
            <CardContent className="pt-6 text-sm text-[#5E6562]">
              No courses match the selected enrollment filter.
            </CardContent>
          </Card>
        )}
        {filteredCards.map((spec, idx) => {
          const isSelected = selectedSpecId === spec.specializationId;
          const isEnrolled = Boolean(
            enrolledSpecIds[spec.specializationId] || activeProfileSpecId === spec.specializationId,
          );
          const specTints = [
            'neu-tint-mint',
            'neu-tint-lavender',
            'neu-tint-sky',
            'neu-tint-peach',
            'neu-tint-amber',
          ] as const;
          const tintClass = specTints[idx % specTints.length];

          return (
            <Card
              key={spec.specializationId}
              className={`overflow-hidden ${isSelected ? 'md:col-span-2 ring-2 ring-[#2563EB]' : ''}`}
            >
              <div
                className={`${tintClass} mx-5 mt-5 rounded-2xl px-5 py-4 shadow-[-3px_-3px_8px_rgba(255,255,255,0.85),4px_5px_12px_rgba(148,163,184,0.22)]`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider">
                      CS Specialization
                    </p>
                    <h3 className="mt-0.5 text-lg font-bold">{spec.name}</h3>
                    <p className="mt-1 text-xs opacity-90">{spec.shortDescription}</p>
                  </div>
                  <Badge tone="neutral">{spec.totalEstimatedHours} hrs</Badge>
                </div>
              </div>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#5E6562]">
                    Technologies &amp; Tools
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {spec.importantTechnologies.map((tech) => (
                      <Badge key={tech} tone="neutral">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#5E6562]">
                    Career Opportunities
                  </p>
                  <ul className="list-disc space-y-0.5 pl-4 text-xs text-[#3F4643]">
                    {spec.careerOpportunities.map((career) => (
                      <li key={career}>{career}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant={isSelected ? 'secondary' : 'primary'}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedSpecId(null);
                      } else {
                        setSelectedSpecId(spec.specializationId);
                        setExpandedLevels({ 1: true, 2: false, 3: false, 4: false, 5: false });
                      }
                      setActionError(null);
                      setActionNotice(null);
                    }}
                  >
                    {isSelected ? 'Hide Syllabus' : 'View Syllabus'}
                  </Button>
                  <Button
                    size="sm"
                    variant={isEnrolled ? 'secondary' : 'primary'}
                    disabled={submitting}
                    onClick={() =>
                      setPendingEnrolSpec({ id: spec.specializationId, name: spec.name })
                    }
                  >
                    {isEnrolled ? 'Enrolled' : 'Enroll'}
                  </Button>
                  {isSelected && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedSpecId(null);
                        setActionError(null);
                        setActionNotice(null);
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                  {isEnrolled && (
                    <Link
                      to={`/assessments/three-level/${spec.specializationId}`}
                      className="tactile-pill-neutral inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold"
                    >
                      Start Course
                    </Link>
                  )}
                </div>

                {isSelected && syllabusQuery.isLoading && (
                  <p className="text-xs text-[#5E6562]">Loading syllabus...</p>
                )}

                {isSelected && syllabus && syllabus.specializationId === spec.specializationId && (
                  <div className="mt-4 space-y-5 border-t border-[#EAE8E2] pt-4">
                    <Card>
                      <CardHeader>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <CardTitle>{syllabus.name} — Complete Industry Syllabus</CardTitle>
                            <CardDescription>{syllabus.shortDescription}</CardDescription>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Badge tone="brand">5 Progressive Levels</Badge>
                            <Badge tone="neutral">Est. {syllabus.totalEstimatedHours} hrs</Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {syllabus.specializationId === 'spec-cs-cybersecurity' && (
                          <Alert tone="warning" title="Authorized Lab Requirement">
                            All cybersecurity practical exercises must be executed exclusively in
                            authorized labs and controlled sandbox environments.
                          </Alert>
                        )}

                        {actionNotice && <Alert tone="success">{actionNotice}</Alert>}
                        {actionError && <Alert tone="error">{actionError}</Alert>}

                        <div>
                          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#5E6562]">
                            Capstone Projects
                          </p>
                          <ul className="list-disc space-y-1 pl-5 text-sm text-[#3F4643]">
                            {syllabus.capstoneProjects.map((cap) => (
                              <li key={cap}>{cap}</li>
                            ))}
                          </ul>
                        </div>

                        {recommendedNext.length > 0 && (
                          <div className="rounded-2xl border border-[#94DFC2] bg-[#B6EBD6]/40 p-4">
                            <p className="text-sm font-semibold text-[#172620]">
                              Recommended Next Concepts (Based on Your Mastery)
                            </p>
                            <ul className="mt-2 space-y-1.5 text-xs text-[#1E2422]">
                              {recommendedNext.map((rec) => (
                                <li key={rec.topicId}>
                                  <strong>{rec.title}</strong> ({rec.estimatedHours}h) —{' '}
                                  {rec.reason}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="space-y-3">
                          {syllabus.levels.map((lvl) => {
                            const isLevelOpen = Boolean(expandedLevels[lvl.level]);

                            return (
                              <div
                                key={lvl.level}
                                className="rounded-2xl border border-[#DFDDD7] bg-[#FAF9F6] p-4"
                              >
                                <button
                                  type="button"
                                  aria-expanded={isLevelOpen}
                                  onClick={() => toggleLevel(lvl.level)}
                                  className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
                                >
                                  <div>
                                    <p className="text-sm font-bold text-[#1E2422]">{lvl.title}</p>
                                    <p className="text-xs text-[#5E6562]">{lvl.summary}</p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge tone="neutral">{lvl.estimatedHours} hrs</Badge>
                                    <Badge tone="brand">
                                      {isLevelOpen ? 'Collapse' : 'Expand'}
                                    </Badge>
                                  </div>
                                </button>

                                <p className="mt-2 text-xs font-medium text-[#3F4643]">
                                  Milestone: {lvl.projectMilestone}
                                </p>

                                {isLevelOpen && (
                                  <div className="mt-4 space-y-3 border-t border-[#EAE8E2] pt-3">
                                    {lvl.topics.map((topic) => {
                                      const status = topicStatuses[topic.id] ?? 'upcoming';
                                      const isTopicOpen = Boolean(expandedTopics[topic.id]);
                                      const prereqNames = topic.prerequisites.map(
                                        (pid) => allTopicsById.get(pid)?.title ?? pid,
                                      );

                                      return (
                                        <div
                                          key={topic.id}
                                          className="rounded-2xl border border-[#E2DFD9] bg-white p-4 space-y-2"
                                        >
                                          <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div>
                                              <button
                                                type="button"
                                                aria-expanded={isTopicOpen}
                                                onClick={() => toggleTopic(topic.id)}
                                                className="text-left text-sm font-semibold text-[#1E2422] hover:underline"
                                              >
                                                {topic.title} ({topic.estimatedHours}h)
                                              </button>
                                              <p className="text-xs text-[#5E6562]">
                                                {topic.description}
                                              </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                              <Badge
                                                tone={
                                                  status === 'completed'
                                                    ? 'success'
                                                    : status === 'ongoing'
                                                      ? 'warning'
                                                      : 'neutral'
                                                }
                                              >
                                                {status === 'completed'
                                                  ? 'Completed'
                                                  : status === 'ongoing'
                                                    ? 'Ongoing'
                                                    : 'Upcoming'}
                                              </Badge>
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => toggleTopic(topic.id)}
                                              >
                                                {isTopicOpen ? 'Hide Details' : 'View Topic'}
                                              </Button>
                                            </div>
                                          </div>

                                          <p className="text-xs text-[#5E6562]">
                                            <strong>Prerequisites:</strong>{' '}
                                            {prereqNames.length > 0
                                              ? prereqNames.join(', ')
                                              : 'None (Entry point)'}
                                          </p>

                                          {isTopicOpen && (
                                            <div className="grid gap-3 pt-2 text-xs text-[#3F4643] sm:grid-cols-2">
                                              <div>
                                                <p className="font-semibold text-[#1E2422]">
                                                  Learning Objectives
                                                </p>
                                                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                                  {topic.learningObjectives.map((obj) => (
                                                    <li key={obj}>{obj}</li>
                                                  ))}
                                                </ul>
                                              </div>
                                              <div>
                                                <p className="font-semibold text-[#1E2422]">
                                                  Skills Acquired
                                                </p>
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                  {topic.skills.map((skill) => (
                                                    <Badge key={skill} tone="neutral">
                                                      {skill}
                                                    </Badge>
                                                  ))}
                                                </div>
                                                <p className="mt-2 font-semibold text-[#1E2422]">
                                                  Tools &amp; Technologies
                                                </p>
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                  {topic.tools.map((tool) => (
                                                    <Badge key={tool} tone="brand">
                                                      {tool}
                                                    </Badge>
                                                  ))}
                                                </div>
                                              </div>
                                              <div className="sm:col-span-2">
                                                <p className="font-semibold text-[#1E2422]">
                                                  Practical Exercises
                                                </p>
                                                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                                  {topic.practicalExercises.map((ex) => (
                                                    <li key={ex}>{ex}</li>
                                                  ))}
                                                </ul>
                                              </div>
                                              {user && status !== 'completed' && (
                                                <div className="sm:col-span-2 pt-1">
                                                  <Button
                                                    size="sm"
                                                    onClick={() =>
                                                      handleMarkTopicComplete(topic.id, topic.title)
                                                    }
                                                  >
                                                    Mark Topic Completed
                                                  </Button>
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Select Specialization &amp; Personalize Your Roadmap</CardTitle>
                        <CardDescription>
                          Rate your existing knowledge on Level 1 &amp; 2 concepts so Focusly
                          generates a personalized roadmap separately from the common syllabus.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          {syllabus.levels
                            .slice(0, 2)
                            .flatMap((l) => l.topics)
                            .map((topic) => (
                              <div
                                key={topic.id}
                                className="flex items-center justify-between gap-2 rounded-2xl border border-[#DFDDD7] bg-[#FAF9F6] px-3.5 py-2.5 text-xs"
                              >
                                <span className="font-semibold text-[#1E2422]">{topic.title}</span>
                                <select
                                  aria-label={`Prior knowledge for ${topic.title}`}
                                  value={assessmentAnswers[topic.id] ?? 'none'}
                                  onChange={(e) =>
                                    setAssessmentAnswers((prev) => ({
                                      ...prev,
                                      [topic.id]: e.target.value as SpecializationAssessmentLevel,
                                    }))
                                  }
                                  className="tactile-input rounded-full px-2.5 py-1 text-xs font-semibold text-[#1E2422]"
                                >
                                  <option value="none">New to this</option>
                                  <option value="basic">Basic</option>
                                  <option value="confident">Confident</option>
                                </select>
                              </div>
                            ))}
                        </div>

                        <div className="max-w-xs">
                          <Input
                            label="Weekly Study Hours"
                            type="number"
                            min={1}
                            max={80}
                            value={weeklyHours}
                            onChange={(e) => setWeeklyHours(Number(e.target.value) || 8)}
                          />
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <Button
                            disabled={submitting}
                            onClick={() =>
                              setPendingEnrolSpec({
                                id: spec.specializationId,
                                name: syllabus.name,
                              })
                            }
                          >
                            {submitting
                              ? 'Personalizing Roadmap...'
                              : `Enroll in ${syllabus.name} & Generate Roadmap`}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setSelectedSpecId(null);
                              setActionError(null);
                              setActionNotice(null);
                            }}
                          >
                            Cancel
                          </Button>
                          {isEnrolled && (
                            <Link
                              to={`/assessments/three-level/${syllabus.specializationId}`}
                              className="tactile-pill-neutral inline-flex items-center rounded-full px-5 py-2 text-sm font-semibold"
                            >
                              Start Course
                            </Link>
                          )}
                        </div>

                        {roadmap && (
                          <div className="rounded-2xl border border-[#DFDDD7] bg-[#FAF9F6] p-4 text-xs">
                            <p className="font-semibold text-[#1E2422]">
                              Active Personalized Roadmap (v{roadmap.version}) —{' '}
                              {roadmap.items.length} Topics
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <ConfirmTextModal
        open={Boolean(pendingEnrolSpec)}
        title="Confirm Specialization Enrollment"
        description={
          pendingEnrolSpec ? `Are you sure you want to enroll in "${pendingEnrolSpec.name}"?` : ''
        }
        confirmLabel="Confirm Enrollment"
        isPending={submitting}
        onCancel={() => setPendingEnrolSpec(null)}
        onConfirm={() => {
          if (pendingEnrolSpec) {
            return handleEnrollAndPersonalize(pendingEnrolSpec.id);
          }
        }}
      />
    </div>
  );
}
