import type { CognitiveGameDefinition, GameParticipationRecord } from '@focusly/shared';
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
} from '../../components/ui/index.js';
import { ApiError, apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { BRAIN_GAMES, BRAIN_GAME_CATEGORIES, type BrainGameCategory } from './brainGames.data.js';

function BrainGameThumbnail({
  category,
  name,
  accentBg,
  accentText,
}: {
  category: BrainGameCategory;
  name: string;
  accentBg: string;
  accentText: string;
}) {
  return (
    <div
      className={`relative flex h-28 w-full items-center justify-between overflow-hidden rounded-xl border border-[#E5D9CA] bg-gradient-to-br ${accentBg} px-4`}
      role="img"
      aria-label={`${name} representative visual`}
    >
      <div className="space-y-1">
        <span
          className="inline-block rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
          style={{ color: accentText }}
        >
          {category}
        </span>
        <p className="line-clamp-2 max-w-[180px] text-sm font-bold" style={{ color: accentText }}>
          {name}
        </p>
      </div>
      <svg
        viewBox="0 0 48 48"
        className="h-12 w-12 shrink-0 opacity-85"
        fill="none"
        stroke={accentText}
        strokeWidth="2.5"
        aria-hidden="true"
      >
        {category === 'Memory' && (
          <>
            <rect x="6" y="10" width="16" height="20" rx="3" />
            <rect x="26" y="18" width="16" height="20" rx="3" />
          </>
        )}
        {category === 'Mathematics' && (
          <>
            <path d="M12 16h12M18 10v12M26 30h12M12 32l10-10" strokeLinecap="round" />
          </>
        )}
        {category === 'Logic' && (
          <>
            <rect x="8" y="8" width="14" height="14" rx="3" />
            <rect x="26" y="8" width="14" height="14" rx="3" />
            <rect x="8" y="26" width="14" height="14" rx="3" />
            <rect x="26" y="26" width="14" height="14" rx="3" />
          </>
        )}
        {category === 'Focus' && (
          <>
            <circle cx="24" cy="24" r="16" />
            <circle cx="24" cy="24" r="8" />
            <circle cx="24" cy="24" r="2" fill={accentText} />
          </>
        )}
        {category === 'Reflexes' && (
          <>
            <path d="M26 6L12 26h11l-3 16 16-22H25l1-14z" strokeLinejoin="round" />
          </>
        )}
      </svg>
    </div>
  );
}

export function GamesPage() {
  const { accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<BrainGameCategory | 'All'>('All');

  const gamesQuery = useQuery({
    queryKey: ['games', user?.id],
    queryFn: () => apiRequest<{ games: CognitiveGameDefinition[] }>('/games', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  const historyQuery = useQuery({
    queryKey: ['games', 'history', user?.id],
    queryFn: () =>
      apiRequest<{ history: GameParticipationRecord[] }>('/games/history', { accessToken }),
    enabled: Boolean(user && accessToken),
  });

  async function handleCompletePractice(game: CognitiveGameDefinition) {
    if (!accessToken) return;
    setNotice(null);
    setError(null);
    try {
      await apiRequest(`/games/${game.id}/sessions`, {
        method: 'POST',
        accessToken,
        body: JSON.stringify({
          durationSeconds: game.estimatedMinutes * 60,
          score: 85,
        }),
      });
      setNotice(`Recorded optional practice session for "${game.title}".`);
      await queryClient.invalidateQueries({ queryKey: ['games', 'history'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to record game session');
    }
  }

  const games = gamesQuery.data?.games ?? [];
  const history = historyQuery.data?.history ?? [];
  const filteredBrainGames =
    selectedCategory === 'All'
      ? BRAIN_GAMES
      : BRAIN_GAMES.filter((g) => g.category === selectedCategory);

  return (
    <PageSection
      title="Cognitive Practice Games"
      description="Optional focus, memory, logic, and reasoning exercises to support your daily study."
      stageTag="Cognitive Practice"
    >
      <Alert tone="info" title="Non-Clinical Practice Notice">
        These cognitive practice activities and Brain Games are optional skill-building exercises
        kept separate from Focusly&apos;s academic assessments. They are{' '}
        <strong>not clinical tests</strong> and do not make psychometric or medical diagnoses.
      </Alert>

      {!user && (
        <Alert tone="warning" title="Sign in to save progress">
          <Link to="/login" className="font-semibold underline">
            Sign in
          </Link>{' '}
          to record cognitive game practice sessions to your profile.
        </Alert>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {/* Brain Games / Cognitive Training Section */}
      <Card>
        <CardHeader>
          <CardTitle>Brain Games / Cognitive Training</CardTitle>
          <CardDescription>
            Recommended external browser games for memory, mathematics, logic, focus, and reflexes.
            Opening or installing any browser extension from a store listing is completely optional,
            and Focusly does not track external in-game scores.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Brain Games categories">
            {(['All', ...BRAIN_GAME_CATEGORIES] as const).map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={selectedCategory === cat ? 'primary' : 'outline'}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredBrainGames.map((game) => (
              <div
                key={game.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-[#FAF9F6] p-4"
              >
                <div className="space-y-3">
                  <BrainGameThumbnail
                    category={game.category}
                    name={game.name}
                    accentBg={game.accentBg}
                    accentText={game.accentText}
                  />

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#1E2422]">{game.name}</h3>
                      <Badge tone="brand">{game.category}</Badge>
                    </div>
                    <p className="text-xs text-[#5E6562]">{game.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {game.skills.map((skill) => (
                      <Badge key={skill} tone="neutral">
                        {skill}
                      </Badge>
                    ))}
                  </div>

                  <p className="text-[11px] text-[#7A6A5E]">{game.extensionNote}</p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={game.playUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile-pill-mint inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  >
                    Play Game ↗
                  </a>
                  <a
                    href={game.storeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile-pill-neutral inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  >
                    View in Store ↗
                  </a>
                  {game.alternativeStoreUrl && (
                    <a
                      href={game.alternativeStoreUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center rounded-full border border-[#DFD2C3] bg-white px-3 py-1 text-[11px] font-semibold text-[#9A4B2C] hover:border-[#C26945]"
                    >
                      {game.alternativeStoreName ?? 'Alternative Store'} ↗
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {games.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {games.map((g) => (
            <Card key={g.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle>{g.title}</CardTitle>
                    <CardDescription>{g.skillFocus}</CardDescription>
                  </div>
                  <Badge tone="neutral">~{g.estimatedMinutes} min</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-[#7A5843]">
                <p>{g.disclaimer}</p>
                <Button size="sm" variant="outline" onClick={() => handleCompletePractice(g)}>
                  Record Practice Session
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Practice Participation ({history.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-[#5C3A27]">
            {history.map((h) => (
              <div key={h.id} className="rounded-2xl border border-[#E2D2B7] p-2.5">
                <span className="font-semibold">{h.skillFocus}</span> &middot; Score {h.score}%
                &middot; {h.nonClinicalNote}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
