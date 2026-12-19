import { USER_ROLES, type UserRole } from '@focusly/shared';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Compass,
  Gamepad2,
  GitBranch,
  Home,
  LayoutGrid,
  Menu,
  Shield,
  Sparkles,
  Trophy,
  User,
  Video,
} from 'lucide-react';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { getNavigationForRole, type NavItem } from '../../app/navigation.js';
import { SignInModal } from '../../features/auth/SignInModal.js';
import { apiRequest } from '../../lib/apiClient.js';
import { useAuthStore } from '../../lib/authStore.js';
import { usePreferencesStore } from '../../lib/preferencesStore.js';
import { Badge, Button, SkipLink } from '../ui/index.js';

function NavIcon({
  id,
  className = 'h-[17px] w-[17px] shrink-0',
}: {
  id: string;
  className?: string;
}) {
  switch (id) {
    case 'overview':
      return <Home className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'explore':
      return <Compass className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'my-learning':
      return <BookOpen className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'course-journey':
      return <GitBranch className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'roadmap':
      return <CalendarCheck2 className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'ai-tutor':
      return <Sparkles className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'live-classes':
      return <Video className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'achievements':
      return <Trophy className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'games':
      return <Gamepad2 className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'profile':
      return <User className={className} strokeWidth={1.85} aria-hidden="true" />;
    case 'instructor':
    case 'mentor':
    case 'moderation':
    case 'admin':
      return <Shield className={className} strokeWidth={1.85} aria-hidden="true" />;
    default:
      return <LayoutGrid className={className} strokeWidth={1.85} aria-hidden="true" />;
  }
}

const GROUP_ASSIGNMENTS: Array<{ title: string; ids: string[] }> = [
  { title: 'Learning', ids: ['overview', 'explore', 'my-learning', 'course-journey'] },
  { title: 'Practice & AI', ids: ['roadmap', 'ai-tutor', 'live-classes'] },
  { title: 'Growth & Profile', ids: ['achievements', 'games', 'profile'] },
];

const DOCK_QUICK_ITEMS: Array<{ id: string; label: string; to: string }> = [
  { id: 'overview', label: 'Overview', to: '/overview' },
  { id: 'explore', label: 'Explore Course', to: '/explore' },
  { id: 'my-learning', label: 'My Learning', to: '/my-learning' },
  { id: 'course-journey', label: 'Course Journey', to: '/course-journey' },
  { id: 'ai-tutor', label: 'AI Tutor', to: '/ai-tutor' },
  { id: 'roadmap', label: 'Daily Goals & Routines', to: '/roadmap' },
  { id: 'achievements', label: 'Achievements & Opportunities', to: '/achievements' },
];

const NAV_TINT_BY_ID: Record<string, string> = {
  overview: 'neu-tint-sky',
  explore: 'neu-tint-mint',
  'my-learning': 'neu-tint-lavender',
  'course-journey': 'neu-tint-peach',
  roadmap: 'neu-tint-amber',
  'ai-tutor': 'neu-tint-sky',
  'live-classes': 'neu-tint-peach',
  achievements: 'neu-tint-amber',
  games: 'neu-tint-mint',
  profile: 'neu-tint-lavender',
};

export function AppShell({ children }: PropsWithChildren) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signInModalDismissed, setSignInModalDismissed] = useState(false);
  const location = useLocation();
  const { user, clearSession } = useAuthStore();
  const {
    lowBandwidthMode,
    captionsEnabled,
    previewRole,
    toggleLowBandwidth,
    toggleCaptions,
    setPreviewRole,
  } = usePreferencesStore();

  const activeRole = user?.roles[0] ?? previewRole;
  const navItems = getNavigationForRole(activeRole);
  const isAuthRoute = [
    '/login',
    '/register',
    '/verify-email',
    '/forgot-password',
    '/reset-password',
  ].includes(location.pathname);
  const showSignInModal = !user && !signInModalDismissed && !isAuthRoute;

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session even if network fails
    } finally {
      clearSession();
    }
  }

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const groupedSections: Array<{ title: string; items: NavItem[] }> = [];
  const assignedIds = new Set<string>();

  for (const group of GROUP_ASSIGNMENTS) {
    const items = navItems.filter((item) => item.section === 'core' && group.ids.includes(item.id));
    if (items.length > 0) {
      groupedSections.push({ title: group.title, items });
      items.forEach((i) => assignedIds.add(i.id));
    }
  }

  const remainingCore = navItems.filter(
    (item) => item.section === 'core' && !assignedIds.has(item.id),
  );
  if (remainingCore.length > 0) {
    groupedSections.push({ title: 'More', items: remainingCore });
  }

  const roleItems = navItems.filter((item) => item.section === 'role');
  if (roleItems.length > 0) {
    groupedSections.push({ title: 'Workspace', items: roleItems });
  }

  const initials = (user?.displayName ?? 'Guest Learner')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="space-y-5">
      {groupedSections.map((group) => (
        <div key={group.title} className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold tracking-wide text-[#686A70]">
            {group.title}
          </p>
          <ul className="space-y-1.5" role="list">
            {group.items.map((item) => (
              <li key={item.id}>
                <NavLink
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#27282C] ${
                      isActive ? 'neu-option-active font-semibold' : 'neu-option font-medium'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <motion.span
                      className="flex w-full items-center justify-between gap-2.5"
                      whileTap={lowBandwidthMode ? undefined : { scale: 0.985 }}
                      transition={{ duration: 0.1 }}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl shadow-[-1px_-1px_3px_rgba(255,255,255,0.85),2px_2px_5px_rgba(148,163,184,0.28)] ${
                            NAV_TINT_BY_ID[item.id] ?? 'neu-tint-sky'
                          }`}
                        >
                          <NavIcon id={item.id} className="h-[15px] w-[15px] shrink-0" />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.section === 'role' ? (
                        <Badge tone="brand">Role</Badge>
                      ) : isActive ? (
                        <span
                          aria-hidden="true"
                          className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-br from-[#F3F4F6] to-[#D6D8DB] px-1.5 text-[10px] font-bold text-[#3A3C41] shadow-[inset_1px_1px_2px_rgba(90,92,98,0.28),1px_1px_2px_rgba(255,255,255,0.8)]"
                        >
                          •
                        </span>
                      ) : null}
                    </motion.span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <div
      className="flex min-h-screen gap-3 bg-[#DDE0E6] p-2.5 text-[#18212F] sm:gap-4 sm:p-4 lg:p-5"
      data-low-bandwidth={lowBandwidthMode ? 'true' : 'false'}
    >
      <SkipLink targetId="main-content" />

      {/* Separate Left Floating Dark Navigation Dock */}
      <aside
        aria-label="Quick icon navigation"
        className="hidden shrink-0 flex-col items-center justify-between py-1 md:flex"
      >
        <div className="neu-dock flex flex-col items-center gap-2 rounded-[24px] px-2 py-3">
          <button
            type="button"
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            aria-expanded={sidebarOpen}
            aria-controls="desktop-sidebar"
            aria-label="Toggle navigation sidebar"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="neu-dock-btn mb-2 flex h-10 w-10 items-center justify-center rounded-xl text-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <Menu className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </button>

          {DOCK_QUICK_ITEMS.map((dockItem) => (
            <NavLink
              key={dockItem.id}
              to={dockItem.to}
              title={dockItem.label}
              aria-label={`Quick ${dockItem.label}`}
              className={({ isActive }) =>
                `flex h-10 w-10 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                  isActive ? 'neu-dock-btn-active' : 'neu-dock-btn'
                }`
              }
            >
              <NavIcon id={dockItem.id} className="h-[18px] w-[18px]" />
            </NavLink>
          ))}
        </div>
      </aside>

      {/* Main Floating 3D Neumorphic Window */}
      <div className="neu-window flex min-w-0 flex-1 flex-col overflow-hidden rounded-[28px]">
        <div className="flex flex-1">
          {/* Layered Inner Sidebar */}
          <aside
            id="desktop-sidebar"
            aria-hidden={!sidebarOpen}
            className={`hidden shrink-0 border-black/[0.08] transition-all duration-200 ease-in-out md:flex md:flex-col ${
              sidebarOpen
                ? 'w-72 border-r px-4 py-4 opacity-100'
                : 'w-0 overflow-hidden border-r-0 px-0 py-4 opacity-0'
            }`}
          >
            {sidebarOpen && (
              <div className="sticky top-4 flex flex-col gap-5">
                {/* Clean Brand Header */}
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-extrabold tracking-widest text-[#1D4ED8]">
                    FOCUSLY
                  </span>
                </div>

                {/* User Identity Block */}
                <div className="flex items-center gap-3 px-1">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFFFFF] to-[#E2E8F0] text-xs font-extrabold text-[#1D4ED8] shadow-[-3px_-3px_7px_rgba(255,255,255,0.95),3px_4px_9px_rgba(148,163,184,0.35),inset_1px_1px_0_rgba(255,255,255,1)]">
                    {initials || 'FL'}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1F2024]">
                      {user?.displayName ?? 'Focusly Learner'}
                    </p>
                    <p className="truncate text-xs text-[#63656B]">
                      {user?.email ?? 'Sign in to sync progress'}
                    </p>
                  </div>
                </div>

                <nav aria-label="Primary navigation">{renderNavLinks()}</nav>
              </div>
            )}
          </aside>

          {/* Right Layered Content Area */}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="border-b border-black/[0.07] px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-fuchsia-500 to-amber-500 text-white shadow-[0_6px_16px_rgba(217,70,239,0.42),0_2px_6px_rgba(56,189,248,0.35),inset_0_1.5px_2px_rgba(255,255,255,0.65),inset_0_-2px_4px_rgba(0,0,0,0.22)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
                    aria-expanded={mobileMenuOpen}
                    aria-controls="mobile-navigation"
                    aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                  >
                    {mobileMenuOpen ? (
                      <ArrowRight className="h-4 w-4 drop-shadow-[0_0_8px_rgba(255,255,255,0.95)]" aria-hidden="true" />
                    ) : (
                      <ArrowLeft className="h-4 w-4 drop-shadow-[0_0_8px_rgba(255,255,255,0.95)]" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-fuchsia-500 to-amber-500 text-white shadow-[0_6px_18px_rgba(217,70,239,0.45),0_2px_6px_rgba(56,189,248,0.38),inset_0_1.5px_2px_rgba(255,255,255,0.65),inset_0_-2px_4px_rgba(0,0,0,0.22)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
                    aria-expanded={sidebarOpen}
                    aria-controls="desktop-sidebar"
                    aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                    onClick={() => setSidebarOpen((prev) => !prev)}
                  >
                    {sidebarOpen ? (
                      <ArrowRight className="h-4 w-4 drop-shadow-[0_0_8px_rgba(255,255,255,0.95)]" aria-hidden="true" />
                    ) : (
                      <ArrowLeft className="h-4 w-4 drop-shadow-[0_0_8px_rgba(255,255,255,0.95)]" aria-hidden="true" />
                    )}
                  </button>
                  <NavLink
                    to="/overview"
                    className="group flex items-center gap-2 rounded-xl px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#27282C]"
                  >
                    <svg
                      viewBox="0 0 120 120"
                      className="h-11 w-11 shrink-0 drop-shadow-[0_4px_10px_rgba(37,99,235,0.28)] transition-transform duration-200 group-hover:scale-105"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="focusly-f-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#1d4ed8" />
                          <stop offset="55%" stopColor="#2563eb" />
                          <stop offset="100%" stopColor="#06b6d4" />
                        </linearGradient>
                        <linearGradient id="focusly-cap-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#0f172a" />
                          <stop offset="100%" stopColor="#1e40af" />
                        </linearGradient>
                        <linearGradient id="focusly-orbit-grad" x1="0%" y1="50%" x2="100%" y2="50%">
                          <stop offset="0%" stopColor="#6366f1" />
                          <stop offset="100%" stopColor="#9333ea" />
                        </linearGradient>
                      </defs>
                      {/* Graduation cap */}
                      <polygon points="56,8 88,18 54,28 24,18" fill="url(#focusly-cap-grad)" />
                      <path d="M37 22v11c0 4 34 4 34 0V22" fill="#1e3a8a" />
                      {/* Gold tassel */}
                      <path d="M32 20v20" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                      <polygon points="29,40 35,40 37,50 27,50" fill="#fbbf24" />
                      {/* Main F shape */}
                      <path
                        d="M35 88 L46 36 C48 29 54 26 62 26 H89 C94 26 97 31 94 37 C91 42 84 44 76 44 H62 L59 56 H78 C83 56 86 60 83 66 C80 71 74 72 67 72 H55 L49 88 Z"
                        fill="url(#focusly-f-grad)"
                      />
                      {/* White learner silhouette inside F */}
                      <circle cx="57" cy="46" r="6" fill="#ffffff" />
                      <path
                        d="M36 72 C44 60 53 56 62 56 L82 40 C70 54 60 63 54 71 L51 86 L44 86 L47 71 C43 70 39 71 36 72 Z"
                        fill="#ffffff"
                      />
                      {/* Purple orbit swoosh */}
                      <path
                        d="M24 72 C12 85 26 97 56 86 M72 78 C96 66 108 50 96 44"
                        fill="none"
                        stroke="url(#focusly-orbit-grad)"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                      {/* Gold star */}
                      <path
                        d="M95 16 L97.5 22.5 L104 25 L97.5 27.5 L95 34 L92.5 27.5 L86 25 L92.5 22.5 Z"
                        fill="#fbbf24"
                      />
                      {/* Open book */}
                      <path
                        d="M25 99 C40 94 50 97 58 104 C66 97 76 94 91 99 L94 108 C77 102 66 104 58 111 C50 104 39 102 22 108 Z"
                        fill="#0f172a"
                      />
                      <path
                        d="M28 94 C41 89 50 92 58 98 C66 92 75 89 88 94 L89 98 C76 94 66 96 58 102 C50 96 40 94 27 98 Z"
                        fill="#0ea5e9"
                      />
                    </svg>
                    <span className="text-lg font-black tracking-tight text-[#1F2024]">
                      FOCUSLY
                    </span>
                  </NavLink>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={lowBandwidthMode ? 'primary' : 'outline'}
                    size="sm"
                    aria-pressed={lowBandwidthMode}
                    onClick={toggleLowBandwidth}
                  >
                    {lowBandwidthMode ? 'Low-Bandwidth: On' : 'Low-Bandwidth: Off'}
                  </Button>
                  <Button
                    variant={captionsEnabled ? 'primary' : 'outline'}
                    size="sm"
                    aria-pressed={captionsEnabled}
                    onClick={toggleCaptions}
                  >
                    {captionsEnabled ? 'Captions: On' : 'Captions: Off'}
                  </Button>
                  {user ? (
                    <div className="flex items-center gap-2">
                      <Badge tone="brand">{user.displayName}</Badge>
                      <Button variant="outline" size="sm" onClick={handleLogout}>
                        Sign out
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-[#484A4F]">
                        <span>Role:</span>
                        <select
                          aria-label="Preview navigation role"
                          value={previewRole}
                          onChange={(e) => setPreviewRole(e.target.value as UserRole)}
                          className="tactile-input rounded-2xl px-3 py-1.5 text-xs font-semibold text-[#1F2024] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#27282C]"
                        >
                          {USER_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Link
                        to="/login"
                        className="tactile-pill-neutral inline-flex min-h-[36px] items-center rounded-2xl px-4 py-1.5 text-sm font-semibold hover:brightness-[1.02]"
                      >
                        Sign in
                      </Link>
                      <Link
                        to="/register"
                        className="tactile-pill-mint inline-flex min-h-[36px] items-center rounded-2xl px-4 py-1.5 text-sm font-semibold hover:brightness-110"
                      >
                        Register
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </header>

            {mobileMenuOpen && (
              <div
                className="border-b border-black/[0.08] px-4 py-4 md:hidden"
                id="mobile-navigation"
              >
                <nav aria-label="Mobile navigation">
                  {renderNavLinks(() => setMobileMenuOpen(false))}
                </nav>
              </div>
            )}

            <main
              id="main-content"
              tabIndex={-1}
              className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 focus:outline-none"
            >
              {children}
            </main>
          </div>
        </div>
      </div>

      <SignInModal open={showSignInModal} onClose={() => setSignInModalDismissed(true)} />
    </div>
  );
}
