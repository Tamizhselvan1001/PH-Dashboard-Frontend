// src/app/Http/Services/HR/approvals.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';


@Injectable({
  providedIn: 'root',
})
export class HrApprovalsService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    const user = localStorage.getItem('user') || '';
    const userId = user ? JSON.parse(user).id : '';
    const role = localStorage.getItem('role') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json'
    });
  }

  getPendingApprovals(): Observable<any> {
    return this.http.get(this.endpoints.pendingApprovals, {
      headers: this.getAuthHeaders(),
    });
  }

  getApprovalHistory(filters: any): Observable<any> {
    let query = `?type=${filters.type}&status=${filters.status}`;
    if (filters.employee) query += `&employee=${filters.employee}`;
    if (filters.month) query += `&month=${filters.month}`;
    if (filters.year) query += `&year=${filters.year}`;
    return this.http.get(`${this.endpoints.approvalHistory}${query}`, {
      headers: this.getAuthHeaders(),
    });
  }
}
