import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrAdminService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  getAttendanceList(params?: any): Observable<any> {
    let httpParams = new HttpParams();

    if (params) {
      Object.keys(params).forEach((key) => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }

    return this.http.get(this.endpoints.adminAttendanceList, {
      params: httpParams,
    });
  }

  editAttendance(data: any): Observable<any> {
    return this.http.post(this.endpoints.adminAttendanceEdit, data);
  }

  getEmployees(): Observable<any> {
    return this.http.get(this.endpoints.adminEmployees);
  }

  getHRDailyMonitoring(params: {
    date: string;
    login_status?: 'logged_in' | 'not_logged_in';
    location_match?: boolean;
    csv?: boolean;
  }): Observable<any> {
    let httpParams = new HttpParams();

    Object.keys(params).forEach((key) => {
      const value: any = (params as any)[key];
      if (value !== null && value !== undefined && value !== '') {
        httpParams = httpParams.set(key, value.toString());
      }
    });

    return this.http.get(this.endpoints.hrMonitoring, {
      params: httpParams,
    });
  }

  exportHRDailyMonitoringCsv(params: {
    date: string;
    login_status?: 'logged_in' | 'not_logged_in';
    location_match?: boolean | string;
  }): Observable<Blob> {
    let httpParams = new HttpParams().set('date', params.date).set('csv', 'true');
    if (params.login_status) {
      httpParams = httpParams.set('login_status', params.login_status);
    }
    if (params.location_match !== undefined && params.location_match !== '') {
      httpParams = httpParams.set('location_match', String(params.location_match));
    }
    return this.http.get(this.endpoints.hrMonitoring, {
      params: httpParams,
      responseType: 'blob',
    });
  }
}
