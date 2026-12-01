import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({ providedIn: 'root' })
export class EmployeeHrService {
  constructor(private http: HttpClient, private endPoints: EndPoints) {}

  private get hrUrl(): string {
    return `${this.endPoints.serverUrl}hr/`;
  }

  getEmployees(filters: Record<string, string> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) {
        params = params.set(k, v);
      }
    });
    return this.http.get<any>(`${this.hrUrl}employee/`, { params });
  }

  createEmployee(payload: FormData): Observable<any> {
    return this.http.post<any>(`${this.hrUrl}employee/`, payload);
  }

  updateEmployee(id: number, payload: FormData): Observable<any> {
    return this.http.patch<any>(`${this.hrUrl}employee/${id}/`, payload);
  }

  deleteEmployeeDocument(docId: number): Observable<any> {
    return this.http.delete<any>(`${this.hrUrl}employee/documents/${docId}/`);
  }

  getOfficeLocations(): Observable<any> {
    return this.http.get<any>(`${this.hrUrl}office-locations/`);
  }

  createOfficeLocation(payload: any): Observable<any> {
    return this.http.post<any>(`${this.hrUrl}office-locations/`, payload);
  }

  getRoles(): Observable<any> {
    return this.http.get<any>(`${this.hrUrl}roles/`);
  }

  getDepartments(): Observable<any> {
    return this.http.get<any>(`${this.hrUrl}departments/`);
  }

  getMyProfile(): Observable<any> {
    return this.http.get<any>(`${this.hrUrl}profile/`);
  }

  updateMyProfile(payload: any): Observable<any> {
    return this.http.patch<any>(`${this.hrUrl}profile/`, payload);
  }
}
