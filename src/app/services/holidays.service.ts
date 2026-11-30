// src/app/Http/Services/HR/holidays.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';
// import { EndPoints } from '../../endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrHolidaysService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json'
    });
  }

  getHolidays(year?: number): Observable<any> {
    let params = new HttpParams();

    if (year) {
      params = params.set('year', year.toString());
    }

    return this.http.get(this.endpoints.holidays, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  createHoliday(data: any): Observable<any> {
    return this.http.post(this.endpoints.holidays, data, {
      headers: this.getAuthHeaders()
    });
  }
}
