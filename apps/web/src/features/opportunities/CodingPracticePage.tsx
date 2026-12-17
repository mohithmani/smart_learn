import {
  CODING_PRACTICE_DIFFICULTIES,
  CSE_SPECIALIZATION_IDS,
  type CodingChallenge,
  type CodingPlatformInfo,
  type CodingPracticeDifficulty,
  type CseSpecializationId,
  type StudentCodingPracticeState,
} from '@focusly/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  Input,
  Select,
} from '../../components/ui/index.js';
import { apiRequest } from '../../lib/apiClient.js';

const SPEC_LABELS: Record<CseSpecializationId, string> = {
  'spec-cs-mern': 'MERN Stack Development',
  'spec-cs-aiml': 'AI & Machine Learning',
  'spec-cs-cloud-devops': 'Cloud Computing & DevOps',
  'spec-cs-cybersecurity': 'Cybersecurity',
};

const DIFFICULTY_LABELS: Record<CodingPracticeDifficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

const PLATFORM_FILTER_OPTIONS = [
  'all',
  'LeetCode',
  'Codeforces',
  'CodeChef',
  'HackerRank',
  'AtCoder',
  'GeeksforGeeks',
  'TryHackMe',
  'KodeKloud',
];

interface RecommendResponse {
  specializationId: CseSpecializationId;
  specializationLabel: string;
  inferredDifficulty: CodingPracticeDifficulty;
  activeDifficulty: CodingPracticeDifficulty;
  searchRequirement: string;
  profileSignals: {
    completedConcepts: string[];
    learningOrWeakConcepts: string[];
    avgMasteryPercent: number;
  };
  challenges: CodingChallenge[];
  platforms: CodingPlatformInfo[];
  state: StudentCodingPracticeState;
}

export function CodingPracticePage() {
  const queryClient = useQueryClient();
  const [specializationId, setSpecializationId] = useState<CseSpecializationId>('spec-cs-mern');
  const [difficultyFilter, setDifficultyFilter] = useState<'auto' | CodingPracticeDifficulty>(
    'auto',
  );
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [allowExternalCloud, setAllowExternalCloud] = useState(false);
  const [activeTab, setActiveTab] = useState<'recommended' | 'saved' | 'completed' | 'history'>(
    'recommended',
  );
  const [editingChallengeId, setEditingChallengeId] = useState<string | null>(null);
  const [selfScore, setSelfScore] = useState('');
  const [timeSpentMinutes, setTimeSpentMinutes] = useState('');
  const [notes, setNotes] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const recommendQuery = useQuery({
    queryKey: [
      'coding-practice-recommend',
      specializationId,
      difficultyFilter,
      platformFilter,
      allowExternalCloud,
    ],
    queryFn: () =>
      apiRequest<RecommendResponse>('/coding-practice/recommend', {
        method: 'POST',
        body: JSON.stringify({
          specializationId,
          difficulty: difficultyFilter === 'auto' ? undefined : difficultyFilter,
          platform: platformFilter === 'all' ? undefined : platformFilter,
          allowExternalCloud,
        }),
      }),
  });

  const interactMutation = useMutation({
    mutationFn: (payload: {
      challenge: CodingChallenge;
      action: 'save' | 'unsave' | 'attempt' | 'complete' | 'record_performance';
      selfScore?: string;
      timeSpentMinutes?: number;
      notes?: string;
    }) =>
      apiRequest<{ state: StudentCodingPracticeState }>('/coding-practice/interact', {
        method: 'POST',
        body: JSON.stringify({
          challengeId: payload.challenge.id,
          challengeTitle: payload.challenge.title,
          platform: payload.challenge.platform,
          relatedConcept: payload.challenge.relatedConcept,
          difficulty: payload.challenge.difficulty,
          action: payload.action,
          selfScore: payload.selfScore,
          timeSpentMinutes: payload.timeSpentMinutes,
          notes: payload.notes,
        }),
      }),
    onSuccess: () => {
      setEditingChallengeId(null);
      setSelfScore('');
      setTimeSpentMinutes('');
      setNotes('');
      void queryClient.invalidateQueries({ queryKey: ['coding-practice-recommend'] });
    },
  });

  const addTodoMutation = useMutation({
    mutationFn: (challenge: CodingChallenge) =>
      apiRequest<{ task: { id: string; title: string } }>('/coding-practice/todo', {
        method: 'POST',
        body: JSON.stringify({
          topicName: challenge.relatedConcept,
          challengeTitle: challenge.title,
          specializationId: challenge.specializationId,
        }),
      }),
    onSuccess: (res) => {
      setFeedbackMsg(`Added "${res.task.title}" to your Learning To-Do list.`);
    },
  });

  const data = recommendQuery.data;
  const state = data?.state;
  const savedSet = new Set(state?.savedChallengeIds ?? []);
  const attemptedSet = new Set(state?.attemptedChallengeIds ?? []);
  const completedSet = new Set(state?.completedChallengeIds ?? []);

  const allChallenges = data?.challenges ?? [];
  const displayedChallenges =
    activeTab === 'saved'
      ? allChallenges.filter((c) => savedSet.has(c.id))
      : activeTab === 'completed'
        ? allChallenges.filter((c) => completedSet.has(c.id))
        : allChallenges;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#3B261D]">Coding Practice &amp; Challenges</h1>
          <p className="text-sm text-[#7A6155]">
            Personalised coding challenges and competitive programming platforms tailored to your
            CSE specialization and skill level—kept separate from hackathons and workshops.
          </p>
        </div>
        <Link
          to="/opportunities"
          className="rounded-xl border border-[#DFD2C3] bg-[#FBF6EE] px-4 py-2 text-xs font-semibold text-[#64483A] hover:border-[#C26945]"
        >
          View Hackathons &amp; Events →
        </Link>
      </div>

      {feedbackMsg ? <Alert tone="success">{feedbackMsg}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Personalised Challenge Filters</CardTitle>
          <CardDescription>
            Gemma 3 4B analyses your Focusly profile, mastery scores, and To-Do topics to recommend
            suitable challenges.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <Select
              label="CSE Specialization"
              value={specializationId}
              onChange={(e) => setSpecializationId(e.target.value as CseSpecializationId)}
              options={CSE_SPECIALIZATION_IDS.map((id) => ({
                value: id,
                label: SPEC_LABELS[id],
              }))}
            />

            <Select
              label="Difficulty Category"
              value={difficultyFilter}
              onChange={(e) =>
                setDifficultyFilter(e.target.value as 'auto' | CodingPracticeDifficulty)
              }
              options={[
                { value: 'auto', label: 'Auto (From My Profile)' },
                ...CODING_PRACTICE_DIFFICULTIES.map((diff) => ({
                  value: diff,
                  label: DIFFICULTY_LABELS[diff],
                })),
              ]}
            />

            <Select
              label="Coding Platform"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              options={PLATFORM_FILTER_OPTIONS.map((p) => ({
                value: p,
                label: p === 'all' ? 'All Platforms' : p,
              }))}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-[#64483A]">
              <input
                type="checkbox"
                checked={allowExternalCloud}
                onChange={(e) => setAllowExternalCloud(e.target.checked)}
                className="rounded border-[#D4C3B2]"
              />
              Allow Gemini cloud search for extra coding challenges
            </label>
            <div className="flex flex-wrap gap-2">
              {(['recommended', 'saved', 'completed', 'history'] as const).map((tab) => (
                <Button
                  key={tab}
                  size="sm"
                  variant={activeTab === tab ? 'primary' : 'secondary'}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab === 'recommended'
                    ? `Recommended (${allChallenges.length})`
                    : tab === 'saved'
                      ? `Saved (${state?.savedChallengeIds.length ?? 0})`
                      : tab === 'completed'
                        ? `Completed (${state?.completedChallengeIds.length ?? 0})`
                        : `Practice History (${state?.practiceHistory.length ?? 0})`}
                </Button>
              ))}
            </div>
          </div>

          {data ? (
            <div className="mt-4 rounded-xl border border-[#E5D9CA] bg-[#FBF6EE] p-3 text-xs text-[#64483A]">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">Detected Level: {data.inferredDifficulty}</Badge>
                <Badge tone="neutral">Active Filter: {data.activeDifficulty}</Badge>
                <Badge tone="neutral">Avg Mastery: {data.profileSignals.avgMasteryPercent}%</Badge>
              </div>
              <p className="mt-2 font-medium text-[#3B261D]">
                Gemma Search Requirement:{' '}
                <span className="font-normal">{data.searchRequirement}</span>
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {activeTab === 'history' ? (
        <Card>
          <CardHeader>
            <CardTitle>Practice History &amp; Self-Recorded Performance</CardTitle>
            <CardDescription>
              Focusly never invents external coding scores—only scores and notes you enter are
              stored.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {state && state.practiceHistory.length > 0 ? (
              <div className="space-y-3">
                {state.practiceHistory.map((item) => (
                  <div
                    key={`${item.challengeId}-${item.updatedAt}`}
                    className="rounded-xl border border-[#E5D9CA] bg-white p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#3B261D]">{item.challengeTitle}</span>
                      <div className="flex gap-2">
                        <Badge tone={item.status === 'completed' ? 'success' : 'warning'}>
                          {item.status}
                        </Badge>
                        <Badge tone="neutral">{item.platform}</Badge>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-[#7A6155]">
                      Concept: {item.relatedConcept} • Difficulty: {item.difficulty}
                      {item.selfScore ? ` • Self Score: ${item.selfScore}` : ''}
                      {item.timeSpentMinutes ? ` • Time: ${item.timeSpentMinutes} mins` : ''}
                    </p>
                    {item.notes ? (
                      <p className="mt-1 text-xs text-[#64483A]">{item.notes}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#7A6155]">
                No coding practice attempts recorded yet. Mark a challenge as attempted or completed
                to track your progress.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {displayedChallenges.map((challenge) => {
            const isSaved = savedSet.has(challenge.id);
            const isAttempted = attemptedSet.has(challenge.id);
            const isCompleted = completedSet.has(challenge.id);
            const isEditing = editingChallengeId === challenge.id;

            return (
              <Card key={challenge.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle>{challenge.title}</CardTitle>
                      <CardDescription>
                        {challenge.platform} • {challenge.programmingLanguage}
                      </CardDescription>
                    </div>
                    <div className="flex gap-1.5">
                      <Badge
                        tone={
                          challenge.difficulty === 'beginner'
                            ? 'success'
                            : challenge.difficulty === 'intermediate'
                              ? 'brand'
                              : 'warning'
                        }
                      >
                        {DIFFICULTY_LABELS[challenge.difficulty]}
                      </Badge>
                      {isCompleted ? <Badge tone="success">Completed</Badge> : null}
                      {!isCompleted && isAttempted ? <Badge tone="warning">Attempted</Badge> : null}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-[#64483A]">
                  <p>{challenge.shortExplanation}</p>
                  <p>
                    <strong className="text-[#3B261D]">Related concept:</strong>{' '}
                    {challenge.relatedConcept}
                  </p>
                  <p>
                    <strong className="text-[#3B261D]">Skills required:</strong>{' '}
                    {challenge.skillsRequired.join(', ')}
                  </p>
                  <p className="rounded-lg bg-[#FBF6EE] p-2 text-[#5B3D30]">
                    <strong className="text-[#3B261D]">Why recommended:</strong>{' '}
                    {challenge.recommendationReason}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <a
                      href={challenge.challengeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-[#C26945] px-3 py-1.5 font-semibold text-white hover:bg-[#a95838]"
                    >
                      Open Challenge ↗
                    </a>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        interactMutation.mutate({
                          challenge,
                          action: isSaved ? 'unsave' : 'save',
                        })
                      }
                    >
                      {isSaved ? 'Saved' : 'Save'}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        interactMutation.mutate({
                          challenge,
                          action: 'attempt',
                        })
                      }
                    >
                      Mark Attempted
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        interactMutation.mutate({
                          challenge,
                          action: 'complete',
                        })
                      }
                    >
                      Mark Completed
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setEditingChallengeId(isEditing ? null : challenge.id)}
                    >
                      Record Performance
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={addTodoMutation.isPending}
                      onClick={() => addTodoMutation.mutate(challenge)}
                    >
                      Add Concept to To-Do
                    </Button>
                  </div>

                  {isEditing ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-[#DFD2C3] bg-[#FBF6EE] p-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Input
                          label="Self Score / Test Cases"
                          placeholder="e.g. 8/10 or Passed 4/5"
                          value={selfScore}
                          onChange={(e) => setSelfScore(e.target.value)}
                        />
                        <Input
                          label="Time Spent (minutes)"
                          type="number"
                          placeholder="e.g. 25"
                          value={timeSpentMinutes}
                          onChange={(e) => setTimeSpentMinutes(e.target.value)}
                        />
                      </div>
                      <Input
                        label="Reflection / Notes"
                        placeholder="What was tricky or needs revision?"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                      <Button
                        size="sm"
                        onClick={() =>
                          interactMutation.mutate({
                            challenge,
                            action: 'record_performance',
                            selfScore: selfScore.trim() || undefined,
                            timeSpentMinutes: timeSpentMinutes
                              ? Number(timeSpentMinutes)
                              : undefined,
                            notes: notes.trim() || undefined,
                          })
                        }
                      >
                        Save Manual Performance
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
          {!recommendQuery.isLoading && displayedChallenges.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>No Matching Challenges</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#7A6155]">
                  No challenges matched the current filter or tab. Try switching tabs or selecting
                  another platform/difficulty.
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}

      <section aria-labelledby="cp-platforms-heading" className="space-y-3 pt-2">
        <div>
          <h2 id="cp-platforms-heading" className="text-xl font-bold text-[#3B261D]">
            Competitive Programming Platforms
          </h2>
          <p className="text-sm text-[#7A6155]">
            Professional coding platforms for DSA, interview preparation, and rated competitive
            programming.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {(data?.platforms ?? []).map((platform) => (
            <Card key={platform.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{platform.name}</CardTitle>
                  <Badge tone="neutral">{platform.suitableSkillLevel.replaceAll('_', ' ')}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[#64483A]">{platform.purpose}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {platform.focusAreas.map((area) => (
                    <Badge key={area} tone="brand">
                      {area}
                    </Badge>
                  ))}
                </div>
                <a
                  href={platform.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block text-xs font-semibold text-[#C26945] underline"
                >
                  Open {platform.name} ↗
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
