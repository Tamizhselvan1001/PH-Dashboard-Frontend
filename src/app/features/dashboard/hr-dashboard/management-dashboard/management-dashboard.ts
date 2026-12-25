import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BreakSummaryResponse } from '../../../../services/break.service';
import { AnnouncementsWidgetComponent } from '../../hr-announcements/announcements-widget/announcements-widget';

export type MgmtTab = 'overview' | 'workforce' | 'operations' | 'personal';
export type RosterFilter =
  | 'all'
  | 'on_break'
  | 'late'
  | 'not_checked_in'
  | 'wfh'
  | 'on_leave'
  | 'early_exit'
  | 'present';

@Component({
  selector: 'app-management-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, AnnouncementsWidgetComponent],
  templateUrl: './management-dashboard.html',
  styleUrls: ['./management-dashboard.scss'],
})
export class ManagementDashboardComponent {
  @Input() dashboard: any = null;
  @Input() mgmt: any = null;
  @Input() mgmtLoading = false;
  @Input() mgmtError = '';
  @Input() breakSummary: BreakSummaryResponse | null = null;
  @Input() pendingPoliciesCount = 0;
  @Input() overduePoliciesCount = 0;
  @Input() refreshing = false;
  @Input() attendanceLoading = false;
  @Input() breakLoading = false;
  @Input() canManageAnnouncements = false;

  // Derived personal props passed cleanly from parent so existing logic stays single-sourced
  @Input() hasCheckedIn = false;
  @Input() hasCheckedOut = false;
  @Input() hasWfhRequestToday = false;
  @Input() wfhRequestLabel = '';
  @Input() formattedInTime = '--:--';
  @Input() dailyOutputFormatted = '0h 0m';
  @Input() remainingMinutes = 0;
  @Input() remainingTimeBadge = '0m';
  @Input() remainingTimeText = '';
  @Input() shiftCompletionPercent = 0;
  @Input() attendanceRate = 100;
  @Input() monthCumulativeHours = '0h 0m';
  @Input() ytdComplianceRate = 100;
  @Input() clRemaining = 0;
  @Input() clUsed = 0;
  @Input() clTotal = 0;
  @Input() slRemaining = 0;
  @Input() slUsed = 0;
  @Input() slTotal = 0;
  @Input() totalLeaveAvailable = 0;
  @Input() totalLeaveUsed = 0;
  @Input() totalLeaveCap = 0;

  @Output() refresh = new EventEmitter<void>();
  @Output() markArrival = new EventEmitter<void>();
  @Output() markExit = new EventEmitter<void>();
  @Output() openEarlyExit = new EventEmitter<void>();
  @Output() startBreak = new EventEmitter<'mrg_tea' | 'lunch' | 'eve_tea'>();
  @Output() endBreak = new EventEmitter<void>();
  @Output() navigate = new EventEmitter<string>();
  @Output() announcementsChanged = new EventEmitter<void>();

  activeTab: MgmtTab = 'overview';
  rosterSearch = '';
  rosterFilter: RosterFilter = 'all';
  selectedDept = 'ALL';
  avatarBroken = false;
  brokenRosterAvatars = new Set<string>();

  setTab(tab: MgmtTab): void {
    this.activeTab = tab;
  }

  setRosterFilter(filter: RosterFilter): void {
    this.rosterFilter = filter;
  }

  onRosterAvatarError(empId: string): void {
    this.brokenRosterAvatars.add(empId);
  }

  get wf(): any {
    return this.mgmt?.workforce_today || {};
  }

  get approvals(): any {
    return this.mgmt?.approvals_inbox || {};
  }

  get payroll(): any {
    return this.mgmt?.payroll_snapshot || {};
  }

  get ops(): any {
    return this.mgmt?.operations_health || {};
  }

  get crm(): any {
    return this.mgmt?.tele_crm_today || {};
  }

  get alerts(): any[] {
    return this.mgmt?.compliance_alerts || [];
  }

  get departments(): any[] {
    return this.mgmt?.department_breakdown || [];
  }

  get departmentNames(): string[] {
    return this.departments.map((d: any) => d.department);
  }

  get trend7d(): any[] {
    return this.mgmt?.attendance_trend_7d || [];
  }

  get breakAlerts(): any[] {
    return this.mgmt?.break_alerts || [];
  }

  get earlyExitRoster(): any[] {
    return (this.mgmt?.live_roster || []).filter((r: any) => r.is_early_exit);
  }

  get filteredRoster(): any[] {
    const all: any[] = this.mgmt?.live_roster || [];
    const q = this.rosterSearch.trim().toLowerCase();
    return all.filter((r) => {
      if (this.selectedDept !== 'ALL' && r.department !== this.selectedDept) {
        return false;
      }
      if (q) {
        const hay = `${r.name} ${r.emp_id} ${r.department} ${r.designation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      switch (this.rosterFilter) {
        case 'on_break':
          return !!r.is_on_break;
        case 'late':
          return r.status_key === 'late';
        case 'not_checked_in':
          return r.status_key === 'not_checked_in';
        case 'wfh':
          return r.status_key === 'wfh';
        case 'on_leave':
          return r.status_key === 'on_leave';
        case 'early_exit':
          return !!r.is_early_exit;
        case 'present':
          return r.status_key === 'present' || r.status_key === 'late' || r.status_key === 'half_day';
        default:
          return true;
      }
    });
  }

  get approvalQueueItems(): Array<{
    label: string;
    count: number;
    icon: string;
    tone: string;
    route: string;
  }> {
    const a = this.approvals;
    return [
      { label: 'Leave Requests', count: a.pending_leaves || 0, icon: 'bi-calendar2-minus', tone: 'amber', route: '/dashboard/approvals' },
      { label: 'WFH Requests', count: a.pending_wfh || 0, icon: 'bi-house-heart', tone: 'indigo', route: '/dashboard/approvals' },
      { label: 'Paid Pledges to Verify', count: a.reported_paid_pledges || 0, icon: 'bi-cash-coin', tone: 'rose', route: '/dashboard/tele-crm/pledges?tab=reported_paid' },
      { label: 'LOP Reviews', count: a.pending_lop_reviews || 0, icon: 'bi-sliders2', tone: 'violet', route: '/dashboard/payroll/lop-approvals' },
      { label: 'Exit Final Calls', count: a.pending_exits_am || 0, icon: 'bi-door-open', tone: 'rose', route: '/dashboard/exit/approvals' },
      { label: 'Exit RM Reviews', count: a.pending_exits_rm || 0, icon: 'bi-person-dash', tone: 'amber', route: '/dashboard/exit/approvals' },
      { label: 'Asset Requests', count: a.pending_asset_requests || 0, icon: 'bi-laptop', tone: 'cyan', route: '/dashboard/assets/allocations?tab=requests' },
      { label: 'Asset Procurements', count: a.pending_asset_procurements || 0, icon: 'bi-cart-check', tone: 'indigo', route: '/dashboard/assets/inventory' },
      { label: 'Asset Disposals', count: a.pending_asset_disposals || 0, icon: 'bi-trash3', tone: 'rose', route: '/dashboard/assets/returns' },
      { label: 'Task Approvals', count: a.pending_task_approvals || 0, icon: 'bi-check2-square', tone: 'emerald', route: '/dashboard/tasks?tab=all&status=SUBMITTED_FOR_REVIEW' },
      { label: 'Task Requests', count: a.pending_task_requests || 0, icon: 'bi-inboxes', tone: 'cyan', route: '/dashboard/tasks?tab=requests' },
      { label: 'Letter Acks Pending', count: a.pending_letter_acks || 0, icon: 'bi-envelope-paper', tone: 'slate', route: '/dashboard/letters/manage' },
    ];
  }

  get activeApprovalQueue(): Array<{
    label: string;
    count: number;
    icon: string;
    tone: string;
    route: string;
  }> {
    return this.approvalQueueItems.filter((item) => item.count > 0);
  }

  get asOfTime(): string {
    if (!this.mgmt?.as_of) return 'Syncing...';
    const d = new Date(this.mgmt.as_of);
    if (Number.isNaN(d.getTime())) return 'Live';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  get maxTrendTotal(): number {
    const total = this.wf.total_active || 1;
    return Math.max(1, total);
  }

  trendPct(value: number): number {
    return Math.min(100, Math.round(((value || 0) / this.maxTrendTotal) * 100));
  }

  formatInr(value: number | null | undefined): string {
    const num = Number(value || 0);
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  }

  formatShortInr(value: number | null | undefined): string {
    const num = Number(value || 0);
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
    if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
    return `₹${Math.round(num)}`;
  }

  statusPillClass(key: string): string {
    switch (key) {
      case 'present':
        return 'st-present';
      case 'late':
        return 'st-late';
      case 'wfh':
        return 'st-wfh';
      case 'on_leave':
        return 'st-leave';
      case 'half_day':
        return 'st-half';
      default:
        return 'st-absent';
    }
  }
}
