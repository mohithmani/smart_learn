import {
  DISCOVERY_OPPORTUNITY_CATEGORIES,
  EVENT_COMPETITION_PLATFORMS,
  HACKATHON_PLATFORMS,
  INTERNSHIP_PLATFORMS,
  type CseSpecializationId,
  type DiscoveredOpportunity,
  type DiscoveryOpportunityCategory,
  type StudentAchievementsState,
  type StudentOpportunityState,
  type StudentSkillLevel,
} from '@focusly/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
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
  Input,
  Select,
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';

interface ProfileMatchedOpportunitiesResponse {
  searchRequirement: string;
  specializationId: CseSpecializationId;
  inferredLevel: StudentSkillLevel;
  events: DiscoveredOpportunity[];
  codingPlatforms: DiscoveredOpportunity[];
  state: StudentOpportunityState;
  profileAnalysis?: {
    enrolledSpecialization: string;
    inferredLevel: StudentSkillLevel;
    avgMasteryPercent: number;
    completedTopics: string[];
    learningOrWeakTopics: string[];
    workingLearningPreference: string | null;
  };
}

const UNIFIED_PLATFORMS = [
  {
    platform: 'Unstop' as const,
    scope: 'Hackathons, Events & Competitions, Internships',
  },
  {
    platform: 'Devpost' as const,
    scope: 'Hackathons',
  },
  {
    platform: 'DoraHacks' as const,
    scope: 'Hackathons',
  },
  {
    platform: 'Internshala' as const,
    scope: 'Events & Competitions, Internships',
  },
];

type UnifiedPlatform = (typeof UNIFIED_PLATFORMS)[number]['platform'];

export function AchievementsPage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [mainSection, setMainSection] = useState<'achievements' | 'opportunities'>('achievements');
  const [activeTab, setActiveTab] = useState<'hackathons' | 'events' | 'internships'>('hackathons');
  const [oppCategoryFilter, setOppCategoryFilter] = useState<DiscoveryOpportunityCategory | ''>('');
  const [allowExternalCloud, setAllowExternalCloud] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Unified platform connection form (Unstop, Devpost, DoraHacks, Internshala)
  const [connectPlatform, setConnectPlatform] = useState<UnifiedPlatform | null>(null);
  const [handleInput, setHandleInput] = useState('');
  const [tokenInput, setTokenInput] = useState('');

  // Add Hackathon form
  const [hackTitle, setHackTitle] = useState('');
  const [hackPlatform, setHackPlatform] = useState<'Unstop' | 'Devpost' | 'DoraHacks' | 'Other'>(
    'Unstop',
  );
  const [hackDate, setHackDate] = useState('');
  const [hackStatus, setHackStatus] = useState<'participated' | 'finalist' | 'winner'>(
    'participated',
  );

  // Add Event / Competition form
  const [evtTitle, setEvtTitle] = useState('');
  const [evtCategory, setEvtCategory] = useState<'event' | 'coding_competition'>(
    'coding_competition',
  );
  const [evtOrganizer, setEvtOrganizer] = useState('');
  const [evtDate, setEvtDate] = useState('');
  const [evtOutcome, setEvtOutcome] = useState('');

  // Add Internship form
  const [internCompany, setInternCompany] = useState('');
  const [internRole, setInternRole] = useState('');
  const [internDomain, setInternDomain] = useState('');
  const [internDuration, setInternDuration] = useState('');
  const [internStartDate, setInternStartDate] = useState('');
  const [internStatus, setInternStatus] = useState<'completed' | 'ongoing'>('completed');

  const achievementsQuery = useQuery({
    queryKey: ['achievements', 'me', user?.id],
    queryFn: () =>
      apiRequest<{ state: StudentAchievementsState }>('/achievements', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const matchedOpportunitiesQuery = useQuery({
    queryKey: ['opportunities', 'profile-matched', user?.id, oppCategoryFilter, allowExternalCloud],
    queryFn: () =>
      apiRequest<ProfileMatchedOpportunitiesResponse>('/opportunities/discover', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          categories: oppCategoryFilter ? [oppCategoryFilter] : undefined,
          allowExternalCloud,
        }),
      }),
    enabled: Boolean(user && accessToken && mainSection === 'opportunities'),
  });

  const oppInteractMutation = useMutation({
    mutationFn: (payload: {
      opportunityId: string;
      action: 'save' | 'interested' | 'registered';
    }) =>
      apiRequest<{ state: StudentOpportunityState }>('/opportunities/discovery/interact', {
        method: 'POST',
        accessToken,
        body: JSON.stringify(payload),
      }),
    onSuccess: (_res, vars) => {
      setNotice(`Marked opportunity as ${vars.action}.`);
      void queryClient.invalidateQueries({ queryKey: ['opportunities', 'profile-matched'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Action failed'),
  });

  const connectMutation = useMutation({
    mutationFn: async (payload: {
      platform: UnifiedPlatform;
      usernameOrHandle: string;
      credentialToken?: string;
    }) => {
      const endpoints: string[] = [];
      if (
        payload.platform === 'Unstop' ||
        payload.platform === 'Devpost' ||
        payload.platform === 'DoraHacks'
      ) {
        endpoints.push('/achievements/platforms/connect');
      }
      if (payload.platform === 'Unstop' || payload.platform === 'Internshala') {
        endpoints.push(
          '/achievements/event-platforms/connect',
          '/achievements/internship-platforms/connect',
        );
      }
      await Promise.all(
        endpoints.map((endpoint) =>
          apiRequest<{ state: StudentAchievementsState }>(endpoint, {
            method: 'POST',
            accessToken,
            body: JSON.stringify(payload),
          }),
        ),
      );
    },
    onSuccess: (_res, vars) => {
      setNotice(`Included ${vars.platform} for progress tracking.`);
      setConnectPlatform(null);
      setHandleInput('');
      setTokenInput('');
      void queryClient.invalidateQueries({ queryKey: ['achievements', 'me'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Unable to connect'),
  });

  const syncMutation = useMutation({
    mutationFn: async (platform: UnifiedPlatform) => {
      const endpoints: string[] = [];
      if (platform === 'Unstop' || platform === 'Devpost' || platform === 'DoraHacks') {
        endpoints.push(`/achievements/platforms/${platform}/sync`);
      }
      if (platform === 'Unstop' || platform === 'Internshala') {
        endpoints.push(
          `/achievements/event-platforms/${platform}/sync`,
          `/achievements/internship-platforms/${platform}/sync`,
        );
      }
      await Promise.all(
        endpoints.map((endpoint) =>
          apiRequest<{ state: StudentAchievementsState }>(endpoint, {
            method: 'POST',
            accessToken,
          }),
        ),
      );
    },
    onSuccess: (_res, platform) => {
      setNotice(`Synced status from ${platform}.`);
      void queryClient.invalidateQueries({ queryKey: ['achievements', 'me'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Sync failed'),
  });

  async function handleAddHackathon(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setNotice(null);
    setError(null);
    try {
      await apiRequest('/achievements/hackathons', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          title: hackTitle,
          platform: hackPlatform,
          date: hackDate,
          status: hackStatus,
        }),
      });
      setHackTitle('');
      setHackDate('');
      setNotice('Added hackathon participation record.');
      await queryClient.invalidateQueries({ queryKey: ['achievements', 'me'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add hackathon');
    }
  }

  async function handleAddEvent(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setNotice(null);
    setError(null);
    try {
      await apiRequest('/achievements/events', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          title: evtTitle,
          category: evtCategory,
          organizer: evtOrganizer,
          date: evtDate,
          outcome: evtOutcome || undefined,
        }),
      });
      setEvtTitle('');
      setEvtOrganizer('');
      setEvtDate('');
      setEvtOutcome('');
      setNotice('Added event / coding competition record.');
      await queryClient.invalidateQueries({ queryKey: ['achievements', 'me'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add event');
    }
  }

  async function handleAddInternship(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setNotice(null);
    setError(null);
    try {
      await apiRequest('/achievements/internships', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          company: internCompany,
          role: internRole,
          domain: internDomain,
          duration: internDuration,
          startDate: internStartDate,
          status: internStatus,
        }),
      });
      setInternCompany('');
      setInternRole('');
      setInternDomain('');
      setInternDuration('');
      setInternStartDate('');
      setNotice('Added internship record.');
      await queryClient.invalidateQueries({ queryKey: ['achievements', 'me'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add internship');
    }
  }

  const state = achievementsQuery.data?.state;
  const eventConnections =
    state?.eventPlatformConnections ??
    EVENT_COMPETITION_PLATFORMS.map((platform) => ({
      platform,
      included: false,
      usernameOrHandle: null,
      hasCredentials: false,
      syncStatus: 'not_included' as const,
      lastSyncedAt: null,
      syncNote: `Provide your ${platform} handle or API/login credentials to include events & competitions.`,
    }));
  const internshipConnections =
    state?.internshipPlatformConnections ??
    INTERNSHIP_PLATFORMS.map((platform) => ({
      platform,
      included: false,
      usernameOrHandle: null,
      hasCredentials: false,
      syncStatus: 'not_included' as const,
      lastSyncedAt: null,
      syncNote: `Provide your ${platform} handle or API/login credentials to include internships attended.`,
    }));
  const connections =
    state?.platformConnections ??
    HACKATHON_PLATFORMS.map((platform) => ({
      platform,
      included: false,
      usernameOrHandle: null,
      hasCredentials: false,
      syncStatus: 'not_included' as const,
      lastSyncedAt: null,
      syncNote: `Provide your ${platform} handle or API/login credentials to include and track daily progress.`,
    }));

  const unifiedConnections = UNIFIED_PLATFORMS.map(({ platform, scope }) => {
    const match =
      connections.find((c) => c.platform === platform) ??
      eventConnections.find((c) => c.platform === platform) ??
      internshipConnections.find((c) => c.platform === platform);
    return {
      platform,
      scope,
      included: match?.included ?? false,
      usernameOrHandle: match?.usernameOrHandle ?? null,
      syncNote:
        match?.syncNote ??
        `Provide your ${platform} handle or login credentials to include and sync progress.`,
    };
  });

  return (
    <PageSection
      title="Achievements & Opportunities"
      description="View your completed achievements (hackathons, events, internships) or explore opportunities matched to your enrolled course, progression, and personalization memory."
      stageTag="Achievements & Opportunities"
    >
      {!user && (
        <Alert tone="warning" title="Sign in to view your achievements & matched opportunities">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to connect platforms, record completed achievements, and see opportunities matched to your
          learning profile.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {/* Platform Connections Login Grid (Unstop, Devpost, DoraHacks, Internshala) */}
      <Card>
        <CardHeader>
          <CardTitle>Platform Connections</CardTitle>
          <CardDescription>
            Connect Unstop, Devpost, DoraHacks, or Internshala with your handle/credentials to sync
            your hackathons, events, competitions, and internships.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {unifiedConnections.map((conn) => (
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
                <p className="text-[11px] font-medium text-[#7A6A5E]">{conn.scope}</p>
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
                      setConnectPlatform(conn.platform);
                      setHandleInput(conn.usernameOrHandle ?? '');
                      setTokenInput('');
                    }}
                  >
                    {conn.included ? 'Update Credentials' : `Include ${conn.platform}`}
                  </Button>
                  {conn.included && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={syncMutation.isPending}
                      onClick={() => syncMutation.mutate(conn.platform)}
                    >
                      Sync Now
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {connectPlatform && (
            <div className="rounded-2xl border border-[#C26945] bg-[#FBF6EE] p-4 space-y-3">
              <p className="text-sm font-bold text-[#3B261D]">
                Include {connectPlatform} — Enter Platform Details
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label={`${connectPlatform} Username / Profile Handle`}
                  placeholder="e.g. mohith_dev"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                />
                <Input
                  label="API Token / Login Credential (Optional)"
                  type="password"
                  placeholder="Stored hashed, never shown in plaintext"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={!handleInput.trim() || connectMutation.isPending}
                  onClick={() =>
                    connectMutation.mutate({
                      platform: connectPlatform,
                      usernameOrHandle: handleInput.trim(),
                      credentialToken: tokenInput.trim() || undefined,
                    })
                  }
                >
                  Save &amp; Include {connectPlatform}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConnectPlatform(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Primary Top Bar: Achievements | Opportunities */}
      <div
        role="tablist"
        aria-label="Achievements and Opportunities sections"
        className="flex flex-wrap gap-2 rounded-2xl border border-[#DFD2C3] bg-[#FBF6EE] p-2"
      >
        {(
          [
            { id: 'achievements', label: 'Achievements' },
            { id: 'opportunities', label: 'Opportunities' },
          ] as const
        ).map((sec) => {
          const isActive = mainSection === sec.id;
          return (
            <Button
              key={sec.id}
              role="tab"
              aria-selected={isActive}
              size="sm"
              variant={isActive ? 'primary' : 'outline'}
              onClick={() => setMainSection(sec.id)}
              className={
                isActive
                  ? '!bg-[linear-gradient(135deg,#2E1065_0%,#7E22CE_32%,#DB2777_68%,#F59E0B_100%)] !text-white !border-fuchsia-200/75 [text-shadow:0_1px_2px_rgba(0,0,0,0.45)] shadow-[0_0_20px_rgba(219,39,119,0.65),0_0_32px_rgba(168,85,247,0.45),0_4px_14px_rgba(245,158,11,0.35)] hover:brightness-110'
                  : '!bg-[linear-gradient(135deg,#FAF5FF_0%,#FDF2F8_55%,#FFFBEB_100%)] !text-[#581C87] !border-fuchsia-300/80 shadow-[0_0_14px_rgba(192,38,211,0.32),0_0_24px_rgba(245,158,11,0.2)] hover:!bg-[linear-gradient(135deg,#F3E8FF_0%,#FCE7F3_55%,#FEF3C7_100%)] hover:shadow-[0_0_22px_rgba(219,39,119,0.5),0_0_30px_rgba(168,85,247,0.35)]'
              }
            >
              {sec.label}
            </Button>
          );
        })}
      </div>

      {mainSection === 'achievements' && (
        <>
          <div
            role="tablist"
            aria-label="Achievements categories"
            className="flex flex-wrap gap-2 rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-2"
          >
            {(
              [
                { id: 'hackathons', label: 'Hackathons' },
                { id: 'events', label: 'Events & Competitions' },
                { id: 'internships', label: 'Internships Attended' },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                size="sm"
                variant={activeTab === tab.id ? 'primary' : 'outline'}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          {/* 1. Hackathons Participated */}
          {activeTab === 'hackathons' && (
            <Card>
              <CardHeader>
                <CardTitle>Hackathons Participated</CardTitle>
                <CardDescription>
                  Record hackathons you have participated in across Unstop, Devpost, DoraHacks, or
                  other platforms.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form
                  className="grid gap-3 rounded-2xl border border-[#EAE8E2] bg-white p-4 sm:grid-cols-5"
                  onSubmit={handleAddHackathon}
                >
                  <Input
                    label="Hackathon Name"
                    placeholder="e.g. Smart India Hackathon"
                    value={hackTitle}
                    onChange={(e) => setHackTitle(e.target.value)}
                    required
                  />
                  <Select
                    label="Platform"
                    value={hackPlatform}
                    onChange={(e) =>
                      setHackPlatform(
                        e.target.value as 'Unstop' | 'Devpost' | 'DoraHacks' | 'Other',
                      )
                    }
                    options={[
                      { value: 'Unstop', label: 'Unstop' },
                      { value: 'Devpost', label: 'Devpost' },
                      { value: 'DoraHacks', label: 'DoraHacks' },
                      { value: 'Other', label: 'Other' },
                    ]}
                  />
                  <Input
                    label="Date"
                    placeholder="e.g. 2026-11-15"
                    value={hackDate}
                    onChange={(e) => setHackDate(e.target.value)}
                    required
                  />
                  <Select
                    label="Status"
                    value={hackStatus}
                    onChange={(e) =>
                      setHackStatus(e.target.value as 'participated' | 'finalist' | 'winner')
                    }
                    options={[
                      { value: 'participated', label: 'Participated' },
                      { value: 'finalist', label: 'Finalist' },
                      { value: 'winner', label: 'Winner' },
                    ]}
                  />
                  <div className="flex items-end">
                    <Button type="submit" size="sm">
                      Add Hackathon
                    </Button>
                  </div>
                </form>

                {(state?.hackathons ?? []).length > 0 && (
                  <div className="space-y-2 text-xs">
                    {(state?.hackathons ?? []).map((h) => (
                      <div
                        key={h.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE8E2] bg-white px-3.5 py-2.5"
                      >
                        <div>
                          <span className="font-semibold text-[#1E2422]">{h.title}</span>
                          <span className="ml-2 text-[#5E6562]">
                            ({h.platform} &middot; {h.date})
                          </span>
                        </div>
                        <Badge tone={h.status === 'winner' ? 'success' : 'brand'}>{h.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 2. Events & Coding Competitions List */}
          {activeTab === 'events' && (
            <Card>
              <CardHeader>
                <CardTitle>Events &amp; Coding Competitions</CardTitle>
                <CardDescription>
                  Track events and coding competitions from Unstop, Internshala, or add records
                  manually.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form
                  className="grid gap-3 rounded-2xl border border-[#EAE8E2] bg-white p-4 sm:grid-cols-5"
                  onSubmit={handleAddEvent}
                >
                  <Input
                    label="Title"
                    placeholder="e.g. CodeChef Starters"
                    value={evtTitle}
                    onChange={(e) => setEvtTitle(e.target.value)}
                    required
                  />
                  <Select
                    label="Category"
                    value={evtCategory}
                    onChange={(e) =>
                      setEvtCategory(e.target.value as 'event' | 'coding_competition')
                    }
                    options={[
                      { value: 'coding_competition', label: 'Coding Competition' },
                      { value: 'event', label: 'Technical Event' },
                    ]}
                  />
                  <Input
                    label="Organizer"
                    placeholder="e.g. CodeChef"
                    value={evtOrganizer}
                    onChange={(e) => setEvtOrganizer(e.target.value)}
                    required
                  />
                  <Input
                    label="Date"
                    placeholder="e.g. 2026-12-01"
                    value={evtDate}
                    onChange={(e) => setEvtDate(e.target.value)}
                    required
                  />
                  <div className="flex items-end">
                    <Button type="submit" size="sm">
                      Add Record
                    </Button>
                  </div>
                </form>

                {(state?.eventsAndCompetitions ?? []).length === 0 ? (
                  <p className="text-xs text-[#5E6562]">
                    No events or coding competitions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {(state?.eventsAndCompetitions ?? []).map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE8E2] bg-white px-3.5 py-2.5"
                      >
                        <div>
                          <span className="font-semibold text-[#1E2422]">{ev.title}</span>
                          <span className="ml-2 text-[#5E6562]">
                            {ev.organizer} &middot; {ev.date}
                          </span>
                        </div>
                        <Badge tone="neutral">{ev.category.replace('_', ' ')}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 3. Internships Attended List */}
          {activeTab === 'internships' && (
            <Card>
              <CardHeader>
                <CardTitle>Internships Attended</CardTitle>
                <CardDescription>
                  Track internships attended from Unstop, Internshala, or add records manually.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form
                  className="grid gap-3 rounded-2xl border border-[#EAE8E2] bg-white p-4 sm:grid-cols-6"
                  onSubmit={handleAddInternship}
                >
                  <Input
                    label="Company"
                    placeholder="e.g. Acme Tech"
                    value={internCompany}
                    onChange={(e) => setInternCompany(e.target.value)}
                    required
                  />
                  <Input
                    label="Role"
                    placeholder="e.g. Software Intern"
                    value={internRole}
                    onChange={(e) => setInternRole(e.target.value)}
                    required
                  />
                  <Input
                    label="Domain"
                    placeholder="e.g. MERN / AI"
                    value={internDomain}
                    onChange={(e) => setInternDomain(e.target.value)}
                    required
                  />
                  <Input
                    label="Duration"
                    placeholder="e.g. 3 months"
                    value={internDuration}
                    onChange={(e) => setInternDuration(e.target.value)}
                    required
                  />
                  <Input
                    label="Start Date"
                    placeholder="e.g. 2026-06-01"
                    value={internStartDate}
                    onChange={(e) => setInternStartDate(e.target.value)}
                    required
                  />
                  <div className="flex items-end gap-2">
                    <Select
                      label="Status"
                      value={internStatus}
                      onChange={(e) => setInternStatus(e.target.value as 'completed' | 'ongoing')}
                      options={[
                        { value: 'completed', label: 'Completed' },
                        { value: 'ongoing', label: 'Ongoing' },
                      ]}
                    />
                    <Button type="submit" size="sm">
                      Add
                    </Button>
                  </div>
                </form>

                {(state?.internships ?? []).length === 0 ? (
                  <p className="text-xs text-[#5E6562]">No internships recorded yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {(state?.internships ?? []).map((intern) => (
                      <div
                        key={intern.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE8E2] bg-white px-3.5 py-2.5"
                      >
                        <div>
                          <span className="font-semibold text-[#1E2422]">
                            {intern.role} at {intern.company}
                          </span>
                          <span className="ml-2 text-[#5E6562]">
                            {intern.domain} &middot; {intern.duration} (Started {intern.startDate})
                          </span>
                        </div>
                        <Badge tone={intern.status === 'completed' ? 'success' : 'brand'}>
                          {intern.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {mainSection === 'opportunities' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Profile-Matched Opportunities</CardTitle>
              <CardDescription>
                Matched automatically by analyzing your enrolled learning course, current mastery
                progression, and stored personalization memory.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Category Filter"
                  value={oppCategoryFilter}
                  onChange={(e) =>
                    setOppCategoryFilter(e.target.value as DiscoveryOpportunityCategory | '')
                  }
                  options={[
                    { value: '', label: 'All Categories' },
                    ...DISCOVERY_OPPORTUNITY_CATEGORIES.map((c) => ({
                      value: c,
                      label: c.replace(/_/g, ' '),
                    })),
                  ]}
                />
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-xs text-[#5C3A27]">
                    <input
                      type="checkbox"
                      checked={allowExternalCloud}
                      onChange={(e) => setAllowExternalCloud(e.target.checked)}
                      className="h-4 w-4 rounded border-[#DFDDD7]"
                    />
                    <span>Allow Gemini cloud search for additional upcoming opportunities</span>
                  </label>
                </div>
              </div>

              {matchedOpportunitiesQuery.data?.profileAnalysis && (
                <div className="rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4 text-xs space-y-2">
                  <p className="font-bold text-[#3B261D]">
                    Analyzed Course &amp; Personalization Memory
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="brand">
                      Course:{' '}
                      {matchedOpportunitiesQuery.data.profileAnalysis.enrolledSpecialization}
                    </Badge>
                    <Badge tone="neutral">
                      Level: {matchedOpportunitiesQuery.data.profileAnalysis.inferredLevel}
                    </Badge>
                    <Badge tone="success">
                      Progression Avg:{' '}
                      {matchedOpportunitiesQuery.data.profileAnalysis.avgMasteryPercent}%
                    </Badge>
                  </div>
                  {matchedOpportunitiesQuery.data.profileAnalysis.completedTopics.length > 0 && (
                    <p className="text-[#3F4643]">
                      <strong>Mastered Concepts:</strong>{' '}
                      {matchedOpportunitiesQuery.data.profileAnalysis.completedTopics.join(', ')}
                    </p>
                  )}
                  {matchedOpportunitiesQuery.data.profileAnalysis.learningOrWeakTopics.length >
                    0 && (
                    <p className="text-[#3F4643]">
                      <strong>Learning / Revision Focus:</strong>{' '}
                      {matchedOpportunitiesQuery.data.profileAnalysis.learningOrWeakTopics.join(
                        ', ',
                      )}
                    </p>
                  )}
                  {matchedOpportunitiesQuery.data.profileAnalysis.workingLearningPreference && (
                    <p className="text-[#3F4643]">
                      <strong>Personalization Style:</strong>{' '}
                      {matchedOpportunitiesQuery.data.profileAnalysis.workingLearningPreference}
                    </p>
                  )}
                  <p className="text-[#5E6562]">
                    <strong>Gemma Search Requirement:</strong>{' '}
                    {matchedOpportunitiesQuery.data.searchRequirement}
                  </p>
                </div>
              )}

              {matchedOpportunitiesQuery.isLoading && (
                <p className="text-sm text-[#5E6562]">
                  Analyzing your course progression and discovering matching opportunities...
                </p>
              )}

              {matchedOpportunitiesQuery.data && (
                <div className="grid gap-4 md:grid-cols-2">
                  {matchedOpportunitiesQuery.data.events.map((opp) => {
                    const oppState = matchedOpportunitiesQuery.data.state;
                    const isSaved = oppState.savedOpportunityIds.includes(opp.id);
                    const isInterested = oppState.interestedOpportunityIds.includes(opp.id);
                    const isRegistered = oppState.registeredOpportunityIds.includes(opp.id);

                    return (
                      <Card key={opp.id}>
                        <CardHeader>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <CardTitle>{opp.eventName}</CardTitle>
                              <CardDescription>
                                {opp.organiser} &middot; {opp.platform} &middot; {opp.mode}
                              </CardDescription>
                            </div>
                            <Badge tone="brand">{opp.category.replace(/_/g, ' ')}</Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-2 text-xs text-[#5E6562]">
                          <p className="text-[#1E2422]">{opp.shortExplanation}</p>
                          <p>
                            <strong>Skills:</strong> {opp.skillsRequired.join(', ')}
                          </p>
                          <p>
                            <strong>Level:</strong> {opp.suitableLevel.replace(/_/g, ' ')} &middot;{' '}
                            <strong>Deadline:</strong> {opp.registrationDeadline}
                          </p>
                          <p className="rounded-lg bg-[#FBF6EE] p-2 text-[#5B3D30]">
                            <strong>Why matched:</strong> {opp.recommendationReason}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-2">
                            <a
                              href={opp.officialRegistrationLink}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-lg bg-[#C26945] px-3 py-1.5 font-semibold text-white hover:bg-[#a95838]"
                            >
                              Official Link ↗
                            </a>
                            <Button
                              size="sm"
                              variant={isSaved ? 'secondary' : 'outline'}
                              onClick={() =>
                                oppInteractMutation.mutate({
                                  opportunityId: opp.id,
                                  action: 'save',
                                })
                              }
                            >
                              {isSaved ? 'Saved' : 'Save'}
                            </Button>
                            <Button
                              size="sm"
                              variant={isInterested ? 'secondary' : 'outline'}
                              onClick={() =>
                                oppInteractMutation.mutate({
                                  opportunityId: opp.id,
                                  action: 'interested',
                                })
                              }
                            >
                              {isInterested ? 'Interested' : 'Mark Interested'}
                            </Button>
                            <Button
                              size="sm"
                              variant={isRegistered ? 'primary' : 'outline'}
                              onClick={() =>
                                oppInteractMutation.mutate({
                                  opportunityId: opp.id,
                                  action: 'registered',
                                })
                              }
                            >
                              {isRegistered ? 'Registered ✓' : 'Confirm Registered'}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PageSection>
  );
}
