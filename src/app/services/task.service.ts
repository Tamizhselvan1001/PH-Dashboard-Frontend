import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({ providedIn: 'root' })
export class TaskService {
  constructor(private http: HttpClient, private endPoints: EndPoints) {}

  private get baseUrl(): string {
    return `${this.endPoints.serverUrl}tasks/`;
  }

  get serverBaseUrl(): string {
    return this.endPoints.serverUrl.replace(/\/$/, '');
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

  getDepartments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}departments/`, { headers: this.getHeaders() });
  }

  getProjects(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}projects/`, { headers: this.getHeaders() });
  }

  createProject(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}projects/`, payload, { headers: this.getHeaders() });
  }

  getEmployees(search = ''): Observable<any[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    return this.http.get<any[]>(`${this.baseUrl}employees/`, { headers: this.getHeaders(), params });
  }

  getTaskTemplates(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(this.baseUrl, { headers: this.getHeaders(), params });
  }

  createTask(payload: FormData | any): Observable<any> {
    const isForm = payload instanceof FormData;
    return this.http.post<any>(this.baseUrl, payload, { headers: this.getHeaders(isForm) });
  }

  toggleTaskActive(taskId: number, is_active: boolean): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}${taskId}/`, { is_active }, { headers: this.getHeaders() });
  }

  generateRecurring(frequency?: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}generate-recurring/`, { frequency }, { headers: this.getHeaders() });
  }

  getInstances(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}instances/`, { headers: this.getHeaders(), params });
  }

  skipInstance(instanceId: number, reason: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}instances/${instanceId}/skip/`, { reason }, { headers: this.getHeaders() });
  }

  assignInstance(instanceId: number, employeeIds?: number[], status = 'ASSIGNED'): Observable<any> {
    return this.http.post<any>(
      `${this.baseUrl}instances/${instanceId}/assign/`,
      { employee_ids: employeeIds || [], status },
      { headers: this.getHeaders() }
    );
  }

  updateAssignment(assignmentId: number, payload: any): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}assignments/${assignmentId}/update/`, payload, { headers: this.getHeaders() });
  }

  reviewAssignment(assignmentId: number, decision: 'APPROVED' | 'REJECTED', remarks = ''): Observable<any> {
    return this.http.post<any>(
      `${this.baseUrl}assignments/${assignmentId}/review/`,
      { decision, remarks },
      { headers: this.getHeaders() }
    );
  }

  addComment(assignmentId: number, comment: string): Observable<any> {
    return this.http.post<any>(
      `${this.baseUrl}assignments/${assignmentId}/comment/`,
      { comment },
      { headers: this.getHeaders() }
    );
  }

  uploadAssignmentFile(assignmentId: number, file: File, attachment_type = 'SUBMISSION'): Observable<any> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('attachment_type', attachment_type);
    return this.http.post<any>(
      `${this.baseUrl}assignments/${assignmentId}/attachment/`,
      fd,
      { headers: this.getHeaders(true) }
    );
  }

  requestExtension(assignmentId: number, requested_due_date: string, remarks = ''): Observable<any> {
    return this.http.post<any>(
      `${this.baseUrl}assignments/${assignmentId}/extension/`,
      { requested_due_date, remarks },
      { headers: this.getHeaders() }
    );
  }

  getApprovals(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}approvals/`, { headers: this.getHeaders(), params });
  }

  processApproval(approvalId: number, decision: 'APPROVED' | 'REJECTED', remarks = ''): Observable<any> {
    return this.http.post<any>(
      `${this.baseUrl}approvals/${approvalId}/process/`,
      { decision, remarks },
      { headers: this.getHeaders() }
    );
  }

  getRequests(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}requests/`, { headers: this.getHeaders(), params });
  }

  createRequest(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}requests/`, payload, { headers: this.getHeaders() });
  }

  processRequest(requestId: number, payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}requests/${requestId}/process/`, payload, { headers: this.getHeaders() });
  }

  getDashboardReport(filters: Record<string, string> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any>(`${this.baseUrl}reports/dashboard/`, { headers: this.getHeaders(), params });
  }
}
