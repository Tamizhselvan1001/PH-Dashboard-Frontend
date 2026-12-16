import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class LettersService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private get base(): string {
    return this.endpoints.lettersBase;
  }

  getMyLetters(filters: { category?: string; q?: string } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.category && filters.category !== 'ALL') params = params.set('category', filters.category);
    if (filters.q) params = params.set('q', filters.q);
    return this.http.get(`${this.base}my/`, { params });
  }

  getEmployees(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}employees/`);
  }

  getTemplates(activeOnly = false): Observable<any[]> {
    let params = new HttpParams();
    if (activeOnly) params = params.set('active_only', 'true');
    return this.http.get<any[]>(`${this.base}templates/`, { params });
  }

  createTemplate(payload: any): Observable<any> {
    return this.http.post(`${this.base}templates/`, payload);
  }

  updateTemplate(id: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}templates/${id}/`, payload);
  }

  deleteTemplate(id: number): Observable<any> {
    return this.http.delete(`${this.base}templates/${id}/`);
  }

  previewTemplate(templateId: number, payload: any): Observable<any> {
    return this.http.post(`${this.base}templates/${templateId}/preview/`, payload);
  }

  getRecords(
    filters: { employee_id?: any; category?: string; status?: string; ack_status?: string; q?: string } = {}
  ): Observable<any> {
    let params = new HttpParams();
    if (filters.employee_id && filters.employee_id !== 'all') {
      params = params.set('employee_id', String(filters.employee_id));
    }
    if (filters.category && filters.category !== 'all') params = params.set('category', filters.category);
    if (filters.status && filters.status !== 'all') params = params.set('status', filters.status);
    if (filters.ack_status && filters.ack_status !== 'all') params = params.set('ack_status', filters.ack_status);
    if (filters.q) params = params.set('q', filters.q);
    return this.http.get(`${this.base}records/`, { params });
  }

  getRecordDetail(id: number): Observable<any> {
    return this.http.get(`${this.base}records/${id}/`);
  }

  createLetter(formData: FormData): Observable<any> {
    return this.http.post(`${this.base}records/`, formData);
  }

  updateLetter(id: number, payload: FormData | any): Observable<any> {
    return this.http.patch(`${this.base}records/${id}/`, payload);
  }

  deleteLetter(id: number): Observable<any> {
    return this.http.delete(`${this.base}records/${id}/`);
  }

  downloadLetter(id: number, mode: 'pdf' | 'uploaded' = 'pdf'): Observable<Blob> {
    return this.http.get(`${this.base}records/${id}/download/`, {
      params: new HttpParams().set('mode', mode),
      responseType: 'blob',
    });
  }

  acknowledgeLetter(id: number, remarks = ''): Observable<any> {
    return this.http.post(`${this.base}records/${id}/acknowledge/`, { remarks });
  }
}
