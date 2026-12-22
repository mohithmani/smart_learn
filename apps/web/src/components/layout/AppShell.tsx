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
import { Badge, Button, PencilSproutDoodle, SkipLink } from '../ui/index.js';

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
      className="flex min-h-screen gap-2 p-0 text-[#344363] md:h-screen md:overflow-hidden md:pl-2"
      data-low-bandwidth={lowBandwidthMode ? 'true' : 'false'}
    >
      <SkipLink targetId="main-content" />

      {/* Separate Left Floating Dark Navigation Dock (Static, Top-Aligned) */}
      <aside
        aria-label="Quick icon navigation"
        className="hidden shrink-0 flex-col items-center justify-start pt-2 md:flex md:h-full"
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

      {/* Main Sketchbook Paper Window */}
      <div className="neu-window flex min-w-0 flex-1 flex-col overflow-hidden rounded-none border-y-0 border-r-0 md:h-full md:rounded-l-[20px]">
        <div className="flex min-h-0 flex-1">
          {/* Layered Inner Sidebar (Independent Scroll) */}
          <aside
            id="desktop-sidebar"
            aria-hidden={!sidebarOpen}
            className={`hidden shrink-0 border-[#133478]/20 transition-all duration-200 ease-in-out md:flex md:h-full md:flex-col ${
              sidebarOpen
                ? 'w-72 overflow-y-auto border-r-2 border-dashed px-4 py-4 opacity-100'
                : 'w-0 overflow-hidden border-r-0 px-0 py-4 opacity-0'
            }`}
          >
            {sidebarOpen && (
              <div className="flex flex-col gap-5">
                {/* Colored-Pencil Brand Header */}
                <div className="flex items-center justify-between px-1">
                  <span className="font-sketch inline-flex items-center gap-1 text-lg font-bold tracking-wider">
                    <span className="pencil-fill-blue">FOCUS</span>
                    <span className="pencil-fill-green">LY</span>
                    <PencilSproutDoodle className="h-5 w-5" />
                  </span>
                </div>

                {/* User Identity Block */}
                <div className="flex items-center gap-3 rounded-2xl border-2 border-[#1D3F8B]/20 bg-white px-3 py-2.5 shadow-[2px_3px_0px_rgba(29,63,139,0.08)]">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#1D3F8B] bg-[#E8F5DF] text-xs font-bold text-[#1D3F8B]">
                    {initials || 'FL'}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1D3F8B]">
                      {user?.displayName ?? 'Focusly Learner'}
                    </p>
                    <p className="truncate text-xs text-[#4E5F80]">
                      {user?.email ?? 'Sign in to sync progress'}
                    </p>
                  </div>
                </div>

                <nav aria-label="Primary navigation">{renderNavLinks()}</nav>
              </div>
            )}
          </aside>

          {/* Right Layered Content Area (Independent Main Workspace Scroll) */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <header className="shrink-0 border-b-2 border-dashed border-[#133478]/20 bg-white/80 px-4 py-3 backdrop-blur-sm sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#133478] bg-[#4F9B27] text-white shadow-[2px_2px_0px_#133478] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F9B27]"
                    aria-expanded={mobileMenuOpen}
                    aria-controls="mobile-navigation"
                    aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                  >
                    {mobileMenuOpen ? (
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <NavLink
                    to="/overview"
                    className="group flex items-center gap-2 rounded-xl px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#27282C]"
                  >
                    <img
                      src="/focusly-logo.jpg"
                      alt=""
                      aria-hidden="true"
                      className="-my-2 h-14 w-14 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-16 sm:w-16"
                    />
                    <span className="font-sketch text-2xl font-bold tracking-wide">
                      <span className="pencil-fill-blue">FOCUS</span>
                      <span className="pencil-fill-green">LY</span>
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
              className="min-h-0 min-w-0 flex-1 px-4 py-6 sm:px-6 md:overflow-y-auto lg:px-8 focus:outline-none"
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
