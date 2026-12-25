import { ChangeDetectorRef, Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { HrDashboardService } from '../../../services/dashboard.service';
import { HrAttendanceService } from '../../../services/attendance.service';
import { HrBreakService, BreakSummaryResponse } from '../../../services/break.service';
import { PoliciesService } from '../../../services/policies.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { AnnouncementsWidgetComponent } from '../hr-announcements/announcements-widget/announcements-widget';
import { ManagementDashboardComponent } from './management-dashboard/management-dashboard';

@Component({
  selector: 'app-hr-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    AnnouncementsWidgetComponent,
    ManagementDashboardComponent,
  ],
  templateUrl: './hr-dashboard.html',
  styleUrls: ['./hr-dashboard.scss'],
})
export class HrDashboardComponent implements OnInit, OnDestroy {
  loading = true;
  refreshing = false;
  attendanceLoading = false;
  breakLoading = false;

  // Strictly Management-role-only executive dashboard flag
  isManagementView = false;
  mgmtDashboard: any = null;
  mgmtLoading = false;
  mgmtError = '';

  errorMsg = '';
  successMsg = '';
  warningMsg = '';

  // Early / Force Exit modal state
  showEarlyExitModal = false;
  earlyExitReason = '';
  earlyExitDetail = '';
  private pendingExitCoords: { latitude: number; longitude: number } | null = null;

  dashboard: any = null;
  breakSummary: BreakSummaryResponse | null = null;
  pendingPoliciesCount = 0;
  overduePoliciesCount = 0;
  avatarBroken = false;

  private refreshTimer: any = null;

  constructor(
    private dashboardService: HrDashboardService,
    private attendanceService: HrAttendanceService,
    private breakService: HrBreakService,
    private policiesService: PoliciesService,
    private authService: AuthService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.isManagementView = this.authService.isManagementOnly();
    this.loadAll();
    // Refresh live metrics every 60 seconds
    this.refreshTimer = setInterval(() => this.loadAll(true), 60000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
    }
  }

  loadAll(silent = false): void {
    if (!silent) {
      this.loading = !this.dashboard;
      this.refreshing = !!this.dashboard;
    }
    this.errorMsg = '';
    if (this.isManagementView) {
      this.mgmtLoading = true;
      this.mgmtError = '';
    }

    forkJoin({
      dashboard: this.dashboardService.refreshDashboard(),
      breaks: this.breakService.getTodayBreaks(),
      policySummary: this.policiesService
        .getPendingSummary()
        .pipe(catchError(() => of({ total_applicable: 0, pending_count: 0, overdue_count: 0 }))),
      mgmt: this.isManagementView
        ? this.dashboardService.getManagementDashboard().pipe(
            catchError((err) => {
              this.mgmtError =
                err?.error?.detail || 'Unable to load organization monitoring telemetry.';
              return of(null);
            })
          )
        : of(null),
    }).subscribe({
      next: ({ dashboard, breaks, policySummary, mgmt }) => {
        this.dashboard = dashboard;
        this.breakSummary = breaks;
        this.pendingPoliciesCount = policySummary?.pending_count || 0;
        this.overduePoliciesCount = policySummary?.overdue_count || 0;
        if (this.isManagementView && mgmt) {
          this.mgmtDashboard = mgmt;
        }
        this.mgmtLoading = false;
        this.avatarBroken = false;
        if (dashboard && 'profile_picture_url' in dashboard) {
          this.authService.setProfilePictureUrl(dashboard.profile_picture_url || null);
        }
        this.loading = false;
        this.refreshing = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.refreshing = false;
        this.mgmtLoading = false;
        this.errorMsg =
          err?.error?.detail || 'Failed to load dashboard data. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  private getDeviceId(): string {
    let deviceId = localStorage.getItem('ph_device_id');
    if (!deviceId) {
      deviceId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : 'dev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('ph_device_id', deviceId);
    }
    return deviceId;
  }

  // ── Attendance Actions ──────────────────────────────────────────────
  async onMarkArrival(): Promise<void> {
    this.attendanceLoading = true;
    this.clearMessages();
    this.cdr.detectChanges();
    try {
      const coords = await this.attendanceService.getCurrentLocation();
      const payload = { ...coords, device_id: this.getDeviceId() };
      this.attendanceService.markAttendance(payload).subscribe({
        next: (res) => {
          this.attendanceLoading = false;
          this.successMsg = res?.detail || 'Arrival registered successfully!';
          this.cdr.detectChanges();
          this.loadAll(true);
        },
        error: (err) => {
          this.attendanceLoading = false;
          this.errorMsg = err?.error?.detail || 'Failed to register arrival.';
          this.cdr.detectChanges();
        },
      });
    } catch (err: any) {
      this.attendanceLoading = false;
      this.errorMsg = err?.message || 'Unable to access your location.';
      this.cdr.detectChanges();
    }
  }

  async onMarkExit(): Promise<void> {
    this.attendanceLoading = true;
    this.clearMessages();
    this.cdr.detectChanges();
    try {
      const coords = await this.attendanceService.getCurrentLocation();
      this.pendingExitCoords = coords;
      const payload = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        device_id: this.getDeviceId(),
      };
      this.attendanceService.markExit(payload).subscribe({
        next: (res) => {
          this.attendanceLoading = false;
          this.pendingExitCoords = null;
          this.successMsg = res?.detail || 'Exit marked successfully!';
          if (res?.task_warning) {
            this.warningMsg = res.task_warning;
            this.toast.error(res.task_warning, 6000);
          }
          this.cdr.detectChanges();
          this.loadAll(true);
        },
        error: (err) => {
          this.attendanceLoading = false;
          if (err?.error?.error === 'INCOMPLETE_WORKDAY' && err?.error?.can_force_exit) {
            this.earlyExitDetail = err.error.detail;
            this.earlyExitReason = '';
            this.showEarlyExitModal = true;
          } else {
            this.errorMsg = err?.error?.detail || 'Failed to mark exit.';
          }
          this.cdr.detectChanges();
        },
      });
    } catch (err: any) {
      this.attendanceLoading = false;
      this.errorMsg = err?.message || 'Unable to access your location.';
      this.cdr.detectChanges();
    }
  }

  openEarlyExitPrompt(): void {
    this.earlyExitDetail = `You still have ${this.remainingTimeText}. Provide a reason if you need to mark an early exit.`;
    this.earlyExitReason = '';
    this.showEarlyExitModal = true;
    this.cdr.detectChanges();
  }

  closeEarlyExitModal(): void {
    this.showEarlyExitModal = false;
    this.earlyExitReason = '';
    this.cdr.detectChanges();
  }

  async submitForceExit(): Promise<void> {
    if (!this.earlyExitReason.trim()) {
      this.errorMsg = 'Please enter a reason for early exit.';
      this.cdr.detectChanges();
      return;
    }

    this.attendanceLoading = true;
    this.clearMessages();
    this.cdr.detectChanges();

    try {
      const coords =
        this.pendingExitCoords || (await this.attendanceService.getCurrentLocation());
      const payload = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        device_id: this.getDeviceId(),
        force_exit: true,
        early_exit_reason: this.earlyExitReason.trim(),
      };

      this.attendanceService.markExit(payload).subscribe({
        next: (res) => {
          this.attendanceLoading = false;
          this.showEarlyExitModal = false;
          this.pendingExitCoords = null;
          this.successMsg = res?.detail || 'Early exit marked successfully!';
          if (res?.task_warning) {
            this.warningMsg = res.task_warning;
            this.toast.error(res.task_warning, 6000);
          }
          this.cdr.detectChanges();
          this.loadAll(true);
        },
        error: (err) => {
          this.attendanceLoading = false;
          this.showEarlyExitModal = false;
          this.errorMsg = err?.error?.detail || 'Failed to mark early exit.';
          this.cdr.detectChanges();
        },
      });
    } catch (err: any) {
      this.attendanceLoading = false;
      this.showEarlyExitModal = false;
      this.errorMsg = err?.message || 'Unable to access your location.';
      this.cdr.detectChanges();
    }
  }

  // ── Break Actions ───────────────────────────────────────────────────
  onStartBreak(type: 'mrg_tea' | 'lunch' | 'eve_tea'): void {
    this.breakLoading = true;
    this.clearMessages();
    this.cdr.detectChanges();
    this.breakService.startBreak(type).subscribe({
      next: (res) => {
        this.breakLoading = false;
        this.successMsg = res?.detail || 'Break started.';
        this.cdr.detectChanges();
        this.loadAll(true);
      },
      error: (err) => {
        this.breakLoading = false;
        this.errorMsg = err?.error?.detail || 'Unable to start break.';
        this.cdr.detectChanges();
      },
    });
  }

  onEndBreak(): void {
    this.breakLoading = true;
    this.clearMessages();
    this.cdr.detectChanges();
    this.breakService.endBreak().subscribe({
      next: (res) => {
        this.breakLoading = false;
        this.successMsg = res?.detail || 'Break ended.';
        this.cdr.detectChanges();
        this.loadAll(true);
      },
      error: (err) => {
        this.breakLoading = false;
        this.errorMsg = err?.error?.detail || 'Unable to end break.';
        this.cdr.detectChanges();
      },
    });
  }

  navigateTo(path: string): void {
    this.router.navigateByUrl(path);
  }

  private clearMessages(): void {
    this.errorMsg = '';
    this.successMsg = '';
  }

  // ── Computed Getters ────────────────────────────────────────────────
  get hasCheckedIn(): boolean {
    return !!this.dashboard?.today_status?.in_time || !!this.breakSummary?.has_checked_in;
  }

  get hasCheckedOut(): boolean {
    return !!this.dashboard?.today_status?.out_time || !!this.breakSummary?.has_checked_out;
  }

  get incompleteTasksCount(): number {
    return this.dashboard?.today_status?.incomplete_tasks_count ?? 0;
  }

  get todayStatusCode(): string {
    return this.dashboard?.today_status?.status || '—';
  }

  get hasWfhRequestToday(): boolean {
    return !!this.dashboard?.today_status?.has_wfh_request || this.todayStatusCode === 'WFH';
  }

  get wfhRequestLabel(): string {
    const st = this.dashboard?.today_status?.wfh_request_status;
    if (st === 'approved' || this.todayStatusCode === 'WFH') {
      return 'WFH Approved (Check-In Disabled)';
    }
    return 'WFH Requested (Check-In Disabled)';
  }

  get formattedInTime(): string {
    if (this.breakSummary?.in_time) return this.breakSummary.in_time;
    return this.formatTimeString(this.dashboard?.today_status?.in_time);
  }

  get workingMinutesToday(): number {
    if (this.breakSummary?.gross_working_minutes !== undefined && this.hasCheckedIn) {
      const extraBreak = this.breakSummary.total_extra_break_minutes ?? 0;
      return Math.max(0, this.breakSummary.gross_working_minutes - extraBreak);
    }
    if (this.breakSummary?.net_working_minutes !== undefined && this.hasCheckedIn) {
      return this.breakSummary.net_working_minutes;
    }
    return this.dashboard?.today_status?.working_minutes ?? 0;
  }

  get shiftCompletionPercent(): number {
    const pct = Math.round((this.workingMinutesToday / 540) * 100);
    return Math.min(100, Math.max(0, pct));
  }

  get remainingMinutes(): number {
    if (!this.hasCheckedIn || this.hasCheckedOut) return 0;
    return Math.max(0, 540 - this.workingMinutesToday);
  }

  get remainingTimeBadge(): string {
    const rem = this.remainingMinutes;
    if (rem >= 60) {
      return `${Math.floor(rem / 60)}h`;
    }
    return `${rem}m`;
  }

  get remainingTimeText(): string {
    if (!this.hasCheckedIn) return 'Not checked in yet';
    if (this.hasCheckedOut) return 'Shift completed';
    const rem = this.remainingMinutes;
    if (rem === 0) return '9h quota completed';
    const h = Math.floor(rem / 60);
    const m = rem % 60;
    return `${h}h ${m}m until completion`;
  }

  get dailyOutputFormatted(): string {
    const mins = this.workingMinutesToday;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  }

  get dailyHoursDecimal(): string {
    return (this.workingMinutesToday / 60).toFixed(1);
  }

  get attendanceRate(): number {
    const m = this.dashboard?.current_month;
    if (!m) return 100;
    const active = (m.present || 0) + (m.wfh || 0) + (m.late_days || 0);
    const total = active + (m.absent || 0);
    if (total === 0) return 100;
    return Math.round((active / total) * 100);
  }

  get clRemaining(): number {
    const info = this.dashboard?.leave_info;
    return info?.casual_leave?.available ?? info?.cl_remaining ?? 0;
  }

  get clUsed(): number {
    const info = this.dashboard?.leave_info;
    return info?.casual_leave?.used ?? info?.cl_used ?? 0;
  }

  get clTotal(): number {
    const info = this.dashboard?.leave_info;
    if (info?.casual_leave) {
      return (info.casual_leave.earned ?? 6) + (info.casual_leave.carry_forward ?? 0);
    }
    return this.clRemaining + this.clUsed;
  }

  get slRemaining(): number {
    const info = this.dashboard?.leave_info;
    return info?.sick_leave?.available ?? info?.sl_remaining ?? 0;
  }

  get slUsed(): number {
    const info = this.dashboard?.leave_info;
    return info?.sick_leave?.used ?? info?.sl_used ?? 0;
  }

  get slTotal(): number {
    const info = this.dashboard?.leave_info;
    if (info?.sick_leave) {
      return (info.sick_leave.earned ?? 6) + (info.sick_leave.carry_forward ?? 0);
    }
    return this.slRemaining + this.slUsed;
  }

  get totalLeaveAvailable(): number {
    const info = this.dashboard?.leave_info;
    return info?.total?.available ?? info?.total_available ?? this.clRemaining + this.slRemaining;
  }

  get totalLeaveUsed(): number {
    const info = this.dashboard?.leave_info;
    return info?.total?.used ?? this.clUsed + this.slUsed;
  }

  get totalLeaveCap(): number {
    const info = this.dashboard?.leave_info;
    return info?.total?.earned ?? this.totalLeaveAvailable + this.totalLeaveUsed;
  }

  get monthCumulativeHours(): string {
    const mins = this.dashboard?.current_month?.total_working_minutes ?? 0;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  }

  get ytdComplianceRate(): number {
    const ytd = this.dashboard?.year_to_date;
    if (!ytd) return 100;
    const active = (ytd.present || 0) + (ytd.wfh || 0) + (ytd.late_days || 0);
    const total = active + (ytd.absent || 0);
    if (total === 0) return 100;
    return Math.round((active / total) * 100);
  }

  get canManageAnnouncements(): boolean {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user?.is_superuser || user?.is_staff) return true;
      const tokens: string[] = [];
      for (const r of user?.roles || []) {
        if (typeof r === 'string') tokens.push(r);
        else if (r) {
          if (r.name) tokens.push(String(r.name));
          if (r.code) tokens.push(String(r.code));
        }
      }
      const norm = tokens.map((t) => t.trim().toLowerCase().replace(/_/g, ' '));
      return norm.includes('admin') || norm.includes('management');
    } catch {
      return false;
    }
  }

  private formatTimeString(timeStr: string | null | undefined): string {
    if (!timeStr) return '--:--';
    const parts = timeStr.split(':');
    if (parts.length < 2) return timeStr;
    let h = parseInt(parts[0], 10);
    const m = parts[1];
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h.toString().padStart(2, '0')}:${m} ${ampm}`;
  }
}
