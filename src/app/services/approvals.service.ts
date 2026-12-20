import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrApprovalsService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  getPendingApprovals(): Observable<any> {
    return this.http.get(this.endpoints.pendingApprovals);
  }

  getApprovalHistory(filters: Record<string, any> = {}): Observable<any> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters || {})) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get(this.endpoints.approvalHistory, { params });
  }
}
