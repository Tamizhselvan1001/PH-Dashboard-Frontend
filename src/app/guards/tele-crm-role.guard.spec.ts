import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { vi } from 'vitest';
import { roleGuard, teleCrmRoleGuard } from './tele-crm-role.guard';
import { AuthService } from '../services/auth.service';

describe('roleGuard / teleCrmRoleGuard', () => {
  let routerMock: { createUrlTree: ReturnType<typeof vi.fn> };
  let authServiceMock: { isLoggedIn: ReturnType<typeof vi.fn>; hasRole: ReturnType<typeof vi.fn> };
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    routerMock = {
      createUrlTree: vi.fn((commands: string[]) => ({ toString: () => commands.join('/') }) as unknown as UrlTree),
    };
    authServiceMock = {
      isLoggedIn: vi.fn(() => true),
      hasRole: vi.fn(() => false),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: routerMock },
        { provide: AuthService, useValue: authServiceMock },
      ],
    });
  });

  it('allows authorized users', () => {
    authServiceMock.hasRole.mockReturnValue(true);
    const guard = roleGuard(['HR', 'Management']);
    const result = TestBed.runInInjectionContext(() => guard(route, state));
    expect(result).toBe(true);
    expect(authServiceMock.hasRole).toHaveBeenCalledWith(['HR', 'Management']);
  });

  it('blocks unauthorized authenticated users and redirects to hr-dashboard', () => {
    authServiceMock.isLoggedIn.mockReturnValue(true);
    authServiceMock.hasRole.mockReturnValue(false);
    const guard = teleCrmRoleGuard(['Management']);
    const result = TestBed.runInInjectionContext(() => guard(route, state));
    expect(result).not.toBe(true);
    expect(routerMock.createUrlTree).toHaveBeenCalledWith(['/dashboard/hr-dashboard']);
  });

  it('redirects unauthenticated users to login', () => {
    authServiceMock.isLoggedIn.mockReturnValue(false);
    const guard = roleGuard(['Admin']);
    const result = TestBed.runInInjectionContext(() => guard(route, state));
    expect(result).not.toBe(true);
    expect(routerMock.createUrlTree).toHaveBeenCalledWith(['/login']);
  });
});
