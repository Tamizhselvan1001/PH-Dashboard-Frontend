import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { EndPoints } from '../Http/endpoints';

export interface RoleData {
  id: number;
  name: string;
  is_active?: boolean;
}

export interface EmployeeDocumentData {
  id?: number;
  file?: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  file_size?: number;
  uploaded_at?: string;
  is_active?: boolean;
}

export interface EmployeeData {
  id?: number;
  emp_id: string;
  name: string;
  designation?: string;
  department?: string;
  phone?: string;
  join_date?: string;
  office?: number | null;
  office_name?: string;
  user?: number;
  username?: string;
  user_email?: string;
  email?: string;
  password?: string;
  roles?: RoleData[];
  role?: number[];
  manager?: number[];
  manager_names?: Array<{ id: number; emp_id: string; name: string }>;
  documents?: EmployeeDocumentData[];
  total_leaves?: number;
  wfh_eligible?: boolean;
  is_active?: boolean;
  cl_used?: number;
  sl_used?: number;
  cl_carry_forward?: number;
  sl_carry_forward?: number;
  created_at?: string;
  updated_at?: string;
}

export interface OfficeLocationData {
  id: number;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  radius_m?: number;
  is_active?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  getServerBaseUrl(): string {
    return (this.endpoints.serverUrl || '').replace(/\/+$/, '');
  }

  getEmployees(params?: {
    search?: string;
    is_active?: boolean | string;
    department?: string;
    role?: number | string;
    page_size?: number;
  }): Observable<any> {
    let httpParams = new HttpParams();

    if (params) {
      if (params.search && params.search.trim() !== '') {
        httpParams = httpParams.set('search', params.search.trim());
      }
      if (params.is_active !== undefined && params.is_active !== null && params.is_active !== '') {
        httpParams = httpParams.set('is_active', String(params.is_active));
      }
      if (params.department && params.department.trim() !== '') {
        httpParams = httpParams.set('department', params.department.trim());
      }
      if (params.role !== undefined && params.role !== null && params.role !== '') {
        httpParams = httpParams.set('role', String(params.role));
      }
      if (params.page_size !== undefined) {
        httpParams = httpParams.set('page_size', String(params.page_size));
      }
    }

    return this.http.get(this.endpoints.employeeListCreate, { params: httpParams });
  }

  createEmployee(data: EmployeeData | FormData): Observable<any> {
    return this.http.post(this.endpoints.employeeListCreate, data);
  }

  uploadEmployeeDocuments(employeeId: number, files: File[]): Observable<any> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('documents', file, file.name);
    });
    return this.http.patch(`${this.endpoints.employeeListCreate}${employeeId}/`, formData);
  }

  deleteEmployeeDocument(docId: number): Observable<any> {
    return this.http.delete(`${this.endpoints.employeeDocumentDelete}${docId}/`);
  }

  getOfficeLocations(): Observable<any> {
    return this.http.get(this.endpoints.officeLocations).pipe(
      catchError((err) => {
        console.warn('Could not fetch office locations endpoint, returning empty list fallback', err);
        return of({ status: true, data: [] });
      })
    );
  }

  createOfficeLocation(data: Partial<OfficeLocationData>): Observable<any> {
    return this.http.post(this.endpoints.officeLocations, data);
  }

  getRoles(): Observable<any> {
    return this.http.get(this.endpoints.rolesList).pipe(
      catchError((err) => {
        console.warn('Could not fetch roles from API, returning default role list fallback', err);
        return of({ status: true, data: [] });
      })
    );
  }
}
