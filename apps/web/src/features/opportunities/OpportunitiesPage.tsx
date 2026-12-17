import {
  DISCOVERY_OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_KINDS,
  STUDENT_SKILL_LEVELS,
  type CseSpecializationId,
  type DiscoveredOpportunity,
  type DiscoveryOpportunityCategory,
  type OpportunityRecord,
  type StudentOpportunityState,
  type StudentSkillLevel,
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
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

interface DiscoverResponse {
  searchRequirement: string;
  specializationId: CseSpecializationId;
  inferredLevel: StudentSkillLevel;
  events: DiscoveredOpportunity[];
  codingPlatforms: DiscoveredOpportunity[];
  state: StudentOpportunityState;
}

const CSE_SPEC_OPTIONS: Array<{ value: CseSpecializationId; label: string }> = [
  { value: 'spec-cs-mern', label: 'MERN Stack Development' },
  { value: 'spec-cs-aiml', label: 'Artificial Intelligence & Machine Learning' },
  { value: 'spec-cs-cloud-devops', label: 'Cloud Computing & DevOps' },
  { value: 'spec-cs-cybersecurity', label: 'Cybersecurity' },
];

export function OpportunitiesPage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [kindFilter, setKindFilter] = useState('');
  const [specializationId, setSpecializationId] = useState<CseSpecializationId>('spec-cs-mern');
  const [skillLevel, setSkillLevel] = useState<StudentSkillLevel>('beginner');
  const [categoryFilter, setCategoryFilter] = useState<DiscoveryOpportunityCategory | ''>('');
  const [allowExternalCloud, setAllowExternalCloud] = useState(false);
  const [discoveryResult, setDiscoveryResult] = useState<DiscoverResponse | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const oppQuery = useQuery({
    queryKey: ['opportunities', kindFilter, user?.id],
    queryFn: () => {
      const qs = kindFilter ? `?kind=${encodeURIComponent(kindFilter)}` : '';
      return apiRequest<{ opportunities: OpportunityRecord[] }>(`/opportunities${qs}`, {
        accessToken,
      });
    },
    enabled: Boolean(user && accessToken),
  });

  const savedQuery = useQuery({
    queryKey: ['opportunities', 'saved', user?.id],
    queryFn: () => apiRequest<{ savedIds: string[] }>('/opportunities/saved/me', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const stateQuery = useQuery({
    queryKey: ['opportunities', 'discovery-state', user?.id],
    queryFn: () =>
      apiRequest<{ state: StudentOpportunityState }>('/opportunities/discovery/state', {
        accessToken,
      }),
    enabled: Boolean(user && accessToken),
  });

  const savedSet = new Set(savedQuery.data?.savedIds ?? []);
  const discoveryState = discoveryResult?.state ?? stateQuery.data?.state;

  async function handleDiscover() {
    if (!accessToken) return;
    setNotice(null);
    setError(null);
    setDiscovering(true);
    try {
      const res = await apiRequest<DiscoverResponse>('/opportunities/discover', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          specializationId,
          skillLevel,
          ...(categoryFilter ? { categories: [categoryFilter] } : {}),
          allowExternalCloud,
        }),
      });
      setDiscoveryResult(res);
      await queryClient.invalidateQueries({ queryKey: ['opportunities', 'discovery-state'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to discover opportunities.');
    } finally {
      setDiscovering(false);
    }
  }

  async function handleInteract(
    opportunityId: string,
    action: 'save' | 'interested' | 'registered',
    eventName: string,
  ) {
    if (!accessToken) return;
    setNotice(null);
    setError(null);
    try {
      const res = await apiRequest<{ state: StudentOpportunityState }>(
        '/opportunities/discovery/interact',
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({ opportunityId, action }),
        },
      );
      if (discoveryResult) {
        setDiscoveryResult({ ...discoveryResult, state: res.state });
      }
      setNotice(
        action === 'registered'
          ? `Confirmed your manual registration for "${eventName}".`
          : `Marked "${eventName}" as ${action}.`,
      );
      await queryClient.invalidateQueries({ queryKey: ['opportunities', 'discovery-state'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update opportunity status.');
    }
  }

  async function handleSave(id: string, title: string) {
    setNotice(null);
    setError(null);
    if (!accessToken) return;
    try {
      await apiRequest(`/opportunities/${id}/save`, { method: 'POST', accessToken });
      setNotice(`Saved "${title}".`);
      await queryClient.invalidateQueries({ queryKey: ['opportunities', 'saved'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save opportunity');
    }
  }

  const opportunities = oppQuery.data?.opportunities ?? [];

  return (
    <PageSection
      title="Career Opportunities"
      description="AI-powered CSE opportunity discovery across Hackathons, Workshops, Coding Competitions, and Coding Platforms."
      stageTag="CSE Discovery"
    >
      {!user && (
        <Alert tone="warning" title="Sign in required">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to discover personalised CSE hackathons, workshops, competitions, and coding platforms.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {/* AI-Powered CSE Opportunity Discovery */}
      {user && (
        <Card>
          <CardHeader>
            <CardTitle>AI-Powered CSE Opportunity Discovery</CardTitle>
            <CardDescription>
              Gemma 3 4B analyzes your learning profile to craft a search requirement, and Gemini +
              official platforms (Unstop, Devpost, DoraHacks) surface verified, non-expired matches.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                label="CSE Specialization"
                value={specializationId}
                onChange={(e) => setSpecializationId(e.target.value as CseSpecializationId)}
                options={CSE_SPEC_OPTIONS}
              />
              <Select
                label="Current Skill Level"
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as StudentSkillLevel)}
                options={STUDENT_SKILL_LEVELS.map((l) => ({ value: l, label: l }))}
              />
              <Select
                label="Category Filter"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as DiscoveryOpportunityCategory | '')
                }
                options={[
                  { value: '', label: 'All 4 Categories' },
                  ...DISCOVERY_OPPORTUNITY_CATEGORIES.map((c) => ({
                    value: c,
                    label: c.replace(/_/g, ' '),
                  })),
                ]}
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#5C3A27]">
              <input
                type="checkbox"
                checked={allowExternalCloud}
                onChange={(e) => setAllowExternalCloud(e.target.checked)}
              />
              <span>Allow Gemini cloud search enrichment for additional live opportunities</span>
            </label>

            <Button disabled={discovering} onClick={handleDiscover}>
              {discovering
                ? 'Analyzing Profile & Discovering Opportunities...'
                : 'Discover Personalised Opportunities'}
            </Button>

            {discoveryResult && (
              <div className="space-y-5 pt-2">
                <Alert tone="info" title="Gemma 3 4B Search Requirement">
                  {discoveryResult.searchRequirement}
                </Alert>

                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#3B2214]">
                    Time-Limited Events ({discoveryResult.events.length})
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {discoveryResult.events.map((opp) => {
                      const isSaved = discoveryState?.savedOpportunityIds.includes(opp.id);
                      const isInterested = discoveryState?.interestedOpportunityIds.includes(
                        opp.id,
                      );
                      const isRegistered = discoveryState?.registeredOpportunityIds.includes(
                        opp.id,
                      );
                      return (
                        <Card key={opp.id}>
                          <CardHeader>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <CardTitle>{opp.eventName}</CardTitle>
                                <CardDescription>
                                  {opp.organiser} &middot; Platform: {opp.platform}
                                </CardDescription>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                <Badge tone="brand">{opp.subType}</Badge>
                                <Badge tone="neutral">{opp.suitableLevel}</Badge>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-2.5 text-xs text-[#5C3A27]">
                            <p>{opp.shortExplanation}</p>
                            <div className="flex flex-wrap gap-1">
                              {opp.skillsRequired.map((sk) => (
                                <Badge key={sk} tone="neutral">
                                  {sk}
                                </Badge>
                              ))}
                            </div>
                            <p>
                              <strong>Eligibility:</strong> {opp.eligibility} &middot;{' '}
                              <strong>Mode:</strong> {opp.mode}
                            </p>
                            <p>
                              <strong>Entry Fee:</strong> {opp.entryFee} &middot;{' '}
                              <strong>Prize:</strong> {opp.cashPrize}
                            </p>
                            <p>
                              <strong>Deadline:</strong>{' '}
                              {new Date(opp.registrationDeadline).toLocaleDateString()} &middot;{' '}
                              <strong>Event:</strong> {new Date(opp.eventDate).toLocaleDateString()}
                            </p>
                            <p className="text-[#7A5843]">
                              <strong>Why Recommended:</strong> {opp.recommendationReason}
                            </p>
                            <p className="text-[11px] text-[#7A5843]">
                              Last checked: {new Date(opp.lastCheckedAt).toLocaleString()}
                            </p>
                            <div className="flex flex-wrap gap-2 pt-1">
                              <a
                                href={opp.officialRegistrationLink}
                                target="_blank"
                                rel="noreferrer"
                                className="tactile-pill-mint inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold"
                              >
                                Official Registration
                              </a>
                              <Button
                                size="sm"
                                variant={isSaved ? 'secondary' : 'outline'}
                                onClick={() => handleInteract(opp.id, 'save', opp.eventName)}
                              >
                                {isSaved ? 'Saved' : 'Save'}
                              </Button>
                              <Button
                                size="sm"
                                variant={isInterested ? 'secondary' : 'outline'}
                                onClick={() => handleInteract(opp.id, 'interested', opp.eventName)}
                              >
                                {isInterested ? 'Interested' : 'Mark Interested'}
                              </Button>
                              <Button
                                size="sm"
                                variant={isRegistered ? 'secondary' : 'outline'}
                                onClick={() => handleInteract(opp.id, 'registered', opp.eventName)}
                              >
                                {isRegistered ? 'Registered (Confirmed)' : 'Confirm Registered'}
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>

                {discoveryResult.codingPlatforms.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#3B2214]">
                      Coding Practice Platforms (Always Available)
                    </h3>
                    <div className="grid gap-4 md:grid-cols-2">
                      {discoveryResult.codingPlatforms.map((plat) => (
                        <Card key={plat.id}>
                          <CardHeader>
                            <CardTitle>{plat.eventName}</CardTitle>
                            <CardDescription>
                              {plat.platform} &middot; {plat.entryFee}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-2 text-xs text-[#5C3A27]">
                            <p>{plat.shortExplanation}</p>
                            <p className="text-[#7A5843]">{plat.recommendationReason}</p>
                            <a
                              href={plat.officialRegistrationLink}
                              target="_blank"
                              rel="noreferrer"
                              className="tactile-pill-neutral inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold"
                            >
                              Open Platform
                            </a>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Existing Curated Opportunities List */}
      <Card>
        <CardContent className="max-w-xs pt-4">
          <Select
            label="Filter Curated Listings by Type"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            options={[
              { value: '', label: 'All Types' },
              ...OPPORTUNITY_KINDS.map((k) => ({ value: k, label: k })),
            ]}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {opportunities.map((opp) => {
          const isSaved = savedSet.has(opp.id);
          return (
            <Card key={opp.id}>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle>{opp.title}</CardTitle>
                    <CardDescription>Source: {opp.provider}</CardDescription>
                  </div>
                  <Badge tone="brand">{opp.kind}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-[#5C3A27]">
                <p>
                  <strong>Eligibility:</strong> {opp.eligibility}
                </p>
                <p className="text-xs text-[#7A5843]">
                  Posted: {new Date(opp.postedAt).toLocaleDateString()} &middot; Deadline:{' '}
                  {new Date(opp.expiresAt).toLocaleDateString()}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={opp.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile-pill-neutral inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1.5 text-sm font-semibold"
                  >
                    Official Listing
                  </a>
                  <Button
                    size="sm"
                    variant={isSaved ? 'secondary' : 'primary'}
                    disabled={isSaved}
                    onClick={() => handleSave(opp.id, opp.title)}
                  >
                    {isSaved ? 'Saved' : 'Save Opportunity'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </PageSection>
  );
}
