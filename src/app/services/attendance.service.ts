import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrAttendanceService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  markAttendance(data: any): Observable<any> {
    return this.http.post(this.endpoints.markAttendance, data);
  }

  markExit(data?: any): Observable<any> {
    return this.http.post(this.endpoints.markExit, data || {});
  }

  markExitWithLocation(latitude: number, longitude: number): Observable<any> {
    return this.http.post(this.endpoints.markExit, { latitude, longitude });
  }

  getMonthlyMatrix(year?: number, month?: number, department?: string): Observable<any> {
    let params = new HttpParams();

    if (year) {
      params = params.set('year', year.toString());
    }

    if (month) {
      params = params.set('month', month.toString());
    }

    if (department && department !== 'All') {
      params = params.set('department', department);
    }

    return this.http.get(this.endpoints.monthlyAttendanceMatrix, { params });
  }

  getDepartments(): Observable<any[]> {
    return this.http.get<any[]>(this.endpoints.getDepartments);
  }

  getCheckinoutList(filters: any): Observable<any> {
    let params = new HttpParams();
    if (filters.employee) params = params.set('employee', filters.employee);
    if (filters.date) params = params.set('date', filters.date);
    if (filters.from_date) params = params.set('from_date', filters.from_date);
    if (filters.to_date) params = params.set('to_date', filters.to_date);
    if (filters.month) params = params.set('month', filters.month.toString());
    if (filters.year) params = params.set('year', filters.year.toString());

    return this.http.get(this.endpoints.checkinoutList, { params });
  }

  exportCheckinoutExcel(filters: any): Observable<Blob> {
    let params = new HttpParams().set('excel', 'true');
    if (filters.employee) params = params.set('employee', filters.employee);
    if (filters.date) params = params.set('date', filters.date);
    if (filters.from_date) params = params.set('from_date', filters.from_date);
    if (filters.to_date) params = params.set('to_date', filters.to_date);
    if (filters.month) params = params.set('month', filters.month.toString());
    if (filters.year) params = params.set('year', filters.year.toString());

    return this.http.get(this.endpoints.checkinoutList, {
      params,
      responseType: 'blob',
    });
  }

  exportCheckinoutCSV(filters: any): Observable<Blob> {
    let params = new HttpParams().set('csv', 'true');
    if (filters.employee) params = params.set('employee', filters.employee);
    if (filters.date) params = params.set('date', filters.date);
    if (filters.from_date) params = params.set('from_date', filters.from_date);
    if (filters.to_date) params = params.set('to_date', filters.to_date);
    if (filters.month) params = params.set('month', filters.month.toString());
    if (filters.year) params = params.set('year', filters.year.toString());

    return this.http.get(this.endpoints.checkinoutList, {
      params,
      responseType: 'blob',
    });
  }

  getCurrentLocation(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      const options = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Geolocation error:', error);

          let errorMessage = 'Failed to get location';
          switch (error.code) {
            case 1:
              errorMessage = 'Location permission denied. Please enable location access in browser settings.';
              break;
            case 2:
              errorMessage = 'Location information unavailable.';
              break;
            case 3:
              errorMessage = 'Location request timed out. Please ensure location services are enabled.';
              break;
          }

          reject(new Error(errorMessage));
        },
        options
      );
    });
  }
}
