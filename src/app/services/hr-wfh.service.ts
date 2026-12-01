import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrWfhService {
  constructor(
    private http: HttpClient,
    private endpoints: EndPoints
  ) {}

  applyEmergencyWFH(payload: {
    date: string;
    reason: string;
    apply_to: 'all' | 'selected';
    employee_ids?: string[];
  }): Observable<any> {
    return this.http.post(this.endpoints.emergencyWFH, payload).pipe(
      catchError((error) => {
        console.error('Emergency WFH error:', error);
        return throwError(() => error);
      })
    );
  }
}
