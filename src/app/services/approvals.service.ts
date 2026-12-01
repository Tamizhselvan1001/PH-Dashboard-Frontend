import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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

  getApprovalHistory(filters: any): Observable<any> {
    let query = `?type=${filters.type}&status=${filters.status}`;
    if (filters.employee) query += `&employee=${filters.employee}`;
    if (filters.month) query += `&month=${filters.month}`;
    if (filters.year) query += `&year=${filters.year}`;
    return this.http.get(`${this.endpoints.approvalHistory}${query}`);
  }
}
