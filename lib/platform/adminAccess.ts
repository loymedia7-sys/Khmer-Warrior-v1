import { UserRole } from '../game/types';

export const AUTHORIZED_ADMIN_EMAIL = 'loymedia7@gmail.com';

export interface AdminAccessInfo {
  isAdmin: boolean;
  isSuperAdmin: boolean;
  role: UserRole;
}

export interface MinimalAuthUser {
  email?: string | null;
  emailVerified?: boolean | null;
}

/**
 * Strictly validates that only the verified authorized admin email
 * (loymedia7@gmail.com) has administrator privileges.
 * Every other signed-in email receives standard 'player' access only.
 */
export function isAuthorizedAdminEmail(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  if (emailVerified !== true) return false;
  if (typeof email !== 'string') return false;
  return email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL;
}

export function evaluateAdminAccess(user: MinimalAuthUser | null | undefined): AdminAccessInfo {
  if (!user) {
    return { isAdmin: false, isSuperAdmin: false, role: 'player' };
  }
  if (isAuthorizedAdminEmail(user.email, user.emailVerified)) {
    return { isAdmin: true, isSuperAdmin: true, role: 'super_admin' };
  }
  return { isAdmin: false, isSuperAdmin: false, role: 'player' };
}
