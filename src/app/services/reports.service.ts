// src/app/Http/Services/HR/reports.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';
// import { EndPoints } from '../../endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrReportsService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json'
    });
  }

  getAttendanceReport(startDate?: string, endDate?: string, department?: string): Observable<any> {
    let params = new HttpParams();

    if (startDate) {
      params = params.set('start_date', startDate);
    }

    if (endDate) {
      params = params.set('end_date', endDate);
    }

    if (department) {
      params = params.set('department', department);
    }

    return this.http.get(this.endpoints.attendanceReport, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  downloadCSVReport(startDate?: string, endDate?: string, department?: string): Observable<Blob> {
    let params = new HttpParams();

    if (startDate) {
      params = params.set('start_date', startDate);
    }

    if (endDate) {
      params = params.set('end_date', endDate);
    }

    if (department) {
      params = params.set('department', department);
    }

    params = params.set('format', 'csv');

    return this.http.get(this.endpoints.attendanceReport, {
      headers: this.getAuthHeaders(),
      params,
      responseType: 'blob',
    });
  }
}
