import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class AppraisalService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private get base(): string {
    return this.endpoints.appraisalBase;
  }

  getCycles(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}cycles/`);
  }

  createCycle(payload: any): Observable<any> {
    return this.http.post(`${this.base}cycles/`, payload);
  }

  updateCycle(cycleId: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}cycles/${cycleId}/`, payload);
  }

  enrollCycle(cycleId: number, employeeIds?: number[]): Observable<any> {
    return this.http.post(`${this.base}cycles/${cycleId}/enroll/`, {
      employee_ids: employeeIds || null,
    });
  }

  exportCycleReport(cycleId: number, fileFormat: 'csv' | 'xlsx' = 'csv'): Observable<Blob> {
    return this.http.get(`${this.base}cycles/${cycleId}/export/`, {
      params: new HttpParams().set('file_format', fileFormat),
      responseType: 'blob',
    });
  }

  getTemplates(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}templates/`);
  }

  createTemplate(payload: any): Observable<any> {
    return this.http.post(`${this.base}templates/`, payload);
  }

  getMyAppraisals(): Observable<any> {
    return this.http.get(`${this.base}my/`);
  }

  getRecords(filters: { scope?: string; cycle_id?: any; status?: string; q?: string } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.scope) params = params.set('scope', filters.scope);
    if (filters.cycle_id) params = params.set('cycle_id', String(filters.cycle_id));
    if (filters.status) params = params.set('status', filters.status);
    if (filters.q) params = params.set('q', filters.q);
    return this.http.get(`${this.base}records/`, { params });
  }

  getRecordDetail(id: number): Observable<any> {
    return this.http.get(`${this.base}records/${id}/`);
  }

  applyTemplate(appraisalId: number, templateId: number | null = null): Observable<any> {
    return this.http.post(`${this.base}records/${appraisalId}/apply-template/`, {
      template_id: templateId,
      replace_existing: true,
    });
  }

  saveDraftGoals(appraisalId: number, goals: any[]): Observable<any> {
    return this.http.put(`${this.base}records/${appraisalId}/goals/`, { goals });
  }

  submitGoals(appraisalId: number): Observable<any> {
    return this.http.post(`${this.base}records/${appraisalId}/submit-goals/`, {});
  }

  approveGoals(appraisalId: number, action: 'APPROVE' | 'SEND_BACK', remarks = ''): Observable<any> {
    return this.http.post(`${this.base}records/${appraisalId}/approve-goals/`, { action, remarks });
  }

  submitSelfReview(
    appraisalId: number,
    payload: { goals: any[]; self_summary_comments: string }
  ): Observable<any> {
    return this.http.post(`${this.base}records/${appraisalId}/self-review/`, payload);
  }

  submitRmReview(appraisalId: number, payload: any): Observable<any> {
    return this.http.post(`${this.base}records/${appraisalId}/rm-review/`, payload);
  }

  submitAmFinalize(appraisalId: number, payload: any): Observable<any> {
    return this.http.post(`${this.base}records/${appraisalId}/am-finalize/`, payload);
  }
}
