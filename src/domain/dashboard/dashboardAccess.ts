import type { UserRole } from '../../types';

export const EXECUTIVE_DASHBOARD_ROLES: readonly UserRole[] = [
  'sysadmin',
  'admin',
  'supervisor',
];

const EXECUTIVE_ROLE_SET = new Set<UserRole>(EXECUTIVE_DASHBOARD_ROLES);

/**
 * Determines whether a user role can access the Executive Dashboard.
 * Honors optional MenuContext overrides while enforcing the default role policy.
 */
export const canAccessExecutiveDashboard = (
  role?: UserRole,
  hasMenuAccess?: boolean
): boolean => {
  if (!role) return false;
  if (typeof hasMenuAccess === 'boolean') {
    return hasMenuAccess;
  }
  return EXECUTIVE_ROLE_SET.has(role);
};

/**
 * Resolves the post-login / root landing route by user role.
 * Executives and supervisors land on `/dashboard`; operational roles land on `/customers`.
 */
export const resolveDefaultLandingPath = (
  role?: UserRole,
  hasMenuAccess?: boolean
): '/dashboard' | '/customers' => {
  return canAccessExecutiveDashboard(role, hasMenuAccess) ? '/dashboard' : '/customers';
};
