import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrSalaryService {
  constructor(
    private http: HttpClient,
    private endpoints: EndPoints
  ) {}

  getSalaryAttendanceSummary(
    startDate: string,
    endDate: string
  ): Observable<any> {
    return this.http
      .get(`${this.endpoints.salaryAttendanceSummary}?start_date=${startDate}&end_date=${endDate}`)
      .pipe(
        catchError((error) => {
          console.error('Salary summary fetch error:', error);
          return throwError(() => error);
        })
      );
  }

  downloadSalaryAttendanceCsv(
    startDate: string,
    endDate: string
  ): Observable<Blob> {
    return this.http
      .get(
        `${this.endpoints.salaryAttendanceSummary}?start_date=${startDate}&end_date=${endDate}&csv=true`,
        { responseType: 'blob' }
      )
      .pipe(
        catchError((error) => {
          console.error('CSV download error:', error);
          return throwError(() => error);
        })
      );
  }
}
