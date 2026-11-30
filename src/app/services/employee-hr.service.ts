import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({ providedIn: 'root' })
export class EmployeeHrService {
  constructor(private http: HttpClient, private endPoints: EndPoints) {}

  private get hrUrl(): string {
    return `${this.endPoints.serverUrl}hr/`;
  }

  private getHeaders(isFormData = false): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    if (isFormData) {
      return new HttpHeaders({ Authorization: `Token ${token}` });
    }
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json',
    });
  }

  getEmployees(filters: Record<string, string> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) {
        params = params.set(k, v);
      }
    });
    return this.http.get<any>(`${this.hrUrl}employee/`, { headers: this.getHeaders(), params });
  }

  createEmployee(payload: FormData): Observable<any> {
    return this.http.post<any>(`${this.hrUrl}employee/`, payload, { headers: this.getHeaders(true) });
  }

  updateEmployee(id: number, payload: FormData): Observable<any> {
    return this.http.patch<any>(`${this.hrUrl}employee/${id}/`, payload, { headers: this.getHeaders(true) });
  }

  deleteEmployeeDocument(docId: number): Observable<any> {
    return this.http.delete<any>(`${this.hrUrl}employee/documents/${docId}/`, { headers: this.getHeaders() });
  }

  getOfficeLocations(): Observable<any> {
    return this.http.get<any>(`${this.hrUrl}office-locations/`, { headers: this.getHeaders() });
  }

  createOfficeLocation(payload: any): Observable<any> {
    return this.http.post<any>(`${this.hrUrl}office-locations/`, payload, { headers: this.getHeaders() });
  }

  getRoles(): Observable<any> {
    return this.http.get<any>(`${this.hrUrl}roles/`, { headers: this.getHeaders() });
  }

  getDepartments(): Observable<any> {
    return this.http.get<any>(`${this.hrUrl}departments/`, { headers: this.getHeaders() });
  }

  getMyProfile(): Observable<any> {
    return this.http.get<any>(`${this.hrUrl}profile/`, { headers: this.getHeaders() });
  }

  updateMyProfile(payload: any): Observable<any> {
    return this.http.patch<any>(`${this.hrUrl}profile/`, payload, { headers: this.getHeaders() });
  }
}
