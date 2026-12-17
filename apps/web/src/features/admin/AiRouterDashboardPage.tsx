import {
  AI_ROUTER_MODES,
  type AiRouterConfig,
  type AiRouterMetrics,
  type AiRouterMode,
  type AiRouterTaskType,
} from '@focusly/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

interface RouterMetricsResponse {
  metrics: AiRouterMetrics;
  config: AiRouterConfig;
}

export function AiRouterDashboardPage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isAdmin = user?.roles.includes('admin') ?? false;

  const { data, isLoading, error } = useQuery({
    queryKey: ['ai-router-metrics', user?.id],
    queryFn: () => apiRequest<RouterMetricsResponse>('/tutor/router/metrics', { accessToken }),
    enabled: Boolean(isAdmin && accessToken),
  });

  async function handleUpdateRoute(taskType: AiRouterTaskType, mode: AiRouterMode) {
    if (!accessToken) return;
    setNotice(null);
    setActionError(null);
    try {
      await apiRequest('/tutor/router/config', {
        method: 'PUT',
        accessToken,
        body: JSON.stringify({
          taskRoutes: { [taskType]: mode },
        }),
      });
      setNotice(`Updated routing rule: ${taskType} -> ${mode}`);
      await queryClient.invalidateQueries({ queryKey: ['ai-router-metrics'] });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update routing rule.');
    }
  }

  if (!isAdmin) {
    return (
      <PageSection
        title="AI Router Performance Dashboard"
        description="Developer-only telemetry for DIRECT_MODE (Gemma), OPTIMIZED_MODE (Gemini + Cache + Gemma), and RESEARCH_MODE."
      >
        <Alert tone="warning" title="Developer / Admin access required">
          Sign in with an administrator account to inspect AI router latency, Gemini cost savings,
          cache hit rate, validation failures, and configurable routing rules.
        </Alert>
      </PageSection>
    );
  }

  return (
    <PageSection
      title="AI Router Performance Dashboard"
      description="Monitor Gemini API calls, local Gemma 3 4B generation time, prompt cache hit rate, validation failures, and live routing rules."
      stageTag="Developer Telemetry"
    >
      {isLoading && <p className="text-sm text-[#7A5843]">Loading AI Router metrics...</p>}
      {error && (
        <Alert tone="error" title="Could not load metrics">
          {error instanceof Error ? error.message : 'Request failed'}
        </Alert>
      )}
      {notice && <Alert tone="success">{notice}</Alert>}
      {actionError && <Alert tone="error">{actionError}</Alert>}

      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <CardTitle>Total Routed Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#3B2214]">{data.metrics.totalRequests}</p>
                <p className="mt-1 text-xs text-[#7A5843]">
                  Direct: {data.metrics.modeCounts.DIRECT_MODE} &middot; Opt:{' '}
                  {data.metrics.modeCounts.OPTIMIZED_MODE} &middot; Res:{' '}
                  {data.metrics.modeCounts.RESEARCH_MODE}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Gemini vs Ollama Calls</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#3B2214]">
                  {data.metrics.geminiApiCalls} / {data.metrics.ollamaCalls}
                </p>
                <p className="mt-1 text-xs text-[#7A5843]">
                  Tokens: {data.metrics.totalEstimatedTokens}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Prompt Cache Hit Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#3B2214]">
                  {Math.round(data.metrics.cacheHitRate * 100)}%
                </p>
                <p className="mt-1 text-xs text-[#7A5843]">
                  Hits: {data.metrics.cacheHits} &middot; Misses: {data.metrics.cacheMisses}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Latency &amp; Reliability</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#3B2214]">
                  {data.metrics.averageProcessingTimeMs} ms
                </p>
                <p className="mt-1 text-xs text-[#7A5843]">
                  Ollama avg: {data.metrics.averageOllamaGenerationMs} ms &middot; Val fails:{' '}
                  {data.metrics.validationFailures} &middot; Errors: {data.metrics.apiErrors}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Configurable Routing Rules</CardTitle>
              <CardDescription>
                Change which task types use DIRECT_MODE (local Gemma only), OPTIMIZED_MODE, or
                RESEARCH_MODE without modifying API endpoints.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {(
                Object.entries(data.config.taskRoutes) as Array<[AiRouterTaskType, AiRouterMode]>
              ).map(([taskType, mode]) => (
                <div
                  key={taskType}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2D2B7] bg-[#FAF4E6] px-4 py-2.5 text-xs"
                >
                  <span className="font-semibold text-[#3B2214]">{taskType}</span>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Route mode for ${taskType}`}
                      value={mode}
                      onChange={(e) => handleUpdateRoute(taskType, e.target.value as AiRouterMode)}
                      className="tactile-input rounded-full px-3 py-1 text-xs font-semibold text-[#3B2214]"
                    >
                      {AI_ROUTER_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Router Events ({data.metrics.recentEvents.length})</CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => queryClient.invalidateQueries({ queryKey: ['ai-router-metrics'] })}
                >
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {data.metrics.recentEvents.length === 0 ? (
                <p className="text-[#7A5843]">No routed AI requests recorded yet.</p>
              ) : (
                data.metrics.recentEvents.map((evt, idx) => (
                  <div
                    key={`${evt.timestamp}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2D2B7] p-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="brand">{evt.mode}</Badge>
                      <span className="font-semibold">{evt.taskType}</span>
                      {evt.cacheHit && <Badge tone="success">Cache Hit</Badge>}
                      {evt.usedFallbackTemplate && <Badge tone="warning">Fallback Template</Badge>}
                    </div>
                    <span className="text-[#7A5843]">
                      {evt.processingTimeMs}ms (Ollama: {evt.ollamaGenerationMs}ms) &middot;{' '}
                      {evt.usedGemini ? 'Gemini used' : 'Local only'}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PageSection>
  );
}
