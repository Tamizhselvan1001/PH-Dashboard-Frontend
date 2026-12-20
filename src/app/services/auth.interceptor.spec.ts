import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpContext,
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthInterceptor, SKIP_AUTO_TOAST } from './auth.interceptor';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';
import { EndPoints } from '../Http/endpoints';

describe('AuthInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let endpoints: EndPoints;
  let routerMock: { navigate: ReturnType<typeof vi.fn> };
  let authServiceMock: { clearLocalSession: ReturnType<typeof vi.fn> };
  let toastServiceMock: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    routerMock = { navigate: vi.fn() };
    authServiceMock = { clearLocalSession: vi.fn() };
    toastServiceMock = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        EndPoints,
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
        { provide: Router, useValue: routerMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: ToastService, useValue: toastServiceMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    endpoints = TestBed.inject(EndPoints);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('attaches Authorization header for API requests matching serverUrl', () => {
    localStorage.setItem('token', 'secret-token');

    http.get(endpoints.me).subscribe();
    const req = httpMock.expectOne(endpoints.me);
    expect(req.request.headers.get('Authorization')).toBe('Token secret-token');
    req.flush({});
  });

  it('does not leak Authorization token to external URLs', () => {
    localStorage.setItem('token', 'secret-token');

    const externalUrl = 'https://evil.example.com/data';
    http.get(externalUrl).subscribe();
    const req = httpMock.expectOne(externalUrl);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('does not attach Authorization token on login requests', () => {
    localStorage.setItem('token', 'stale-token');

    http.post(endpoints.login, { emp_id: 'E1', password: 'pw' }).subscribe();
    const req = httpMock.expectOne(endpoints.login);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('skips force-logout on 401 for login, logout, and telemetry requests', () => {
    localStorage.setItem('token', 'token');

    http.post(endpoints.login, {}).subscribe({ error: () => {} });
    httpMock.expectOne(endpoints.login).flush({ detail: 'Invalid' }, { status: 401, statusText: 'Unauthorized' });

    http.post(endpoints.logout, {}).subscribe({ error: () => {} });
    httpMock.expectOne(endpoints.logout).flush({}, { status: 401, statusText: 'Unauthorized' });

    const telemetryUrl = `${endpoints.serverUrl}tele-crm/telemetry/ping/`;
    http.post(telemetryUrl, {}).subscribe({ error: () => {} });
    httpMock.expectOne(telemetryUrl).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.clearLocalSession).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('forces logout and redirects on 401 for regular API requests', () => {
    localStorage.setItem('token', 'expired-token');

    http.get(endpoints.me).subscribe({ error: () => {} });
    httpMock.expectOne(endpoints.me).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.clearLocalSession).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('skips auto-toast when SKIP_AUTO_TOAST context token is set', () => {
    const context = new HttpContext().set(SKIP_AUTO_TOAST, true);
    http.post(`${endpoints.serverUrl}hr/leaves/`, {}, { context }).subscribe();
    httpMock.expectOne(`${endpoints.serverUrl}hr/leaves/`).flush({ detail: 'Created!' });

    expect(toastServiceMock.success).not.toHaveBeenCalled();
  });
});
