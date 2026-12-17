import type { UserRole } from '@focusly/shared';

export interface NavItem {
  id: string;
  label: string;
  to: string;
  roles: UserRole[];
  section: 'core' | 'role';
}

/**
 * Role-aware navigation items.
 * Main learner areas: Overview, Explore, My Learning, Roadmap, AI Tutor,
 * Live Classes, Opportunities, Games, Profile.
 */
export const NAVIGATION_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    to: '/overview',
    roles: ['learner', 'instructor', 'mentor', 'moderator', 'admin'],
    section: 'core',
  },
  {
    id: 'explore',
    label: 'Explore Course',
    to: '/explore',
    roles: ['learner', 'instructor', 'mentor', 'admin'],
    section: 'core',
  },
  {
    id: 'my-learning',
    label: 'My Learning',
    to: '/my-learning',
    roles: ['learner'],
    section: 'core',
  },
  {
    id: 'course-journey',
    label: 'Course Journey',
    to: '/course-journey',
    roles: ['learner', 'mentor'],
    section: 'core',
  },
  {
    id: 'roadmap',
    label: 'Daily Goals & Routines',
    to: '/roadmap',
    roles: ['learner', 'mentor'],
    section: 'core',
  },
  {
    id: 'ai-tutor',
    label: 'AI Tutor',
    to: '/ai-tutor',
    roles: ['learner'],
    section: 'core',
  },
  {
    id: 'live-classes',
    label: 'Live Classes',
    to: '/live-classes',
    roles: ['learner', 'instructor', 'mentor', 'moderator'],
    section: 'core',
  },
  {
    id: 'achievements',
    label: 'Achievements & Opportunities',
    to: '/achievements',
    roles: ['learner', 'mentor', 'admin'],
    section: 'core',
  },
  {
    id: 'games',
    label: 'Games',
    to: '/games',
    roles: ['learner'],
    section: 'core',
  },
  {
    id: 'profile',
    label: 'Profile',
    to: '/profile',
    roles: ['learner', 'instructor', 'mentor', 'moderator', 'admin'],
    section: 'core',
  },
  {
    id: 'instructor',
    label: 'Instructor Console',
    to: '/instructor',
    roles: ['instructor', 'admin'],
    section: 'role',
  },
  {
    id: 'mentor',
    label: 'Mentor Hub',
    to: '/mentor',
    roles: ['mentor', 'admin'],
    section: 'role',
  },
  {
    id: 'moderation',
    label: 'Moderation Queue',
    to: '/moderation',
    roles: ['moderator', 'admin'],
    section: 'role',
  },
  {
    id: 'admin',
    label: 'Admin Console',
    to: '/admin',
    roles: ['admin'],
    section: 'role',
  },
  {
    id: 'beta-evaluation',
    label: 'Beta Evaluation',
    to: '/admin/beta-evaluation',
    roles: ['admin'],
    section: 'role',
  },
  {
    id: 'ai-router',
    label: 'AI Router Metrics',
    to: '/admin/ai-router',
    roles: ['admin'],
    section: 'role',
  },
];

export function getNavigationForRole(role: UserRole): NavItem[] {
  return NAVIGATION_ITEMS.filter((item) => item.roles.includes(role));
}
