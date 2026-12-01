import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(private http: HttpClient, private endPoints: EndPoints) {}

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

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  getUserPermissions(): string[] {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user.permissions || [];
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
  }
}
