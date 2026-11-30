// src/app/Http/Services/HR/dashboard.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrDashboardService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json'
    });
  }

  getDashboard(): Observable<any> {
    return this.http.get(this.endpoints.hrDashboard, {
      headers: this.getAuthHeaders(),
    });
  }

  // Optional: Add method to refresh dashboard
  refreshDashboard(): Observable<any> {
    // Add cache busting if needed
    return this.http.get(this.endpoints.hrDashboard + '?t=' + Date.now(), {
      headers: this.getAuthHeaders(),
    });
  }
}
