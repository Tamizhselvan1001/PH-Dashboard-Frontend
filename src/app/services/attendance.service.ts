// src/app/Http/Services/HR/attendance.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';


@Injectable({
  providedIn: 'root',
})
export class HrAttendanceService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json'
    });
  }

  markAttendance(data: any): Observable<any> {
    return this.http.post(this.endpoints.markAttendance, data, {
      headers: this.getAuthHeaders(),
    });
  }

  // 🔥 UPDATE: Add data parameter to accept location
  markExit(data?: any): Observable<any> {
    return this.http.post(this.endpoints.markExit, data || {}, {
      headers: this.getAuthHeaders(),
    });
  }

  // 🔥 ALTERNATIVE: Create a separate method for exit with location
  markExitWithLocation(latitude: number, longitude: number): Observable<any> {
    const data = {
      latitude: latitude,
      longitude: longitude
    };
    return this.http.post(this.endpoints.markExit, data, {
      headers: this.getAuthHeaders(),
    });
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

    return this.http.get(this.endpoints.monthlyAttendanceMatrix, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  getCheckinoutList(filters: any): Observable<any> {
    let params = new HttpParams();
    if (filters.employee) params = params.set('employee', filters.employee);
    if (filters.date) params = params.set('date', filters.date);
    if (filters.from_date) params = params.set('from_date', filters.from_date);
    if (filters.to_date) params = params.set('to_date', filters.to_date);
    if (filters.month) params = params.set('month', filters.month.toString());
    if (filters.year) params = params.set('year', filters.year.toString());

    return this.http.get(this.endpoints.checkinoutList, {
      headers: this.getAuthHeaders(),
      params,
    });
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
      headers: this.getAuthHeaders(),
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
      headers: this.getAuthHeaders(),
      params,
      responseType: 'blob',
    });
  }

  // Helper to get current location
  // In your HrAttendanceService or directly in component
getCurrentLocation(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000, // 10 seconds timeout
      maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
      },
      (error) => {
        console.error('Geolocation error:', error);

        // Handle specific error codes
        let errorMessage = 'Failed to get location';
        switch(error.code) {
          case 1: // PERMISSION_DENIED
            errorMessage = 'Location permission denied. Please enable location access in browser settings.';
            break;
          case 2: // POSITION_UNAVAILABLE
            errorMessage = 'Location information unavailable.';
            break;
          case 3: // TIMEOUT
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
