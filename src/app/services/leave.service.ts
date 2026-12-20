import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrLeaveService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  getLeaveTypes(): Observable<any> {
    return this.http.get(this.endpoints.leaveTypes);
  }

  getLeaves(empId?: string): Observable<any> {
    let params = new HttpParams();
    if (empId && empId.trim()) {
      params = params.set('emp_id', empId.trim());
    }
    return this.http.get(this.endpoints.leaves, { params });
  }

  getLeaveDetail(id: number): Observable<any> {
    return this.http.get(`${this.endpoints.leaves}${id}/`);
  }

  createLeave(data: FormData): Observable<any> {
    return this.http.post(this.endpoints.leaves, data).pipe(
      catchError((error) => {
        console.error('Leave creation error:', error);
        return throwError(() => error);
      })
    );
  }

  updateLeave(id: number, data: FormData): Observable<any> {
    return this.http.put(`${this.endpoints.leaves}${id}/`, data);
  }

  deleteLeave(id: number): Observable<any> {
    return this.http.delete(`${this.endpoints.leaves}${id}/`);
  }

  approveRejectLeave(id: number, action: string, remarks?: string): Observable<any> {
    const payload: any = { action };
    if (remarks) {
      payload.remarks = remarks;
    }

    return this.http.post(`${this.endpoints.approveRejectLeave}${id}/approve-reject/`, payload);
  }
}
