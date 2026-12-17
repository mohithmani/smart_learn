/** Supported RBAC roles across the platform. */
export const USER_ROLES = ['learner', 'instructor', 'mentor', 'moderator', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];
