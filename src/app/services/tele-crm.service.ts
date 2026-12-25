import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class TeleCrmService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private get base(): string {
    return this.endpoints.teleCrmBase;
  }

  // Projects & Campaigns
  getProjects(activeOnly = false): Observable<any[]> {
    const params = activeOnly ? new HttpParams().set('active_only', 'true') : undefined;
    return this.http.get<any[]>(`${this.base}projects/`, { params });
  }

  createProject(payload: any): Observable<any> {
    return this.http.post(`${this.base}projects/`, payload);
  }

  updateProject(id: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}projects/${id}/`, payload);
  }

  getCampaigns(activeOnly = false, projectId?: number): Observable<any[]> {
    let params = new HttpParams();
    if (activeOnly) params = params.set('active_only', 'true');
    if (projectId) params = params.set('project_id', String(projectId));
    return this.http.get<any[]>(`${this.base}campaigns/`, { params });
  }

  createCampaign(payload: any): Observable<any> {
    return this.http.post(`${this.base}campaigns/`, payload);
  }

  updateCampaign(id: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}campaigns/${id}/`, payload);
  }

  // Caller Profiles & Settings
  getCallers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}callers/`);
  }

  updateCallerProfile(userId: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}callers/${userId}/`, payload);
  }

  // Contacts & DNC
  getContacts(filters: { q?: string; is_dnc?: string; language?: string; page?: number } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.q) params = params.set('q', filters.q);
    if (filters.is_dnc) params = params.set('is_dnc', filters.is_dnc);
    if (filters.language) params = params.set('language', filters.language);
    if (filters.page) params = params.set('page', String(filters.page));
    return this.http.get(`${this.base}contacts/`, { params });
  }

  getContactDetail(id: number): Observable<any> {
    return this.http.get(`${this.base}contacts/${id}/`);
  }

  createManualLead(payload: any): Observable<any> {
    return this.http.post(`${this.base}contacts/`, payload);
  }

  anonymizeContact(id: number, reason: string): Observable<any> {
    return this.http.post(`${this.base}contacts/${id}/anonymize/`, { reason });
  }

  getDncList(q = '', activeOnly = true): Observable<any> {
    let params = new HttpParams().set('active_only', activeOnly ? 'true' : 'false');
    if (q) params = params.set('q', q);
    return this.http.get(`${this.base}dnc/`, { params });
  }

  addDnc(phone: string, reason: string): Observable<any> {
    return this.http.post(`${this.base}dnc/`, { phone, reason });
  }

  deactivateDnc(id: number): Observable<any> {
    return this.http.post(`${this.base}dnc/${id}/deactivate/`, {});
  }

  getAuditLogs(action = '', page = 1): Observable<any> {
    let params = new HttpParams().set('page', String(page));
    if (action) params = params.set('action', action);
    return this.http.get(`${this.base}audit-logs/`, { params });
  }

  // Import Centre & Duplicates
  getMappingTemplates(): Observable<any> {
    return this.http.get(`${this.base}imports/templates/`);
  }

  getImportBatches(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}imports/batches/`);
  }

  uploadImportBatch(formData: FormData): Observable<any> {
    return this.http.post(`${this.base}imports/batches/`, formData);
  }

  getImportBatchDetail(id: number): Observable<any> {
    return this.http.get(`${this.base}imports/batches/${id}/`);
  }

  previewImportBatch(id: number, columnMap: Record<string, string>, saveTemplateName = ''): Observable<any> {
    return this.http.post(`${this.base}imports/batches/${id}/preview/`, {
      column_map: columnMap,
      save_template_name: saveTemplateName,
    });
  }

  commitImportBatch(id: number, autoAllocate = true, retryFailedOnly = false): Observable<any> {
    return this.http.post(`${this.base}imports/batches/${id}/commit/`, {
      auto_allocate: autoAllocate,
      retry_failed_only: retryFailedOnly,
    });
  }

  rollbackImportBatch(id: number): Observable<any> {
    return this.http.post(`${this.base}imports/batches/${id}/rollback/`, {});
  }

  downloadImportErrorCsv(id: number): Observable<Blob> {
    return this.http.get(`${this.base}imports/batches/${id}/errors/`, { responseType: 'blob' });
  }

  getDuplicateReviews(status = 'pending'): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}duplicates/`, {
      params: new HttpParams().set('status', status),
    });
  }

  resolveDuplicate(id: number, action: 'merge' | 'create_new' | 'skip', notes = ''): Observable<any> {
    return this.http.post(`${this.base}duplicates/${id}/resolve/`, { action, notes });
  }

  // Telecaller Workspace & Calling
  getNextCall(filters: Record<string, any> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== null && v !== undefined && String(v).trim() !== '') {
        params = params.set(k, String(v).trim());
      }
    });
    return this.http.get(`${this.base}workspace/next-call/`, { params });
  }

  getWorkspaceQueues(queue = 'new', filters: Record<string, any> = {}): Observable<any> {
    let params = new HttpParams().set('queue', queue);
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== null && v !== undefined && String(v).trim() !== '') {
        params = params.set(k, String(v).trim());
      }
    });
    return this.http.get(`${this.base}workspace/queues/`, { params });
  }

  getTaskDetail(taskId: number): Observable<any> {
    return this.http.get(`${this.base}tasks/${taskId}/`);
  }

  startCall(taskId: number): Observable<any> {
    return this.http.post(`${this.base}tasks/${taskId}/start-call/`, {});
  }

  submitDisposition(taskId: number, payload: any): Observable<any> {
    return this.http.post(`${this.base}tasks/${taskId}/disposition/`, payload);
  }

  lookupRecentLeads(q = ''): Observable<any[]> {
    const params = q ? new HttpParams().set('q', q) : undefined;
    return this.http.get<any[]>(`${this.base}workspace/recent-lookup/`, { params });
  }

  logReturnCall(taskId: number, payload: any): Observable<any> {
    return this.http.post(`${this.base}tasks/${taskId}/return-call/`, payload);
  }

  // Allocation & Tasks
  getTasks(filters: Record<string, any> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') params = params.set(k, String(v));
    });
    return this.http.get(`${this.base}tasks/`, { params });
  }

  getCallHistory(filters: {
    q?: string;
    caller_id?: any;
    disposition?: string;
    date_from?: string;
    date_to?: string;
    quick_save_only?: boolean;
    page?: number;
  } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.q) params = params.set('q', filters.q);
    if (filters.caller_id) params = params.set('caller_id', String(filters.caller_id));
    if (filters.disposition) params = params.set('disposition', filters.disposition);
    if (filters.date_from) params = params.set('date_from', filters.date_from);
    if (filters.date_to) params = params.set('date_to', filters.date_to);
    if (filters.quick_save_only) params = params.set('quick_save_only', 'true');
    if (filters.page) params = params.set('page', String(filters.page));
    return this.http.get(`${this.base}call-history/`, { params });
  }

  exportCallHistory(
    filters: {
      q?: string;
      caller_id?: any;
      disposition?: string;
      date_from?: string;
      date_to?: string;
      quick_save_only?: boolean;
    } = {},
    fileFormat: 'csv' | 'xlsx' = 'csv'
  ): Observable<Blob> {
    let params = new HttpParams().set('file_format', fileFormat);
    if (filters.q) params = params.set('q', filters.q);
    if (filters.caller_id) params = params.set('caller_id', String(filters.caller_id));
    if (filters.disposition) params = params.set('disposition', filters.disposition);
    if (filters.date_from) params = params.set('date_from', filters.date_from);
    if (filters.date_to) params = params.set('date_to', filters.date_to);
    if (filters.quick_save_only) params = params.set('quick_save_only', 'true');
    return this.http.get(`${this.base}call-history/export/`, { params, responseType: 'blob' });
  }

  reassignTasks(payload: {
    task_ids?: number[];
    assign_matching?: boolean;
    filters?: Record<string, any>;
    limit?: number;
    new_owner_id: number | null;
    reason: string;
    transfer_open_callbacks: boolean;
  }): Observable<any> {
    return this.http.post(`${this.base}tasks/reassign/`, payload);
  }

  resolveContactInfo(taskId: number, phone: string): Observable<any> {
    return this.http.post(`${this.base}tasks/${taskId}/resolve-contact-info/`, { phone });
  }

  getAllocationWorkload(): Observable<any> {
    return this.http.get(`${this.base}allocation/workload/`);
  }

  getAllocationRules(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}allocation/rules/`);
  }

  createAllocationRule(payload: any): Observable<any> {
    return this.http.post(`${this.base}allocation/rules/`, payload);
  }

  updateAllocationRule(id: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}allocation/rules/${id}/`, payload);
  }

  deleteAllocationRule(id: number): Observable<any> {
    return this.http.delete(`${this.base}allocation/rules/${id}/`);
  }

  runAutoAllocation(): Observable<any> {
    return this.http.post(`${this.base}allocation/run/`, {});
  }

  // Pledges & Verification (Admin & Management review; owner Telecaller mark-paid)
  getPledges(filters: { status?: string; project_id?: any; campaign_id?: any; q?: string } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.project_id) params = params.set('project_id', String(filters.project_id));
    if (filters.campaign_id) params = params.set('campaign_id', String(filters.campaign_id));
    if (filters.q) params = params.set('q', filters.q);
    return this.http.get(`${this.base}pledges/`, { params });
  }

  markPledgePaid(id: number, payload: any): Observable<any> {
    return this.http.post(`${this.base}pledges/${id}/mark-paid/`, payload);
  }

  verifyPledge(id: number, payload: any): Observable<any> {
    return this.http.post(`${this.base}pledges/${id}/verify/`, payload);
  }

  rejectPledge(id: number, reason: string, outcome: 'return_to_caller' | 'cancel_no_payment' = 'return_to_caller'): Observable<any> {
    return this.http.post(`${this.base}pledges/${id}/reject/`, { reason, outcome });
  }

  markLapsedPledges(): Observable<any> {
    return this.http.post(`${this.base}pledges/mark-lapsed/`, {});
  }

  exportDailyBundle(type: 'pledges' | 'updated_contacts' | 'dnc_list', dateFrom = '', dateTo = ''): Observable<Blob> {
    let params = new HttpParams().set('type', type);
    if (dateFrom) params = params.set('date_from', dateFrom);
    if (dateTo) params = params.set('date_to', dateTo);
    return this.http.get(`${this.base}exports/`, { params, responseType: 'blob' });
  }

  // Analytics & Integrity
  getSupervisorDashboard(filters: Record<string, any> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, String(v));
    });
    return this.http.get(`${this.base}analytics/dashboard/`, { params });
  }

  getIntegrityReport(dateFrom = '', dateTo = ''): Observable<any> {
    let params = new HttpParams();
    if (dateFrom) params = params.set('date_from', dateFrom);
    if (dateTo) params = params.set('date_to', dateTo);
    return this.http.get(`${this.base}integrity/`, { params });
  }

  submitSpotCheck(attemptId: number, spotCheckStatus: string, notes: string): Observable<any> {
    return this.http.post(`${this.base}integrity/spot-check/${attemptId}/`, {
      spot_check_status: spotCheckStatus,
      spot_check_notes: notes,
    });
  }

  // Silent Telecaller Telemetry (swallows errors silently so caller never sees anything)
  logTelemetryEvent(
    eventType: string,
    taskId: number | null = null,
    attemptId: number | null = null,
    metadata: Record<string, any> = {}
  ): void {
    this.http
      .post(`${this.base}telemetry/event/`, {
        event_type: eventType,
        task_id: taskId,
        attempt_id: attemptId,
        metadata,
      })
      .pipe(catchError(() => of(null)))
      .subscribe();
  }

  // Admin & Management ONLY Telecaller Activity Monitor
  getTelecallerActivityOverview(dateFrom = '', dateTo = ''): Observable<any> {
    let params = new HttpParams();
    if (dateFrom) params = params.set('date_from', dateFrom);
    if (dateTo) params = params.set('date_to', dateTo);
    return this.http.get(`${this.base}telemetry/overview/`, { params });
  }

  getTelecallerMovementTimeline(callerId: number, dateStr = ''): Observable<any> {
    let params = new HttpParams();
    if (dateStr) params = params.set('date', dateStr);
    return this.http.get(`${this.base}telemetry/callers/${callerId}/timeline/`, { params });
  }

  // Integrations & Webhooks (Admin & Management)
  getWebhookHealth(provider = ''): Observable<any> {
    const params = provider ? new HttpParams().set('provider', provider) : undefined;
    return this.http.get(`${this.base}integrations/webhooks/`, { params });
  }

  replayWebhookEvent(id: number): Observable<any> {
    return this.http.post(`${this.base}integrations/webhooks/${id}/replay/`, {});
  }

  pullMetaSafetyNet(): Observable<any> {
    return this.http.post(`${this.base}integrations/meta/pull/`, {});
  }
}
