import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';

@Injectable({
  providedIn: 'root'
})
export class HrWfhService {

  constructor(
    private http: HttpClient,
    private endpoints: EndPoints
  ) {}

  // 🔐 Token headers
  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json'
    });
  }

  // 🚨 Emergency WFH Apply
  applyEmergencyWFH(payload: {
    date: string;
    reason: string;
    apply_to: 'all' | 'selected';
    employee_ids?: string[];
  }): Observable<any> {

    return this.http.post(
      this.endpoints.emergencyWFH,
      payload,
      { headers: this.getAuthHeaders() }
    ).pipe(
      catchError(error => {
        console.error('Emergency WFH error:', error);
        return throwError(() => error);
      })
    );
  }
}
