import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse,
  HttpResponse,
  HttpContextToken,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';
import { EndPoints } from '../Http/endpoints';

export const SKIP_AUTO_TOAST = new HttpContextToken<boolean>(() => false);

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router,
    private toast: ToastService,
    private endpoints: EndPoints
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = localStorage.getItem('token');
    const isLoginRequest = request.url.includes('/accounts/login/');
    const isLogoutRequest = request.url.includes('/accounts/logout/');
    const isTelemetryRequest = request.url.includes('/tele-crm/telemetry/');
    const isApiRequest = request.url.startsWith(this.endpoints.serverUrl);

    // Attach token ONLY to authenticated requests targeting our API origin
    if (token && !isLoginRequest && isApiRequest) {
      request = request.clone({
        setHeaders: {
          Authorization: `Token ${token}`,
        },
      });
    }

    const isMutating = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method);
    const skipToast =
      isLoginRequest ||
      request.context.get(SKIP_AUTO_TOAST) ||
      request.url.includes('generate-recurring') ||
      isTelemetryRequest;

    return next.handle(request).pipe(
      tap((event) => {
        if (isMutating && !skipToast && event instanceof HttpResponse) {
          const msg = event.body?.detail || event.body?.message;
          if (msg && typeof msg === 'string') {
            this.toast.success(msg);
          }
        }
      }),
      catchError((error: HttpErrorResponse) => {
        // Force logout on 401 except for login, logout, and background telemetry pings
        if (error.status === 401 && !isLoginRequest && !isLogoutRequest && !isTelemetryRequest) {
          console.warn('Unauthorized request detected. Forcing logout...');
          this.authService.clearLocalSession();
          this.router.navigate(['/login']);
        } else if (isMutating && !skipToast && error.status >= 400) {
          const errMsg = error.error?.detail || error.error?.message || 'Request failed. Please check your input.';
          this.toast.error(typeof errMsg === 'string' ? errMsg : 'Request failed. Please check your input.');
        }
        return throwError(() => error);
      })
    );
  }
}
