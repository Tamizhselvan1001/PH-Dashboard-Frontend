import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class AssetService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private get baseUrl(): string {
    return `${this.endpoints.serverUrl}assets/`;
  }

  // Dashboard
  getDashboard(): Observable<any> {
    return this.http.get(`${this.baseUrl}dashboard/`);
  }

  // Inventory
  getInventory(filters: Record<string, string> = {}): Observable<any> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get(`${this.baseUrl}inventory/`, { params });
  }

  createAsset(payload: FormData | any): Observable<any> {
    return this.http.post(`${this.baseUrl}inventory/`, payload);
  }

  updateAsset(id: number, payload: FormData | any): Observable<any> {
    return this.http.patch(`${this.baseUrl}inventory/${id}/`, payload);
  }

  archiveAsset(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}inventory/${id}/`);
  }

  getAssetProfile(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}inventory/${id}/profile/`);
  }

  bulkImportAssets(file: File): Observable<any> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post(`${this.baseUrl}inventory/bulk-import/`, fd);
  }

  // Self-service & Employee Directory
  getMyAssets(): Observable<any> {
    return this.http.get(`${this.baseUrl}my-assets/`);
  }

  getEmployeeAssets(empId: string | number): Observable<any> {
    return this.http.get(`${this.baseUrl}employee/${empId}/assets/`);
  }

  // Requests
  getRequests(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}requests/`, { params });
  }

  createRequest(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}requests/`, payload);
  }

  approveRejectRequest(id: number, action: 'approve' | 'reject', remarks = ''): Observable<any> {
    return this.http.post(`${this.baseUrl}requests/${id}/approve-reject/`, { action, remarks });
  }

  // Procurements
  getProcurements(status = ''): Observable<any[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<any[]>(`${this.baseUrl}procurements/`, { params });
  }

  createProcurement(payload: FormData | any): Observable<any> {
    return this.http.post(`${this.baseUrl}procurements/`, payload);
  }

  updateProcurement(id: number, payload: FormData | any): Observable<any> {
    return this.http.patch(`${this.baseUrl}procurements/${id}/`, payload);
  }

  approveRejectProcurement(id: number, action: 'approve' | 'reject', remarks = ''): Observable<any> {
    return this.http.post(`${this.baseUrl}procurements/${id}/approve-reject/`, { action, remarks });
  }

  receiveProcurement(id: number, payload: { location?: number | null; items: Array<{ asset_tag: string; serial_number?: string; name?: string }> }): Observable<any> {
    return this.http.post(`${this.baseUrl}procurements/${id}/receive/`, payload);
  }

  // Allocations
  getAllocations(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}allocations/`, { params });
  }

  createAllocation(payload: FormData | any): Observable<any> {
    return this.http.post(`${this.baseUrl}allocations/`, payload);
  }

  acknowledgeAllocation(id: number, remarks = ''): Observable<any> {
    return this.http.post(`${this.baseUrl}allocations/${id}/acknowledge/`, { remarks });
  }

  // Transfers
  getTransfers(status = ''): Observable<any[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<any[]>(`${this.baseUrl}transfers/`, { params });
  }

  createTransfer(payload: FormData | any): Observable<any> {
    return this.http.post(`${this.baseUrl}transfers/`, payload);
  }

  approveRejectTransfer(id: number, action: 'approve' | 'reject', remarks = ''): Observable<any> {
    return this.http.post(`${this.baseUrl}transfers/${id}/approve-reject/`, { action, remarks });
  }

  completeTransfer(id: number): Observable<any> {
    return this.http.post(`${this.baseUrl}transfers/${id}/complete/`, {});
  }

  // Returns (8-step)
  getReturns(status = ''): Observable<any[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<any[]>(`${this.baseUrl}returns/`, { params });
  }

  initiateReturn(payload: { asset: number; return_reason: string; initiation_notes?: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}returns/`, payload);
  }

  updateReturnStep(id: number, payload: FormData | any): Observable<any> {
    return this.http.patch(`${this.baseUrl}returns/${id}/`, payload);
  }

  completeReturn(id: number, post_return_action: string): Observable<any> {
    return this.http.post(`${this.baseUrl}returns/${id}/complete/`, { post_return_action });
  }

  // Maintenance & Repairs
  getMaintenance(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}maintenance/`, { params });
  }

  createMaintenance(payload: FormData | any): Observable<any> {
    return this.http.post(`${this.baseUrl}maintenance/`, payload);
  }

  updateMaintenance(id: number, payload: FormData | any): Observable<any> {
    return this.http.patch(`${this.baseUrl}maintenance/${id}/`, payload);
  }

  getMaintenanceDueAlerts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}maintenance/due-alerts/`);
  }

  // Disposals
  getDisposals(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}disposals/`);
  }

  createDisposal(payload: FormData | any): Observable<any> {
    return this.http.post(`${this.baseUrl}disposals/`, payload);
  }

  approveRejectDisposal(id: number, action: 'approve' | 'reject', remarks = ''): Observable<any> {
    return this.http.post(`${this.baseUrl}disposals/${id}/approve-reject/`, { action, remarks });
  }

  // Audits
  getAudits(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}audits/`);
  }

  createAudit(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}audits/`, payload);
  }

  getAuditDetail(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}audits/${id}/`);
  }

  verifyAuditItem(auditId: number, itemId: number, payload: any): Observable<any> {
    return this.http.patch(`${this.baseUrl}audits/${auditId}/items/${itemId}/`, payload);
  }

  completeAudit(auditId: number, summary_notes = ''): Observable<any> {
    return this.http.post(`${this.baseUrl}audits/${auditId}/complete/`, { summary_notes });
  }

  // History & Reports
  getHistory(filters: Record<string, string> = {}): Observable<any[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params = params.set(k, v);
    });
    return this.http.get<any[]>(`${this.baseUrl}history/`, { params });
  }

  getReport(type: string): Observable<any> {
    return this.http.get(`${this.baseUrl}reports/`, { params: { type } });
  }

  exportReport(type: string, format: 'csv' | 'xlsx'): Observable<Blob> {
    return this.http.get(`${this.baseUrl}reports/`, {
      params: { type, export: format },
      responseType: 'blob',
    });
  }

  // Settings
  getCategories(activeOnly = false): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}categories/`, {
      params: activeOnly ? { active_only: 'true' } : {},
    });
  }

  createCategory(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}categories/`, payload);
  }

  updateCategory(id: number, payload: any): Observable<any> {
    return this.http.patch(`${this.baseUrl}categories/${id}/`, payload);
  }

  getVendors(activeOnly = false): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}vendors/`, {
      params: activeOnly ? { active_only: 'true' } : {},
    });
  }

  createVendor(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}vendors/`, payload);
  }

  updateVendor(id: number, payload: any): Observable<any> {
    return this.http.patch(`${this.baseUrl}vendors/${id}/`, payload);
  }

  getLocations(activeOnly = false): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}locations/`, {
      params: activeOnly ? { active_only: 'true' } : {},
    });
  }

  createLocation(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}locations/`, payload);
  }

  updateLocation(id: number, payload: any): Observable<any> {
    return this.http.patch(`${this.baseUrl}locations/${id}/`, payload);
  }
}
