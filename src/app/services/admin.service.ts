// src/app/Http/Services/HR/admin.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';
// import { EndPoints } from '../../endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrAdminService {
  getDepartments() {
    throw new Error('Method not implemented.');
  }
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json'
    });
  }

  getAttendanceList(params?: any): Observable<any> {
    let httpParams = new HttpParams();

    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }

    return this.http.get(this.endpoints.adminAttendanceList, {
      headers: this.getAuthHeaders(),
      params: httpParams,
    });
  }

  editAttendance(data: any): Observable<any> {
    return this.http.post(this.endpoints.adminAttendanceEdit, data, {
      headers: this.getAuthHeaders(),
    });
  }

  getEmployees(): Observable<any> {
    return this.http.get(this.endpoints.adminEmployees, {
      headers: this.getAuthHeaders(),
    });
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
    headers: this.getAuthHeaders(),
    params: httpParams,
  });
}

}

