import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

/**
 * Restricts direct URL navigation inside Telecalling CRM:
 * - Management: all 6 screens
 * - Telecaller: Telecaller Workspace only
 * - Digital Marketing: Upload & Sources only
 */
export function teleCrmRoleGuard(allowedRoles: string[]): CanActivateFn {
  const normalizedAllowed = allowedRoles.map((r) => r.trim().toLowerCase().replace(/_/g, ' '));

  return () => {
    const router = inject(Router);
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const roleTokens: string[] = [];
      for (const r of user?.roles || []) {
        if (typeof r === 'string') {
          roleTokens.push(r);
        } else if (r) {
          if (r.name) roleTokens.push(String(r.name));
          if (r.code) roleTokens.push(String(r.code));
        }
      }
      const normalizedUserRoles = roleTokens
        .map((r) => r.trim().toLowerCase().replace(/_/g, ' '))
        .filter(Boolean);

      if (normalizedAllowed.some((role) => normalizedUserRoles.includes(role))) {
        return true;
      }
    } catch {
      // Fall through to redirect
    }
    return router.createUrlTree(['/dashboard/hr-dashboard']);
  };
}
