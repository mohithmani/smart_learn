import type { AiHallucinationReview, BetaReleaseSummary } from '@focusly/shared';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PageSection } from '../../components/layout/PageSection.js';
import { Alert, Badge, Button, Card } from '../../components/ui/index.js';
import { apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

interface SummaryResponse {
  summary: BetaReleaseSummary;
  reviews: AiHallucinationReview[];
}

export function BetaEvaluationPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const isAdmin = user?.roles.includes('admin') ?? false;

  const { data, isLoading, error } = useQuery({
    queryKey: ['beta-evaluation-summary'],
    queryFn: () => apiRequest<SummaryResponse>('/telemetry/admin/summary'),
    enabled: isAdmin,
  });

  async function handleResolve(
    reviewId: string,
    status: 'verified_hallucination' | 'false_positive' | 'resolved',
  ) {
    setActionError(null);
    try {
      await apiRequest(`/telemetry/admin/ai-reviews/${reviewId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          resolutionNotes: `Reviewed during closed-beta evaluation (${status}).`,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['beta-evaluation-summary'] });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update review.');
    }
  }

  if (!isAdmin) {
    return (
      <PageSection
        title="Closed Beta Evaluation"
        description="Restricted to platform administrators for closed-beta KPI and AI hallucination review."
      >
        <Alert tone="warning" title="Admin access required">
          Sign in with an administrator account to view closed-beta release metrics and
          hallucination reviews.
        </Alert>
      </PageSection>
    );
  }

  return (
    <PageSection
      title="Closed Beta Evaluation & Release Readiness"
      description="Monitor onboarding completion, diagnostic reliability, lesson completion, mastery gain, AI latency, cost per learner, accessibility, and hallucination reviews before catalogue expansion."
    >
      {isLoading && <p className="text-sm text-slate-600">Loading beta evaluation metrics...</p>}
      {error && (
        <Alert tone="error" title="Could not load evaluation summary">
          {error instanceof Error ? error.message : 'Request failed'}
        </Alert>
      )}
      {actionError && (
        <Alert tone="error" title="Review update failed">
          {actionError}
        </Alert>
      )}

      {data && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={data.summary.readyForExpansion ? 'success' : 'warning'}>
              {data.summary.readyForExpansion
                ? 'Ready for Catalogue Expansion'
                : 'Hold Expansion — Gate Criteria Pending'}
            </Badge>
            <span className="text-xs text-slate-500">
              Updated {new Date(data.summary.generatedAt).toLocaleString()}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card title="Active Beta Learners">
              <p className="text-2xl font-semibold text-slate-900">{data.summary.activeLearners}</p>
              <p className="mt-1 text-xs text-slate-600">
                Onboarding: {Math.round(data.summary.onboardingCompletionRate * 100)}%
              </p>
            </Card>
            <Card title="Diagnostics & Lessons">
              <p className="text-2xl font-semibold text-slate-900">
                {Math.round(data.summary.lessonCompletionRate * 100)}%
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Diagnostic reliability: {Math.round(data.summary.diagnosticReliabilityRate * 100)}%
                ({data.summary.diagnosticCompletionCount} completed)
              </p>
            </Card>
            <Card title="Mastery & Accessibility">
              <p className="text-2xl font-semibold text-slate-900">
                +{data.summary.averageMasteryGain.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Accessibility pass rate: {Math.round(data.summary.accessibilityPassRate * 100)}%
              </p>
            </Card>
            <Card title="AI Latency & Cost">
              <p className="text-2xl font-semibold text-slate-900">
                {data.summary.aiMedianLatencyMs} ms
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Cost / learner: ${data.summary.estimatedCostPerLearnerUsd.toFixed(4)}
              </p>
            </Card>
          </div>

          <Card
            title={`AI Hallucination Review Queue (${data.summary.openHallucinationFlags} open / ${data.summary.totalHallucinationFlags} total)`}
          >
            {data.reviews.length === 0 ? (
              <p className="text-sm text-slate-600">
                No AI hallucination flags recorded during closed beta.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {data.reviews.map((rev) => (
                  <li key={rev.id} className="py-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{rev.reason}</span>
                      <Badge tone={rev.status === 'open' ? 'warning' : 'success'}>
                        {rev.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">Prompt: {rev.promptExcerpt}</p>
                    <p className="text-xs text-slate-600">Response: {rev.responseExcerpt}</p>
                    {rev.status === 'open' && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleResolve(rev.id, 'verified_hallucination')}
                        >
                          Verify Hallucination
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleResolve(rev.id, 'false_positive')}
                        >
                          False Positive
                        </Button>
                        <Button size="sm" onClick={() => handleResolve(rev.id, 'resolved')}>
                          Mark Resolved
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </PageSection>
  );
}
