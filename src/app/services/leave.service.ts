import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrLeaveService {

  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  // Get token headers
  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`
    });
  }

  // Multipart Form Headers - Auto boundary for FormData
  private getAuthHeadersForForm(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
    });
  }

  // ⚡ Leave Type List
  getLeaveTypes(): Observable<any> {
    return this.http.get(this.endpoints.leaveTypes, {
      headers: this.getAuthHeaders(),
    });
  }

  // ⚡ Get Logged-in Employee Leave List
  getLeaves(empId: string): Observable<any> {
    return this.http.get(this.endpoints.leaves, {
      headers: this.getAuthHeaders(),
    });
  }

  // ⚡ Get Single Leave Detail
  getLeaveDetail(id: number): Observable<any> {
    return this.http.get(`${this.endpoints.leaves}${id}/`, {
      headers: this.getAuthHeaders(),
    });
  }

  // ⚡ Create New Leave
  createLeave(data: FormData): Observable<any> {
    return this.http.post(this.endpoints.leaves, data, {
      headers: this.getAuthHeadersForForm(),
    }).pipe(
      catchError((error) => {
        console.error('Leave creation error:', error);
        return throwError(() => error);
      })
    );
  }

  // ⚡ Update Leave Request
  updateLeave(id: number, data: FormData): Observable<any> {
    return this.http.put(`${this.endpoints.leaves}${id}/`, data, {
      headers: this.getAuthHeadersForForm(),
    });
  }

  // ⚡ Cancel/Delete Leave
  deleteLeave(id: number): Observable<any> {
    return this.http.delete(`${this.endpoints.leaves}${id}/`, {
      headers: this.getAuthHeaders(),
    });
  }

  // ⚡ Approve / Reject Leave (Admin or Manager)
  approveRejectLeave(id: number, action: string, remarks?: string): Observable<any> {
    const payload: any = { action };
    if (remarks) {
      payload.remarks = remarks;
    }

    return this.http.post(`${this.endpoints.approveRejectLeave}${id}/approve-reject/`, payload, {
      headers: this.getAuthHeaders(),
    });
  }
}
