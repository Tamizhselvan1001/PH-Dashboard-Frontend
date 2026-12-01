import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrReportsService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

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

    return this.http.get(this.endpoints.attendanceReport, { params });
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
      params,
      responseType: 'blob',
    });
  }
}
