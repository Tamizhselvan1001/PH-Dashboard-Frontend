import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Reusable role guard:
 * - Redirects unauthenticated users to /login
 * - Allows superusers/staff and users holding any allowed role
 * - Redirects unauthorized authenticated users to /dashboard/hr-dashboard
 */
export function roleGuard(allowedRoles: string[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (!auth.isLoggedIn()) {
      return router.createUrlTree(['/login']);
    }
    if (auth.hasRole(allowedRoles)) {
      return true;
    }
    return router.createUrlTree(['/dashboard/hr-dashboard']);
  };
}

/**
 * Backwards-compatible alias used by Telecalling CRM routes.
 */
export function teleCrmRoleGuard(allowedRoles: string[]): CanActivateFn {
  return roleGuard(allowedRoles);
}
