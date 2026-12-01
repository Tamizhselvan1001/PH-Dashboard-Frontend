import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class LeadsService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private get baseUrl(): string {
    return this.endpoints.serverUrl + 'leads/';
  }

  // ── Sources ───────────────────────────────────────────────────────
  getSources(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}sources/`);
  }

  // ── Upload ────────────────────────────────────────────────────────
  uploadLead(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}upload/`, payload);
  }

  bulkUploadLeads(file: File, preview = false): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    if (preview) {
      formData.append('preview', 'true');
    }
    return this.http.post(`${this.baseUrl}upload/bulk/`, formData);
  }

  downloadTemplate(format: 'xlsx' | 'csv' = 'xlsx'): Observable<Blob> {
    return this.http.get(`${this.baseUrl}upload/template/?file_type=${format}`, {
      responseType: 'blob',
    });
  }

  // ── Lead Show / Assign / Export (Phase 3) ─────────────────────────
  getLeads(paramsObj: any = {}): Observable<any> {
    let params = new HttpParams();
    Object.keys(paramsObj).forEach((k) => {
      if (paramsObj[k] !== null && paramsObj[k] !== undefined && paramsObj[k] !== '') {
        params = params.set(k, String(paramsObj[k]));
      }
    });
    return this.http.get(this.baseUrl, { params });
  }

  updateLead(id: number, payload: any): Observable<any> {
    return this.http.patch(`${this.baseUrl}${id}/`, payload);
  }

  assignLeads(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}assign/`, payload);
  }

  exportLeads(paramsObj: any = {}, format: 'xlsx' | 'csv' = 'xlsx'): Observable<Blob> {
    let params = new HttpParams().set('file_type', format);
    Object.keys(paramsObj).forEach((k) => {
      if (paramsObj[k] !== null && paramsObj[k] !== undefined && paramsObj[k] !== '') {
        params = params.set(k, String(paramsObj[k]));
      }
    });
    return this.http.get(`${this.baseUrl}export/`, {
      params,
      responseType: 'blob',
    });
  }

  // ── History & Calls & Dashboard (Phase 4–6) ───────────────────────
  getLeadHistory(paramsObj: any = {}): Observable<any> {
    let params = new HttpParams();
    Object.keys(paramsObj).forEach((k) => {
      if (paramsObj[k] !== null && paramsObj[k] !== undefined && paramsObj[k] !== '') {
        params = params.set(k, String(paramsObj[k]));
      }
    });
    return this.http.get(`${this.baseUrl}history/`, { params });
  }

  getCallHistory(paramsObj: any = {}): Observable<any> {
    let params = new HttpParams();
    Object.keys(paramsObj).forEach((k) => {
      if (paramsObj[k] !== null && paramsObj[k] !== undefined && paramsObj[k] !== '') {
        params = params.set(k, String(paramsObj[k]));
      }
    });
    return this.http.get(`${this.baseUrl}calls/`, { params });
  }

  addCallRecord(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}calls/`, payload);
  }

  getLeadDashboard(paramsObj: any = {}): Observable<any> {
    let params = new HttpParams();
    Object.keys(paramsObj).forEach((k) => {
      if (paramsObj[k] !== null && paramsObj[k] !== undefined && paramsObj[k] !== '') {
        params = params.set(k, String(paramsObj[k]));
      }
    });
    return this.http.get(`${this.baseUrl}dashboard/`, { params });
  }

  // ── Telecaller Lead Requests ──────────────────────────────────────
  getLeadRequests(statusFilter = ''): Observable<any[]> {
    let params = new HttpParams();
    if (statusFilter) params = params.set('status', statusFilter);
    return this.http.get<any[]>(`${this.baseUrl}request-leads/`, { params });
  }

  requestNewLeads(payload: { requested_count: number; notes?: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}request-leads/`, payload);
  }

  processLeadRequest(id: number, action: 'fulfill' | 'reject'): Observable<any> {
    return this.http.post(`${this.baseUrl}request-leads/${id}/action/`, { action });
  }
}
