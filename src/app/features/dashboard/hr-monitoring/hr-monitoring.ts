import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { HrAdminService } from '../../../services/admin.service';
import { EndPoints } from '../../../Http/endpoints';

@Component({
  selector: 'app-hr-monitoring',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hr-monitoring.html',
  styleUrls: ['./hr-monitoring.scss'],
})
export class HrMonitoringComponent implements OnInit {
  loading = true;
  exporting = false;
  errorMsg = '';

  selectedDate = '';
  loginStatus: '' | 'logged_in' | 'not_logged_in' = '';
  locationMatch: '' | 'true' | 'false' = '';

  monitoringData: any = null;
  employeesList: any[] = [];

  constructor(
    private adminService: HrAdminService,
    private http: HttpClient,
    private endpoints: EndPoints,
    private cdr: ChangeDetectorRef
  ) {
    const now = new Date();
    this.selectedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')}`;
  }

  ngOnInit(): void {
    this.loadMonitoring();
  }

  loadMonitoring(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.markForCheck();

    const params: any = { date: this.selectedDate };
    if (this.loginStatus) params.login_status = this.loginStatus;
    if (this.locationMatch !== '') params.location_match = this.locationMatch === 'true';

    this.adminService.getHRDailyMonitoring(params).subscribe({
      next: (res) => {
        this.monitoringData = res;
        this.employeesList = res?.data || [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load daily monitoring data.';
        this.cdr.markForCheck();
      },
    });
  }

  exportCsv(): void {
    this.exporting = true;
    this.errorMsg = '';
    this.cdr.markForCheck();

    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({ Authorization: `Token ${token}` });

    let httpParams = new HttpParams()
      .set('date', this.selectedDate)
      .set('csv', 'true');
    if (this.loginStatus) httpParams = httpParams.set('login_status', this.loginStatus);
    if (this.locationMatch !== '') {
      httpParams = httpParams.set('location_match', this.locationMatch);
    }

    this.http
      .get(this.endpoints.hrMonitoring, {
        headers,
        params: httpParams,
        responseType: 'blob',
      })
      .subscribe({
        next: (blob) => {
          this.exporting = false;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `hr_daily_monitor_${this.selectedDate}.csv`;
          a.click();
          URL.revokeObjectURL(url);
          this.cdr.markForCheck();
        },
        error: () => {
          this.exporting = false;
          this.errorMsg = 'Failed to export observation log.';
          this.cdr.markForCheck();
        },
      });
  }

  get presentCount(): number {
    return this.employeesList.filter(
      (e) =>
        String(e.attendance_status || '').toLowerCase() === 'present' ||
        String(e.attendance_status || '').toLowerCase() === 'p'
    ).length;
  }

  getInitial(name: string): string {
    return (name || 'E').trim().charAt(0).toUpperCase();
  }

  getCardAccentClass(status: string): string {
    const s = String(status || '').toLowerCase();
    if (s === 'present' || s === 'p' || s === 'wfh') return 'card-accent-green';
    if (s === 'absent' || s === 'a') return 'card-accent-red';
    return 'card-accent-amber';
  }

  getStatusPillClass(status: string): string {
    const s = String(status || '').toLowerCase();
    if (s === 'present' || s === 'p') return 'pill-present';
    if (s === 'wfh') return 'pill-wfh';
    if (s === 'absent' || s === 'a') return 'pill-absent';
    return 'pill-neutral';
  }
}
