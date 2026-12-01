import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
// import { AuthService } from './auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(
    private authService: AuthService,
    private router: Router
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

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // If the error is 401 (Unauthorized), it means the token is invalid or expired
        if (error.status === 401) {
          console.warn('Unauthorized request detected. Forcing logout...');
          this.authService.clearLocalSession();
          this.router.navigate(['/login']);
        }
        return throwError(() => error);
      })
    );
  }
}
