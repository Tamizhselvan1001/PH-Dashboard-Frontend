import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';

export interface BreakSummaryResponse {
  employee_id: number;
  emp_id: string;
  employee_name: string;
  date: string;
  has_checked_in: boolean;
  has_checked_out: boolean;
  in_time: string | null;
  out_time: string | null;
  is_on_break: boolean;
  ongoing_break: any | null;
  mrg_tea_minutes: number;
  lunch_minutes: number;
  eve_tea_minutes: number;
  other_minutes: number;
  mrg_tea_taken?: boolean;
  lunch_taken?: boolean;
  eve_tea_taken?: boolean;
  other_taken?: boolean;
  total_break_minutes: number;
  total_allowed_break_minutes: number;
  total_extra_break_minutes: number;
  gross_working_minutes: number;
  net_working_minutes: number;
  breaks: any[];
}

@Injectable({
  providedIn: 'root',
})
export class HrBreakService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json',
    });
  }

  startBreak(breakType: string, notes: string = ''): Observable<any> {
    return this.http.post(
      this.endpoints.breakStart,
      { break_type: breakType, notes },
      { headers: this.getAuthHeaders() }
    );
  }

  endBreak(notes: string = ''): Observable<any> {
    return this.http.post(
      this.endpoints.breakEnd,
      { notes },
      { headers: this.getAuthHeaders() }
    );
  }

  getTodayBreaks(targetDate?: string): Observable<BreakSummaryResponse> {
    let params = new HttpParams();
    if (targetDate) {
      params = params.set('date', targetDate);
    }
    return this.http.get<BreakSummaryResponse>(this.endpoints.breakToday, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  getAdminBreakMonitoring(filters: {
    date?: string;
    department_id?: string;
    search?: string;
    status_filter?: string;
  } = {}): Observable<any> {
    let params = new HttpParams();
    if (filters.date) params = params.set('date', filters.date);
    if (filters.department_id) params = params.set('department_id', filters.department_id);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.status_filter) params = params.set('status_filter', filters.status_filter);

    return this.http.get(this.endpoints.adminBreakMonitoring, {
      headers: this.getAuthHeaders(),
      params,
    });
  }
}
