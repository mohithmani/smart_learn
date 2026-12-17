import type {
  PublicThreeLevelAssessmentSession,
  SpecializationSyllabus,
  ThreeLevelAnswer,
  ThreeLevelDifficulty,
} from '@focusly/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
  Input,
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

interface CsSpecializationOption {
  specializationId: string;
  name: string;
}

const LEVEL_LABELS: Record<ThreeLevelDifficulty, string> = {
  easy: 'Level 1: Easy (10 Questions)',
  medium: 'Level 2: Medium (10 Questions)',
  difficult: 'Level 3: Difficult (10 Questions)',
};

export function ThreeLevelAssessmentPage() {
  const { specializationId: paramSpecId } = useParams<{ specializationId?: string }>();
  const { accessToken, user } = useAuthStore();

  const [specializationId, setSpecializationId] = useState(paramSpecId ?? 'spec-cs-mern');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({ 1: true });
  const [selectedConceptIds, setSelectedConceptIds] = useState<string[]>([]);
  const [additionalKnowledge, setAdditionalKnowledge] = useState('');
  const [weeklyHours, setWeeklyHours] = useState(8);

  const [session, setSession] = useState<PublicThreeLevelAssessmentSession | null>(null);
  const [localAnswers, setLocalAnswers] = useState<Record<string, ThreeLevelAnswer>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const specsQuery = useQuery({
    queryKey: ['catalog', 'cs-specializations', 'assessment'],
    queryFn: () =>
      apiRequest<{ specializations: CsSpecializationOption[] }>('/catalog/cs-specializations'),
  });

  const syllabusQuery = useQuery({
    queryKey: ['catalog', 'syllabus', specializationId, 'assessment'],
    queryFn: () =>
      apiRequest<{ syllabus: SpecializationSyllabus }>(
        `/catalog/specializations/${specializationId}/syllabus`,
      ),
    enabled: Boolean(specializationId),
  });

  useEffect(() => {
    if (paramSpecId) setSpecializationId(paramSpecId);
  }, [paramSpecId]);

  useEffect(() => {
    if (!accessToken || !user || !specializationId) return;
    let cancelled = false;
    apiRequest<{ session: PublicThreeLevelAssessmentSession | null }>(
      `/assessments/three-level/active/${specializationId}`,
      { accessToken },
    )
      .then((res) => {
        if (cancelled || !res.session) return;
        setSession(res.session);
        const lvl = res.session.currentLevel;
        setLocalAnswers(res.session.levels[lvl].answers ?? {});
        setQuestionIndex(res.session.currentQuestionIndex ?? 0);
      })
      .catch(() => {
        // Ignore if no active session
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, user, specializationId]);

  function toggleConcept(conceptId: string) {
    setSelectedConceptIds((prev) =>
      prev.includes(conceptId) ? prev.filter((id) => id !== conceptId) : [...prev, conceptId],
    );
  }

  async function handleStartAssessment(forceNew = false) {
    setError(null);
    if (!accessToken) {
      setError('Please sign in to start your personalized 3-level knowledge assessment.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ session: PublicThreeLevelAssessmentSession }>(
        '/assessments/three-level/start',
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({
            specializationId,
            selectedConceptIds,
            additionalKnowledge,
            weeklyHours,
            forceNew,
          }),
        },
      );
      setSession(res.session);
      setLocalAnswers(res.session.levels[res.session.currentLevel].answers ?? {});
      setQuestionIndex(res.session.currentQuestionIndex ?? 0);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start 3-level assessment.');
    } finally {
      setLoading(false);
    }
  }

  async function persistAnswersAndMove(nextIndex: number) {
    if (!session || !accessToken) {
      setQuestionIndex(nextIndex);
      return;
    }
    setError(null);
    try {
      const res = await apiRequest<{ session: PublicThreeLevelAssessmentSession }>(
        `/assessments/three-level/${session.id}/answers`,
        {
          method: 'PATCH',
          accessToken,
          body: JSON.stringify({
            level: session.currentLevel,
            currentQuestionIndex: nextIndex,
            answers: localAnswers,
          }),
        },
      );
      setSession(res.session);
      setQuestionIndex(nextIndex);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save answer.');
    }
  }

  async function handleCompleteCurrentLevel() {
    if (!session || !accessToken) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ session: PublicThreeLevelAssessmentSession }>(
        `/assessments/three-level/${session.id}/levels/${session.currentLevel}/complete`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({ answers: localAnswers }),
        },
      );
      setSession(res.session);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to evaluate current level.');
    } finally {
      setLoading(false);
    }
  }

  async function handleContinueToNextLevel() {
    if (!session || !accessToken) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ session: PublicThreeLevelAssessmentSession }>(
        `/assessments/three-level/${session.id}/continue`,
        {
          method: 'POST',
          accessToken,
        },
      );
      setSession(res.session);
      setLocalAnswers(res.session.levels[res.session.currentLevel].answers ?? {});
      setQuestionIndex(0);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to advance to next level.');
    } finally {
      setLoading(false);
    }
  }

  const syllabus = syllabusQuery.data?.syllabus;
  const specs = specsQuery.data?.specializations ?? [];

  const isInProgress =
    session &&
    (session.status === 'easy_in_progress' ||
      session.status === 'medium_in_progress' ||
      session.status === 'difficult_in_progress');

  const isLevelCompleted =
    session && (session.status === 'easy_completed' || session.status === 'medium_completed');

  const currentLevelState = session ? session.levels[session.currentLevel] : null;
  const currentQuestion = currentLevelState?.questions[questionIndex];

  const answeredCount = currentLevelState
    ? currentLevelState.questions.filter((q) => {
        const ans = localAnswers[q.id];
        return (
          (ans?.selectedOptionIds?.length ?? 0) > 0 ||
          Boolean(ans?.textAnswer && ans.textAnswer.trim().length > 0)
        );
      }).length
    : 0;

  return (
    <PageSection
      title="Initial Knowledge Assessment (3 Levels)"
      description="What is your current knowledge level in this specialization? Focusly evaluates your existing knowledge across Easy, Medium, and Difficult levels before building your personalized roadmap."
      stageTag="3-Level Diagnostic"
    >
      {error && <Alert tone="error">{error}</Alert>}

      {!session && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>What is your current knowledge level in this specialization?</CardTitle>
              <CardDescription>
                Select the concepts you already know or have previously studied. Focusly will assess
                your understanding across 3 sequential levels (10 Easy, 10 Medium, 10 Difficult)
                using Gemma 3 4B before generating your personalized roadmap.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <Select
                label="Computer Science Specialization"
                value={specializationId}
                onChange={(e) => {
                  setSpecializationId(e.target.value);
                  setSelectedConceptIds([]);
                }}
                options={
                  specs.length > 0
                    ? specs.map((s) => ({ value: s.specializationId, label: s.name }))
                    : [{ value: 'spec-cs-mern', label: 'MERN Stack Development' }]
                }
              />
              <Input
                label="Search Syllabus Concepts"
                placeholder="Search e.g. React, Docker, OWASP..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <Input
                label="Weekly Study Hours"
                type="number"
                min={1}
                max={80}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value) || 8)}
              />
            </CardContent>
          </Card>

          {syllabus && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>{syllabus.name} — Select Known Syllabus Concepts</CardTitle>
                    <CardDescription>
                      Expand modules to explore topics and select any concepts you already know.
                    </CardDescription>
                  </div>
                  <Badge tone="brand">{selectedConceptIds.length} Selected</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {syllabus.levels.map((lvl) => {
                  const matchingTopics = lvl.topics.filter(
                    (t) =>
                      !searchTerm.trim() ||
                      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      t.tools.some((tool) => tool.toLowerCase().includes(searchTerm.toLowerCase())),
                  );
                  if (matchingTopics.length === 0) return null;
                  const open = Boolean(expandedModules[lvl.level]) || Boolean(searchTerm.trim());

                  return (
                    <div
                      key={lvl.level}
                      className="rounded-2xl border border-[#DFDDD7] bg-[#FAF9F6] p-4"
                    >
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() =>
                          setExpandedModules((prev) => ({ ...prev, [lvl.level]: !open }))
                        }
                        className="flex w-full items-center justify-between text-left"
                      >
                        <span className="text-sm font-bold text-[#1E2422]">{lvl.title}</span>
                        <Badge tone="neutral">{open ? 'Hide' : 'Expand'}</Badge>
                      </button>
                      {open && (
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {matchingTopics.map((topic) => {
                            const checked = selectedConceptIds.includes(topic.conceptId);
                            return (
                              <label
                                key={topic.id}
                                className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#E2DFD9] bg-white p-3 text-xs"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleConcept(topic.conceptId)}
                                  className="mt-0.5 h-4 w-4 rounded border-[#DFDDD7]"
                                />
                                <div>
                                  <p className="font-semibold text-[#1E2422]">{topic.title}</p>
                                  <p className="text-[#5E6562]">{topic.description}</p>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="space-y-1.5 pt-2">
                  <label
                    htmlFor="additional-knowledge"
                    className="block text-sm font-semibold text-[#1E2422]"
                  >
                    Have you learned anything else related to this specialization? (Optional)
                  </label>
                  <textarea
                    id="additional-knowledge"
                    rows={3}
                    value={additionalKnowledge}
                    onChange={(e) => setAdditionalKnowledge(e.target.value)}
                    placeholder="Enter technologies, completed courses, programming languages, tools, frameworks, or practical experience..."
                    className="tactile-input w-full rounded-2xl p-3 text-sm text-[#1E2422]"
                  />
                </div>

                <div className="pt-2">
                  <Button disabled={loading} onClick={() => handleStartAssessment(false)}>
                    {loading
                      ? 'Generating Easy Level (10 Questions)...'
                      : 'Start 3-Level Assessment'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {isInProgress && currentQuestion && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{session.specializationName}</CardTitle>
                <CardDescription>{LEVEL_LABELS[session.currentLevel]}</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="brand">
                  Question {questionIndex + 1} of {currentLevelState.questions.length}
                </Badge>
                <Badge tone="neutral">{answeredCount}/10 Answered</Badge>
              </div>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EAE8E2]">
              <div
                className="h-full rounded-full bg-[#8ADEC0] transition-all"
                style={{
                  width: `${((questionIndex + 1) / currentLevelState.questions.length) * 100}%`,
                }}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{currentQuestion.conceptName}</Badge>
              <Badge tone="brand">{currentQuestion.type.replace('_', ' ')}</Badge>
            </div>

            <p className="text-base font-semibold text-[#1E2422]">{currentQuestion.prompt}</p>

            {(currentQuestion.type === 'mcq' || currentQuestion.type === 'multi_select') &&
              currentQuestion.options && (
                <div className="space-y-2">
                  {currentQuestion.options.map((opt) => {
                    const selectedIds = localAnswers[currentQuestion.id]?.selectedOptionIds ?? [];
                    const checked = selectedIds.includes(opt.id);
                    const isMulti = currentQuestion.type === 'multi_select';
                    return (
                      <label
                        key={opt.id}
                        className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#DFDDD7] bg-white px-4 py-3 text-sm"
                      >
                        <input
                          type={isMulti ? 'checkbox' : 'radio'}
                          name={currentQuestion.id}
                          checked={checked}
                          onChange={() => {
                            const nextIds = isMulti
                              ? checked
                                ? selectedIds.filter((id) => id !== opt.id)
                                : [...selectedIds, opt.id]
                              : [opt.id];
                            setLocalAnswers((prev) => ({
                              ...prev,
                              [currentQuestion.id]: {
                                questionId: currentQuestion.id,
                                selectedOptionIds: nextIds,
                              },
                            }));
                          }}
                          className="h-4 w-4"
                        />
                        <span>{opt.text}</span>
                      </label>
                    );
                  })}
                </div>
              )}

            {(currentQuestion.type === 'fill_blank' ||
              currentQuestion.type === 'short_answer' ||
              currentQuestion.type === 'practical_scenario' ||
              currentQuestion.type === 'technical_problem') && (
              <textarea
                rows={currentQuestion.type === 'fill_blank' ? 2 : 4}
                aria-label="Your answer"
                value={localAnswers[currentQuestion.id]?.textAnswer ?? ''}
                onChange={(e) =>
                  setLocalAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.id]: {
                      questionId: currentQuestion.id,
                      textAnswer: e.target.value,
                    },
                  }))
                }
                placeholder="Write a clear technical explanation including reasoning and verification..."
                className="tactile-input w-full rounded-2xl p-3 text-sm text-[#1E2422]"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                variant="outline"
                disabled={questionIndex === 0}
                onClick={() => persistAnswersAndMove(Math.max(0, questionIndex - 1))}
              >
                Previous
              </Button>

              <div className="flex items-center gap-2">
                {questionIndex < currentLevelState.questions.length - 1 ? (
                  <Button
                    onClick={() =>
                      persistAnswersAndMove(
                        Math.min(currentLevelState.questions.length - 1, questionIndex + 1),
                      )
                    }
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    disabled={loading || answeredCount < 10}
                    onClick={handleCompleteCurrentLevel}
                  >
                    {loading
                      ? 'Evaluating Level...'
                      : `Complete ${session.currentLevel.toUpperCase()} Level (10/10)`}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {isLevelCompleted && currentLevelState?.evaluation && (
        <Card>
          <CardHeader>
            <CardTitle className="capitalize">{session.currentLevel} Level Completed!</CardTitle>
            <CardDescription>
              Score: {currentLevelState.evaluation.score} / {currentLevelState.evaluation.maxScore}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert tone="success" title="Level Evaluated">
              Your {session.currentLevel} level responses have been evaluated and saved. Proceed to
              the next difficulty level.
            </Alert>
            <Button disabled={loading} onClick={handleContinueToNextLevel}>
              {loading
                ? 'Loading Next Level...'
                : session.status === 'easy_completed'
                  ? 'Continue to Medium Level'
                  : 'Continue to Difficult Level'}
            </Button>
          </CardContent>
        </Card>
      )}

      {session?.status === 'completed' && session.finalReport && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{session.specializationName} — Final Assessment Results</CardTitle>
                  <CardDescription>
                    Saved to your student knowledge profile for personalized teaching and roadmap
                    generation.
                  </CardDescription>
                </div>
                <Badge tone="success">
                  Overall: {session.finalReport.totalScore} / {session.finalReport.maxScore}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#DFDDD7] bg-[#FAF9F6] p-4">
                <p className="text-xs text-[#5E6562]">Easy Level</p>
                <p className="text-2xl font-bold text-[#1E2422]">
                  {session.finalReport.easyScore} / 10
                </p>
              </div>
              <div className="rounded-2xl border border-[#DFDDD7] bg-[#FAF9F6] p-4">
                <p className="text-xs text-[#5E6562]">Medium Level</p>
                <p className="text-2xl font-bold text-[#1E2422]">
                  {session.finalReport.mediumScore} / 10
                </p>
              </div>
              <div className="rounded-2xl border border-[#DFDDD7] bg-[#FAF9F6] p-4">
                <p className="text-xs text-[#5E6562]">Difficult Level</p>
                <p className="text-2xl font-bold text-[#1E2422]">
                  {session.finalReport.difficultScore} / 10
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Understood &amp; Partial Concepts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-[#172620]">Concepts Understood Well</p>
                  <ul className="mt-1 list-disc pl-4">
                    {session.finalReport.understoodConcepts.length > 0 ? (
                      session.finalReport.understoodConcepts.map((c) => (
                        <li key={c.conceptId}>
                          {c.conceptName} ({c.scorePercentage}%)
                        </li>
                      ))
                    ) : (
                      <li>None demonstrated yet — roadmap starts with fundamentals.</li>
                    )}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#352A0B]">Partially Understood Concepts</p>
                  <ul className="mt-1 list-disc pl-4">
                    {session.finalReport.partialConcepts.length > 0 ? (
                      session.finalReport.partialConcepts.map((c) => (
                        <li key={c.conceptId}>
                          {c.conceptName} ({c.scorePercentage}%)
                        </li>
                      ))
                    ) : (
                      <li>None flagged as partial.</li>
                    )}
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Knowledge Gaps &amp; Starting Point</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-[#36110F]">Concepts Requiring Improvement</p>
                  <ul className="mt-1 list-disc pl-4">
                    {session.finalReport.needsImprovementConcepts.length > 0 ? (
                      session.finalReport.needsImprovementConcepts.map((c) => (
                        <li key={c.conceptId}>
                          {c.conceptName} ({c.scorePercentage}%)
                        </li>
                      ))
                    ) : (
                      <li>None below 40%.</li>
                    )}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#5E6562]">
                    Not Yet Demonstrated (Insufficient Evidence)
                  </p>
                  <p className="mt-1 text-[#5E6562]">
                    {session.finalReport.insufficientEvidenceConcepts.length} syllabus concept(s)
                    were not assessed in this session and will be verified as you progress.
                  </p>
                </div>
                <Alert tone="info" title="Recommended Starting Point">
                  {session.finalReport.recommendedStartingTopicTitle}
                </Alert>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/roadmap"
              className="tactile-pill-mint inline-flex items-center rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              View Personalized Learning Roadmap
            </Link>
            <Button variant="outline" onClick={() => handleStartAssessment(true)}>
              Retake Assessment
            </Button>
          </div>
        </div>
      )}
    </PageSection>
  );
}
