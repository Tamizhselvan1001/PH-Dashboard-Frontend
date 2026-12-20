import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrHolidaysService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  getHolidays(year?: number): Observable<any> {
    let params = new HttpParams();

    if (year) {
      params = params.set('year', year.toString());
    }

    return this.http.get(this.endpoints.holidays, { params });
  }

  createHoliday(data: any): Observable<any> {
    return this.http.post(this.endpoints.holidays, data);
  }

  getOfficeLocations(): Observable<any> {
    return this.http.get<any>(this.endpoints.officeLocations);
  }
}
