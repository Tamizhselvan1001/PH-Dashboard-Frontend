import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrSalaryService {

  constructor(
    private http: HttpClient,
    private endpoints: EndPoints
  ) {}

  // 🔐 Token headers
  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`
    });
  }

  // ⚡ Salary Attendance Summary (JSON)
  getSalaryAttendanceSummary(
    startDate: string,
    endDate: string
  ): Observable<any> {

    return this.http.get(
      `${this.endpoints.salaryAttendanceSummary}?start_date=${startDate}&end_date=${endDate}`,
      { headers: this.getAuthHeaders() }
    ).pipe(
      catchError((error) => {
        console.error('Salary summary fetch error:', error);
        return throwError(() => error);
      })
    );
  }

  // 📥 CSV Download
  downloadSalaryAttendanceCsv(
    startDate: string,
    endDate: string
  ): Observable<Blob> {

    return this.http.get(
      `${this.endpoints.salaryAttendanceSummary}?start_date=${startDate}&end_date=${endDate}&csv=true`,
      {
        headers: this.getAuthHeaders(),
        responseType: 'blob'
      }
    ).pipe(
      catchError((error) => {
        console.error('CSV download error:', error);
        return throwError(() => error);
      })
    );
  }
}
