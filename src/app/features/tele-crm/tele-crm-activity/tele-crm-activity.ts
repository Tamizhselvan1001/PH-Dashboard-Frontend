import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-tele-crm-activity',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-activity.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmActivityComponent implements OnInit, OnDestroy {
  activeTab: 'history' | 'telemetry' | 'integrity' = 'history';

  // Tab 1: Global Call History
  searchQuery = '';
  callerId = '';
  disposition = '';
  dateFrom = '';
  dateTo = '';
  quickSaveOnly = false;
  historyPage = 1;
  historyTotal = 0;
  historyTotalPages = 1;
  downloadingFormat: 'csv' | 'xlsx' | null = null;
  historyRecords: any[] = [];
  selectedTaskDetail: any = null;
  detailLoading = false;

  // Tab 2: Telecaller Live Activity & Idle Time
  autoRefresh = true;
  loading = false;
  summary: any = {};
  callers: any[] = [];
  selectedTimeline: any = null;
  timelineLoading = false;
  private refreshTimer: any = null;

  // Tab 3: Quality & Spot Checks
  integrityReport: any = null;
  spotNotes: Record<number, string> = {};

  readonly dispositionOptions = [
    { code: 'connected_callback', label: 'Interested - Call Back Soon' },
    { code: 'connected_interested_later', label: 'Interested Later (1-2 Weeks)' },
    { code: 'other_language', label: 'Other Language' },
    { code: 'connected_pledged', label: 'Committed / Pledged' },
    { code: 'connected_paid', label: 'Paid / Converted' },
    { code: 'connected_already_contributed', label: 'Already Contributed' },
    { code: 'connected_not_interested', label: 'Not Interested' },
    { code: 'no_answer', label: 'No Answer' },
    { code: 'busy', label: 'Busy' },
    { code: 'switched_off', label: 'Switched Off / Not Reachable' },
    { code: 'wrong_number', label: 'Wrong Number' },
    { code: 'dnc_requested', label: 'Do Not Contact (DNC)' },
  ];

  constructor(
    private crm: TeleCrmService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {
    const today = new Date().toISOString().slice(0, 10);
    this.dateFrom = today;
    this.dateTo = today;
  }

  ngOnInit(): void {
    this.loadHistory(true);
    this.loadOverview();
    this.loadIntegrity();
    this.refreshTimer = setInterval(() => {
      if (this.autoRefresh && this.activeTab === 'telemetry') {
        this.loadOverview(true);
      }
    }, 30000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  loadHistory(resetPage = false): void {
    if (resetPage) this.historyPage = 1;
    this.crm
      .getCallHistory({
        q: this.searchQuery,
        caller_id: this.callerId,
        disposition: this.disposition,
        date_from: this.dateFrom,
        date_to: this.dateTo,
        quick_save_only: this.quickSaveOnly,
        page: this.historyPage,
      })
      .subscribe({
        next: (res) => {
          this.historyRecords = res?.results || [];
          this.historyTotal = res?.count || 0;
          this.historyTotalPages = res?.total_pages || Math.max(1, Math.ceil(this.historyTotal / 50));
          this.cdr.detectChanges();
        },
      });
  }

  clearDates(): void {
    this.dateFrom = '';
    this.dateTo = '';
    this.loadHistory(true);
    this.loadOverview();
    this.loadIntegrity();
  }

  prevHistoryPage(): void {
    if (this.historyPage > 1) {
      this.historyPage--;
      this.loadHistory();
    }
  }

  nextHistoryPage(): void {
    if (this.historyPage < this.historyTotalPages) {
      this.historyPage++;
      this.loadHistory();
    }
  }

  downloadReport(fileFormat: 'csv' | 'xlsx'): void {
    if (this.downloadingFormat) return;
    this.downloadingFormat = fileFormat;
    this.crm
      .exportCallHistory(
        {
          q: this.searchQuery,
          caller_id: this.callerId,
          disposition: this.disposition,
          date_from: this.dateFrom,
          date_to: this.dateTo,
          quick_save_only: this.quickSaveOnly,
        },
        fileFormat
      )
      .subscribe({
        next: (blob) => {
          this.downloadingFormat = null;
          const suffix =
            this.dateFrom && this.dateTo
              ? `${this.dateFrom}_to_${this.dateTo}`
              : this.dateFrom
                ? `from_${this.dateFrom}`
                : this.dateTo
                  ? `until_${this.dateTo}`
                  : `all_${new Date().toISOString().slice(0, 10)}`;
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `call_history_${suffix}.${fileFormat}`;
          link.click();
          URL.revokeObjectURL(url);
          this.toast.success(`Call report exported as ${fileFormat.toUpperCase()}.`);
          this.cdr.detectChanges();
        },
        error: () => {
          this.downloadingFormat = null;
          this.toast.error('Failed to export call report.');
          this.cdr.detectChanges();
        },
      });
  }

  openLeadTrail(rec: any): void {
    this.detailLoading = true;
    this.selectedTaskDetail = { lead_code: rec.lead_code, contact_name: rec.contact_name, phone: rec.phone };
    this.crm.getTaskDetail(rec.task).subscribe({
      next: (res) => {
        this.detailLoading = false;
        this.selectedTaskDetail = res?.task || null;
        this.cdr.detectChanges();
      },
      error: () => {
        this.detailLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadOverview(silent = false): void {
    if (!silent) this.loading = true;
    this.crm.getTelecallerActivityOverview(this.dateFrom, this.dateTo).subscribe({
      next: (res) => {
        this.loading = false;
        this.summary = res?.summary || {};
        this.callers = res?.callers || [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  openTimeline(caller: any): void {
    this.timelineLoading = true;
    this.selectedTimeline = { caller: { full_name: caller.full_name }, timeline: [], hourly_breakdown: [] };
    this.crm.getTelecallerMovementTimeline(caller.caller_id, this.dateTo).subscribe({
      next: (res) => {
        this.timelineLoading = false;
        this.selectedTimeline = res;
        this.cdr.detectChanges();
      },
      error: () => {
        this.timelineLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadIntegrity(): void {
    this.crm.getIntegrityReport(this.dateFrom, this.dateTo).subscribe({
      next: (res) => {
        this.integrityReport = res;
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  markSpotCheck(item: any, status: 'verified_accurate' | 'flagged_mismatch'): void {
    this.crm.submitSpotCheck(item.attempt_id, status, this.spotNotes[item.attempt_id] || '').subscribe({
      next: () => this.loadIntegrity(),
    });
  }

  formatDuration(secs: number | null | undefined): string {
    if (secs === null || secs === undefined) return '--';
    const s = Math.max(0, Math.round(secs));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${rem}s`;
    return `${rem}s`;
  }

  statusBadgeClass(status: string): string {
    switch (status) {
      case 'ON_CALL': return 'status-on-call';
      case 'ACTIVE_BETWEEN_CALLS': return 'status-active-between';
      case 'IDLE': return 'status-idle';
      case 'TAB_HIDDEN': return 'status-hidden';
      default: return 'status-offline';
    }
  }
}
