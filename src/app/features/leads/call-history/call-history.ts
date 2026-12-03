import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { LeadsService } from '../../../services/leads.service';
import { HrAdminService } from '../../../services/admin.service';

@Component({
  selector: 'app-call-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './call-history.html',
  styleUrls: ['./call-history.scss'],
})
export class CallHistoryComponent implements OnInit {
  loading = true;
  saving = false;
  errorMsg = '';
  successMsg = '';

  // Filters
  search = '';
  selectedCallStatus = '';
  selectedEmployee = '';
  callDate = '';
  followUpDate = '';
  leadFilter = '';

  page = 1;
  pageSize = 20;
  totalCount = 0;
  totalPages = 1;

  calls: any[] = [];
  availableLeads: any[] = [];
  employees: any[] = [];

  callStatusOptions = [
    'Connected',
    'Busy',
    'Disconnected',
    'Call Back',
    'RNR',
    'Call Return',
    'Switched Off',
    'Other Language',
    'Pending',
    'No Response',
  ];

  // Add Call Modal
  showAddModal = false;
  newCallLeadId: number | null = null;
  newCallStatus = 'Connected';
  newFollowUpDate = '';
  newCallComments = '';

  // Individual Lead Call Timeline Modal
  showTimelineModal = false;
  timelineLeadLabel = '';
  timelineCalls: any[] = [];
  loadingTimeline = false;

  constructor(
    private leadsService: LeadsService,
    private adminService: HrAdminService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const qLead = this.route.snapshot.queryParamMap.get('lead');
    if (qLead) {
      this.leadFilter = qLead;
    }
    this.loadInitial();
  }

  private buildParams(): any {
    const p: any = { page: this.page, page_size: this.pageSize };
    if (this.search.trim()) p.search = this.search.trim();
    if (this.selectedCallStatus) p.call_status = this.selectedCallStatus;
    if (this.selectedEmployee) p.employee = this.selectedEmployee;
    if (this.callDate) p.call_date = this.callDate;
    if (this.followUpDate) p.follow_up_date = this.followUpDate;
    if (this.leadFilter) p.lead = this.leadFilter;
    return p;
  }

  loadInitial(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    forkJoin({
      calls: this.leadsService.getCallHistory(this.buildParams()),
      leads: this.leadsService.getLeads({ page_size: 100 }).pipe(catchError(() => of({ results: [] }))),
      employees: this.adminService.getEmployees().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ calls, leads, employees }) => {
        this.applyCallsRes(calls);
        this.availableLeads = leads?.results || [];
        this.employees = Array.isArray(employees)
          ? employees
          : employees?.results || employees?.data || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load call history.';
        this.cdr.detectChanges();
      },
    });
  }

  loadCalls(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    this.leadsService.getCallHistory(this.buildParams()).subscribe({
      next: (res) => {
        this.applyCallsRes(res);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load call history.';
        this.cdr.detectChanges();
      },
    });
  }

  private applyCallsRes(res: any): void {
    this.calls = res?.results || [];
    this.totalCount = res?.count ?? this.calls.length;
    this.page = res?.page ?? 1;
    this.totalPages = res?.total_pages ?? 1;
  }

  applyFilters(): void {
    this.page = 1;
    this.loadCalls();
  }

  resetFilters(): void {
    this.search = '';
    this.selectedCallStatus = '';
    this.selectedEmployee = '';
    this.callDate = '';
    this.followUpDate = '';
    this.leadFilter = '';
    this.page = 1;
    this.loadCalls();
  }

  changePage(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages) return;
    this.page = newPage;
    this.loadCalls();
  }

  openAddModal(): void {
    this.newCallLeadId = this.leadFilter && !isNaN(Number(this.leadFilter))
      ? Number(this.leadFilter)
      : this.availableLeads[0]?.id || null;
    this.newCallStatus = 'Connected';
    this.newFollowUpDate = '';
    this.newCallComments = '';
    this.showAddModal = true;
    this.cdr.detectChanges();
  }

  submitCall(): void {
    if (!this.newCallLeadId || !this.newCallStatus) {
      this.errorMsg = 'Please select a Lead and Call Status.';
      this.cdr.detectChanges();
      return;
    }

    const payload: any = {
      lead: this.newCallLeadId,
      call_status: this.newCallStatus,
      follow_up_date: this.newFollowUpDate || null,
      call_comments: this.newCallComments.trim(),
    };

    this.saving = true;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.detectChanges();

    this.leadsService.addCallRecord(payload).subscribe({
      next: (res) => {
        this.saving = false;
        this.showAddModal = false;
        this.successMsg = res?.detail || 'Call recorded successfully!';
        this.cdr.detectChanges();
        this.loadCalls();
      },
      error: (err) => {
        this.saving = false;
        this.showAddModal = false;
        this.errorMsg = err?.error?.detail || 'Failed to save call record.';
        this.cdr.detectChanges();
      },
    });
  }

  openLeadTimeline(leadId: number, label: string): void {
    this.timelineLeadLabel = label;
    this.showTimelineModal = true;
    this.loadingTimeline = true;
    this.timelineCalls = [];
    this.cdr.detectChanges();

    this.leadsService.getCallHistory({ lead: leadId, page_size: 100 }).subscribe({
      next: (res) => {
        this.timelineCalls = res?.results || [];
        this.loadingTimeline = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingTimeline = false;
        this.cdr.detectChanges();
      },
    });
  }

  getStatusBadgeClass(status: string): string {
    if (status === 'Connected' || status === 'Converted') return 'badge-green';
    if (status === 'Follow-up Required' || status === 'Call Back' || status === 'RNR' || status === 'Busy') {
      return 'badge-amber';
    }
    return 'badge-red';
  }
}
