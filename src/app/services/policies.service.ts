import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class PoliciesService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private get base(): string {
    return this.endpoints.policiesBase;
  }

  getMyPolicies(filters: { category?: string; ack_status?: string; q?: string } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.category && filters.category !== 'ALL') params = params.set('category', filters.category);
    if (filters.ack_status && filters.ack_status !== 'ALL') params = params.set('ack_status', filters.ack_status);
    if (filters.q) params = params.set('q', filters.q);
    return this.http.get(`${this.base}my/`, { params });
  }

  getPendingSummary(): Observable<{ total_applicable: number; pending_count: number; overdue_count: number }> {
    return this.http.get<{ total_applicable: number; pending_count: number; overdue_count: number }>(
      `${this.base}pending-summary/`
    );
  }

  markRead(docId: number): Observable<any> {
    return this.http.post(`${this.base}documents/${docId}/mark-read/`, {});
  }

  acknowledgeDocument(docId: number, remarks = ''): Observable<any> {
    return this.http.post(`${this.base}documents/${docId}/acknowledge/`, { remarks });
  }

  downloadDocument(docId: number, mode: 'pdf' | 'uploaded' = 'pdf'): Observable<Blob> {
    return this.http.get(`${this.base}documents/${docId}/download/`, {
      params: new HttpParams().set('mode', mode),
      responseType: 'blob',
    });
  }

  getDocuments(filters: { category?: string; status?: string; q?: string } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.category && filters.category !== 'all') params = params.set('category', filters.category);
    if (filters.status && filters.status !== 'all') params = params.set('status', filters.status);
    if (filters.q) params = params.set('q', filters.q);
    return this.http.get(`${this.base}documents/`, { params });
  }

  createDocument(formData: FormData): Observable<any> {
    return this.http.post(`${this.base}documents/`, formData);
  }

  updateDocument(docId: number, payload: FormData | any): Observable<any> {
    return this.http.patch(`${this.base}documents/${docId}/`, payload);
  }

  deleteDocument(docId: number): Observable<any> {
    return this.http.delete(`${this.base}documents/${docId}/`);
  }

  publishNewVersion(docId: number, formData: FormData): Observable<any> {
    return this.http.post(`${this.base}documents/${docId}/new-version/`, formData);
  }

  getDocumentCompliance(docId: number): Observable<any> {
    return this.http.get(`${this.base}documents/${docId}/compliance/`);
  }

  exportComplianceReport(fileFormat: 'csv' | 'xlsx' = 'csv', documentId?: number): Observable<Blob> {
    let params = new HttpParams().set('file_format', fileFormat);
    if (documentId) params = params.set('document_id', String(documentId));
    return this.http.get(`${this.base}compliance/export/`, {
      params,
      responseType: 'blob',
    });
  }
}
