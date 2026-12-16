import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class ExitManagementService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private get base(): string {
    return this.endpoints.exitBase;
  }

  getMyResignation(): Observable<any> {
    return this.http.get(`${this.base}my/`);
  }

  submitResignation(payload: {
    reason_category: string;
    reason_details: string;
    preferred_last_working_day?: string | null;
  }): Observable<any> {
    return this.http.post(`${this.base}requests/`, payload);
  }

  getResignations(filters: { scope?: string; status?: string; q?: string } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.scope) params = params.set('scope', filters.scope);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.q) params = params.set('q', filters.q);
    return this.http.get(`${this.base}requests/`, { params });
  }

  getResignationDetail(id: number): Observable<any> {
    return this.http.get(`${this.base}requests/${id}/`);
  }

  withdrawResignation(id: number, reason = ''): Observable<any> {
    return this.http.post(`${this.base}requests/${id}/withdraw/`, { reason });
  }

  rmReviewResignation(
    id: number,
    payload: {
      rm_decision: 'APPROVE_WITH_NOTICE' | 'APPROVE_WITHOUT_NOTICE' | 'REJECT';
      rm_notice_period_days?: number;
      rm_recommended_lwd?: string | null;
      rm_comments: string;
    }
  ): Observable<any> {
    return this.http.post(`${this.base}requests/${id}/rm-review/`, payload);
  }

  amFinalDecision(
    id: number,
    payload: {
      am_decision: 'APPROVE' | 'REJECT';
      final_notice_served?: boolean;
      final_notice_period_days?: number;
      final_last_working_day?: string | null;
      notice_buyout_applicable?: boolean;
      am_comments: string;
    }
  ): Observable<any> {
    return this.http.post(`${this.base}requests/${id}/am-decision/`, payload);
  }

  syncExitAssets(resignationId: number): Observable<any> {
    return this.http.post(`${this.base}requests/${resignationId}/sync-assets/`, {});
  }

  updateClearanceTrack(
    clearanceId: number,
    payload: { status: string; remarks?: string }
  ): Observable<any> {
    return this.http.patch(`${this.base}clearances/${clearanceId}/`, payload);
  }

  updateAssetClearance(
    assetItemId: number,
    payload: {
      status: string;
      returned_condition?: string;
      recovery_amount?: number;
      notes?: string;
    }
  ): Observable<any> {
    return this.http.patch(`${this.base}assets/${assetItemId}/`, payload);
  }

  updateFnFSettlement(resignationId: number, payload: Record<string, any>): Observable<any> {
    return this.http.patch(`${this.base}requests/${resignationId}/fnf/`, payload);
  }

  completeExit(
    resignationId: number,
    payload: { completion_remarks?: string; close_recovered_loans?: boolean }
  ): Observable<any> {
    return this.http.post(`${this.base}requests/${resignationId}/complete/`, payload);
  }
}
