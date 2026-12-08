import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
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

  getDepartments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}departments/`);
  }

  getProjects(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}projects/`);
  }

  createProject(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}projects/`, payload);
  }

  getEmployees(search = ''): Observable<any[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    return this.http.get<any[]>(`${this.baseUrl}employees/`, { params });
  }

  getTaskTemplates(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(this.baseUrl, { params });
  }

  createTask(payload: FormData | any): Observable<any> {
    return this.http.post<any>(this.baseUrl, payload);
  }

  toggleTaskActive(taskId: number, is_active: boolean): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}${taskId}/`, { is_active });
  }

  getTaskDetail(taskId: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}${taskId}/`);
  }

  updateTask(taskId: number, payload: any): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}${taskId}/`, payload);
  }

  generateRecurring(frequency?: string, forceToday = true): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}generate-recurring/`, {
      frequency,
      force_today: forceToday,
    });
  }

  getInstances(filters: Record<string, string | number | boolean | null | undefined> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, String(v));
    });
    return this.http.get<any>(`${this.baseUrl}instances/`, { params });
  }

  skipInstance(instanceId: number, reason: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}instances/${instanceId}/skip/`, { reason });
  }

  assignInstance(instanceId: number, employeeIds?: number[], status = 'ASSIGNED'): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}instances/${instanceId}/assign/`, {
      employee_ids: employeeIds || [],
      status,
    });
  }

  updateAssignment(assignmentId: number, payload: any): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}assignments/${assignmentId}/update/`, payload);
  }

  reviewAssignment(assignmentId: number, decision: 'APPROVED' | 'REJECTED', remarks = ''): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}assignments/${assignmentId}/review/`, {
      decision,
      remarks,
    });
  }

  addComment(assignmentId: number, comment: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}assignments/${assignmentId}/comment/`, { comment });
  }

  uploadAssignmentFile(assignmentId: number, file: File, attachment_type = 'SUBMISSION'): Observable<any> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('attachment_type', attachment_type);
    return this.http.post<any>(`${this.baseUrl}assignments/${assignmentId}/attachment/`, fd);
  }

  requestExtension(assignmentId: number, requested_due_date: string, remarks = ''): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}assignments/${assignmentId}/extension/`, {
      requested_due_date,
      remarks,
    });
  }

  getApprovals(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}approvals/`, { params });
  }

  processApproval(approvalId: number, decision: 'APPROVED' | 'REJECTED', remarks = ''): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}approvals/${approvalId}/process/`, {
      decision,
      remarks,
    });
  }

  getRequests(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}requests/`, { params });
  }

  createRequest(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}requests/`, payload);
  }

  processRequest(requestId: number, payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}requests/${requestId}/process/`, payload);
  }

  getDashboardReport(filters: Record<string, string> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any>(`${this.baseUrl}reports/dashboard/`, { params });
  }
}
