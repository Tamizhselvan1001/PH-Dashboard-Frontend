import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

export interface SalarySplitPreview {
  monthly_fixed_salary: number;
  annual_ctc: number;
  basic: number;
  hra: number;
  statutory_allowance: number;
  supplementary_allowance: number;
}

@Injectable({
  providedIn: 'root',
})
export class PayrollService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private get base(): string {
    return this.endpoints.payrollBase;
  }

  computeSplitPreview(monthlyFixed: number, settings?: any): SalarySplitPreview {
    const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
    const fixed = round2(Math.max(0, Number(monthlyFixed) || 0));
    const basicPct = Number(settings?.basic_percent ?? 45) / 100;
    const hraPct = Number(settings?.hra_percent_of_basic ?? 50) / 100;
    const statPct = Number(settings?.statutory_percent_of_remaining ?? 40) / 100;

    const basic = round2(fixed * basicPct);
    const hra = round2(basic * hraPct);
    const remaining = Math.max(0, round2(fixed - basic - hra));
    const statutory = round2(remaining * statPct);
    const supplementary = Math.max(0, round2(remaining - statutory));

    return {
      monthly_fixed_salary: fixed,
      annual_ctc: round2(fixed * 12),
      basic,
      hra,
      statutory_allowance: statutory,
      supplementary_allowance: supplementary,
    };
  }

  // Management-only Dashboard & Settings
  getDashboard(): Observable<any> {
    return this.http.get(`${this.base}dashboard/`);
  }

  getSettings(): Observable<any> {
    return this.http.get(`${this.base}settings/`);
  }

  updateSettings(payload: any): Observable<any> {
    return this.http.patch(`${this.base}settings/`, payload);
  }

  // Management-only Salaries
  getSalaries(): Observable<any> {
    return this.http.get(`${this.base}salaries/`);
  }

  saveSalary(payload: any): Observable<any> {
    return this.http.post(`${this.base}salaries/`, payload);
  }

  getSalaryHistory(empId: number): Observable<any> {
    return this.http.get(`${this.base}salaries/${empId}/`);
  }

  // Management-only Runs & Payslips
  getRuns(): Observable<any> {
    return this.http.get(`${this.base}runs/`);
  }

  generateRun(
    year: number,
    month: number,
    options?: {
      employee_ids?: number[];
      allow_refresh_existing?: boolean;
      overwrite_paid?: boolean;
    }
  ): Observable<any> {
    return this.http.post(`${this.base}runs/`, {
      year,
      month,
      ...(options || {}),
    });
  }

  reopenRun(runId: number): Observable<any> {
    return this.http.post(`${this.base}runs/${runId}/reopen/`, {});
  }

  getRunDetail(runId: number): Observable<any> {
    return this.http.get(`${this.base}runs/${runId}/`);
  }

  adjustPayslip(payslipId: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}payslips/${payslipId}/`, payload);
  }

  lockRun(runId: number): Observable<any> {
    return this.http.post(`${this.base}runs/${runId}/lock/`, {});
  }

  publishRun(runId: number): Observable<any> {
    return this.http.post(`${this.base}runs/${runId}/publish/`, {});
  }

  downloadBankExport(runId: number, fileFormat: 'xlsx' | 'csv' = 'xlsx'): Observable<Blob> {
    const params = new HttpParams().set('file_format', fileFormat);
    return this.http.get(`${this.base}runs/${runId}/bank-export/`, {
      params,
      responseType: 'blob',
    });
  }

  downloadPayoutSheet(year: number, month: number): Observable<Blob> {
    const params = new HttpParams().set('year', year).set('month', month);
    return this.http.get(`${this.base}payout-sheet/`, {
      params,
      responseType: 'blob',
    });
  }

  downloadPayslipPdf(payslipId: number): Observable<Blob> {
    return this.http.get(`${this.base}payslips/${payslipId}/pdf/`, {
      responseType: 'blob',
    });
  }

  // Management-only Loans / Advances
  getLoans(): Observable<any> {
    return this.http.get(`${this.base}loans/`);
  }

  createLoan(payload: any): Observable<any> {
    return this.http.post(`${this.base}loans/`, payload);
  }

  updateLoan(loanId: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}loans/${loanId}/`, payload);
  }

  deleteLoan(loanId: number): Observable<any> {
    return this.http.delete(`${this.base}loans/${loanId}/`);
  }

  // HR & Management LOP Reviews & Bank Directory
  getLopReviews(year?: number, month?: number, status?: string, refresh = false): Observable<any> {
    let params = new HttpParams();
    if (year) params = params.set('year', String(year));
    if (month) params = params.set('month', String(month));
    if (status) params = params.set('status', status);
    if (refresh) params = params.set('refresh', 'true');
    return this.http.get(`${this.base}lop-reviews/`, { params });
  }

  actOnLopReview(
    reviewId: number,
    payload: { action: 'approve' | 'waive' | 'override'; approved_days?: number; remarks?: string }
  ): Observable<any> {
    return this.http.post(`${this.base}lop-reviews/${reviewId}/action/`, payload);
  }

  getBankDirectory(): Observable<any> {
    return this.http.get(`${this.base}bank-details/`);
  }

  updateEmployeeBank(empId: number, payload: any): Observable<any> {
    return this.http.patch(`${this.base}bank-details/${empId}/`, payload);
  }

  // Self-Service (All Employees)
  getMyPayslips(): Observable<any> {
    return this.http.get(`${this.base}my-payslips/`);
  }

  downloadMyPayslipPdf(payslipId: number): Observable<Blob> {
    return this.http.get(`${this.base}my-payslips/${payslipId}/pdf/`, {
      responseType: 'blob',
    });
  }

  getMyBankDetails(): Observable<any> {
    return this.http.get(`${this.base}my-bank-details/`);
  }

  saveMyBankDetails(payload: any): Observable<any> {
    return this.http.patch(`${this.base}my-bank-details/`, payload);
  }
}
