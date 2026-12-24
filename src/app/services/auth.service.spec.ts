import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { EndPoints } from '../Http/endpoints';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AuthService, EndPoints],
    });
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('safely handles corrupted JSON in localStorage for permissions and roles', () => {
    localStorage.setItem('user', '{invalid-json');
    expect(service.getUserPermissions()).toEqual([]);
    expect(service.hasRole(['Admin'])).toBe(false);
  });

  it('grants access to is_superuser and is_staff for any role check', () => {
    localStorage.setItem('user', JSON.stringify({ is_superuser: true, roles: [] }));
    expect(service.hasRole(['Management'])).toBe(true);
    expect(service.hasRole(['HR'])).toBe(true);

    localStorage.setItem('user', JSON.stringify({ is_staff: true, roles: [] }));
    expect(service.hasRole(['Management'])).toBe(true);
  });

  it('normalizes string and object role entries case-insensitively', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({
        roles: ['digital_marketing', { name: 'Asset Manager' }, { code: 'team_lead' }],
      })
    );

    expect(service.hasRole(['Digital Marketing'])).toBe(true);
    expect(service.hasRole(['asset_manager'])).toBe(true);
    expect(service.hasRole(['Team Lead'])).toBe(true);
    expect(service.hasRole(['Management'])).toBe(false);
    expect(service.hasRole([])).toBe(true);
  });

  it('checks isManagementOnly strictly without superuser/staff/admin/hr bypass', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({ is_superuser: true, is_staff: true, roles: [{ name: 'Admin', code: 'ADMIN' }, { name: 'HR', code: 'HR' }] })
    );
    expect(service.isManagementOnly()).toBe(false);

    localStorage.setItem(
      'user',
      JSON.stringify({ roles: [{ name: 'Management', code: 'MANAGEMENT' }] })
    );
    expect(service.isManagementOnly()).toBe(true);

    localStorage.setItem('user', JSON.stringify({ roles: ['management'] }));
    expect(service.isManagementOnly()).toBe(true);

    localStorage.setItem('user', '{corrupted');
    expect(service.isManagementOnly()).toBe(false);
  });
});
