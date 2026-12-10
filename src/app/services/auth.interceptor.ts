import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse,
  HttpResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(
    private authService: AuthService,
    private router: Router,
    private toast: ToastService
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = localStorage.getItem('token');
    const isLoginRequest = request.url.includes('/accounts/login/');

    // Attach token to authenticated API requests when present
    if (token && !isLoginRequest) {
      request = request.clone({
        setHeaders: {
          Authorization: `Token ${token}`
        }
      });
    }

    const isMutating = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method);
    const skipToast =
      isLoginRequest ||
      request.url.includes('generate-recurring') ||
      request.url.includes('/tele-crm/telemetry/');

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
        // If the error is 401 (Unauthorized), it means the token is invalid or expired
        if (error.status === 401) {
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
