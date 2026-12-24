import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, throwError } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private profilePictureSubject = new BehaviorSubject<string | null>(this.readStoredProfilePicture());
  profilePictureUrl$ = this.profilePictureSubject.asObservable();

  constructor(private http: HttpClient, private endPoints: EndPoints) {}

  private readStoredUser(): any {
    try {
      const parsed = JSON.parse(localStorage.getItem('user') || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private readStoredProfilePicture(): string | null {
    return this.readStoredUser()?.profile_picture_url || null;
  }

  setProfilePictureUrl(url: string | null): void {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      user.profile_picture_url = url;
      localStorage.setItem('user', JSON.stringify(user));
    } catch {
      // Ignore storage errors
    }
    this.profilePictureSubject.next(url);
  }

  // Login method – uses emp_id + password per PH-Backend API
  login(emp_id: string, password: string): Observable<any> {
    return this.http.post(this.endPoints.login, { emp_id, password }).pipe(
      catchError((error) => {
        console.error('Error logging in:', error);
        return throwError(() => error);
      })
    );
  }

  // Method to get list of users
  getUsers(): Observable<any> {
    return this.http.get(this.endPoints.userList).pipe(
      catchError((error) => {
        console.error('Error fetching users:', error);
        return throwError(() => error);
      })
    );
  }

  registerUser(userData: any): Observable<any> {
    return this.http.post(this.endPoints.signup, userData).pipe(
      catchError((error) => {
        console.error('Error registering user:', error);
        return throwError(() => error);
      })
    );
  }

  // Method to get current user's profile
  getUserProfile(): Observable<any> {
    if (!this.isLoggedIn()) {
      return throwError(() => new Error('User is not authenticated'));
    }

    return this.http.get(this.endPoints.userUpdate).pipe(
      catchError((error) => {
        console.error('Error fetching user profile:', error);
        return throwError(() => error);
      })
    );
  }

  getNextDailyLogoutTimestamp(): number {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 58, 0, 0);
    if (now.getTime() >= target.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    return target.getTime();
  }

  setSessionExpiry(): void {
    localStorage.setItem('session_expires_at', String(this.getNextDailyLogoutTimestamp()));
  }

  isSessionExpired(): boolean {
    const token = localStorage.getItem('token');
    const exp = Number(localStorage.getItem('session_expires_at') || 0);
    return !token || !exp || Date.now() >= exp;
  }

  isLoggedIn(): boolean {
    if (this.isSessionExpired()) {
      if (localStorage.getItem('token')) {
        this.clearLocalSession();
      }
      return false;
    }
    return true;
  }

  getUserPermissions(): string[] {
    const user = this.readStoredUser();
    return Array.isArray(user.permissions) ? user.permissions : [];
  }

  hasRole(allowedRoles: string[]): boolean {
    if (!allowedRoles || allowedRoles.length === 0) {
      return true;
    }
    const user = this.readStoredUser();
    if (Boolean(user?.is_superuser || user?.is_staff)) {
      return true;
    }
    const roleTokens: string[] = [];
    for (const r of Array.isArray(user?.roles) ? user.roles : []) {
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
    const normalizedAllowed = allowedRoles.map((r) =>
      r.trim().toLowerCase().replace(/_/g, ' ')
    );
    return normalizedAllowed.some((role) => normalizedUserRoles.includes(role));
  }

  /**
   * Strict Management-role-only check (no is_superuser / is_staff / Admin / HR bypass).
   * Matches backend `core.permissions.is_management_only`.
   */
  isManagementOnly(): boolean {
    const user = this.readStoredUser();
    for (const r of Array.isArray(user?.roles) ? user.roles : []) {
      const tokens =
        typeof r === 'string'
          ? [r]
          : r
          ? [r.name, r.code].filter(Boolean).map(String)
          : [];
      for (const t of tokens) {
        if (t.trim().toLowerCase().replace(/_/g, ' ') === 'management') {
          return true;
        }
      }
    }
    return false;
  }

  updateUser(data: any): Observable<any> {
    if (!this.isLoggedIn()) {
      return throwError(() => new Error('User is not authenticated'));
    }

    return this.http.put(this.endPoints.userUpdate, data).pipe(
      catchError((error) => {
        console.error('Error updating user:', error);
        return throwError(() => error);
      })
    );
  }

  /** Change password — requires current_password, new_password, confirm_password */
  changePassword(payload: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }): Observable<any> {
    if (!this.isLoggedIn()) {
      return throwError(() => new Error('User is not authenticated'));
    }
    return this.http.put(this.endPoints.changePassword, payload).pipe(
      catchError((error) => {
        console.error('Error changing password:', error);
        return throwError(() => error);
      })
    );
  }

  /** Reset password — only requires new_password, confirm_password (admin reset) */
  resetPassword(payload: {
    new_password: string;
    confirm_password: string;
    user_id?: number;
  }): Observable<any> {
    if (!this.isLoggedIn()) {
      return throwError(() => new Error('User is not authenticated'));
    }
    return this.http.put(this.endPoints.resetPassword, payload).pipe(
      catchError((error) => {
        console.error('Error resetting password:', error);
        return throwError(() => error);
      })
    );
  }

  logout(): Observable<any> {
    return this.http.post(this.endPoints.logout, {}).pipe(
      catchError((error) => {
        console.error('Logout failed:', error);
        return throwError(() => error);
      })
    );
  }

  // Centralized session cleanup
  clearLocalSession(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('roles');
    localStorage.removeItem('employee_id');
    localStorage.removeItem('user_profile');
    localStorage.removeItem('emp_id');
    localStorage.removeItem('session_expires_at');
    this.profilePictureSubject.next(null);
  }
}
