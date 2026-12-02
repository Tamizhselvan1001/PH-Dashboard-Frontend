import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { LeadsService } from '../../../services/leads.service';
import { HrAdminService } from '../../../services/admin.service';

@Component({
  selector: 'app-lead-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lead-history.html',
  styleUrls: ['./lead-history.scss'],
})
export class LeadHistoryComponent implements OnInit {
  loading = true;
  errorMsg = '';

  search = '';
  activityType = '';
  filterDate = '';
  selectedEmployee = '';

  page = 1;
  pageSize = 25;
  totalCount = 0;
  totalPages = 1;

  historyItems: any[] = [];
  employees: any[] = [];
  summary = {
    total: 0,
    assigned: 0,
    unassigned: 0,
    followup: 0,
    converted: 0,
  };

  activityTypes = [
    'CREATED',
    'BULK_UPLOADED',
    'ASSIGNED',
    'REASSIGNED',
    'STATUS_CHANGE',
    'CALL_LOGGED',
    'FOLLOWUP_UPDATED',
    'CONVERTED',
    'EDITED',
  ];

  // Lead Audit Timeline Modal
  showLeadModal = false;
  modalLeadTitle = '';
  leadTimeline: any[] = [];
  loadingTimeline = false;

  constructor(
    private leadsService: LeadsService,
    private adminService: HrAdminService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadInitial();
  }

  private buildParams(): any {
    const p: any = { page: this.page, page_size: this.pageSize };
    if (this.search.trim()) p.search = this.search.trim();
    if (this.activityType) p.activity_type = this.activityType;
    if (this.filterDate) p.date = this.filterDate;
    if (this.selectedEmployee) p.employee = this.selectedEmployee;
    return p;
  }

  loadInitial(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    forkJoin({
      history: this.leadsService.getLeadHistory(this.buildParams()),
      employees: this.adminService.getEmployees().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ history, employees }) => {
        this.applyHistoryRes(history);
        this.employees = Array.isArray(employees)
          ? employees
          : employees?.results || employees?.data || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load lead history.';
        this.cdr.detectChanges();
      },
    });
  }

  loadHistory(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    this.leadsService.getLeadHistory(this.buildParams()).subscribe({
      next: (res) => {
        this.applyHistoryRes(res);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load lead history.';
        this.cdr.detectChanges();
      },
    });
  }

  private applyHistoryRes(res: any): void {
    this.historyItems = res?.results || [];
    this.totalCount = res?.count ?? this.historyItems.length;
    this.page = res?.page ?? 1;
    this.totalPages = res?.total_pages ?? 1;
    if (res?.summary) {
      this.summary = res.summary;
    }
  }

  applyFilters(): void {
    this.page = 1;
    this.loadHistory();
  }

  resetFilters(): void {
    this.search = '';
    this.activityType = '';
    this.filterDate = '';
    this.selectedEmployee = '';
    this.page = 1;
    this.loadHistory();
  }

  changePage(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages) return;
    this.page = newPage;
    this.loadHistory();
  }

  openLeadTimeline(leadId: number, label: string): void {
    this.modalLeadTitle = label;
    this.showLeadModal = true;
    this.loadingTimeline = true;
    this.leadTimeline = [];
    this.cdr.detectChanges();

    this.leadsService.getLeadHistory({ lead: leadId, page_size: 100 }).subscribe({
      next: (res) => {
        this.leadTimeline = res?.results || [];
        this.loadingTimeline = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingTimeline = false;
        this.cdr.detectChanges();
      },
    });
  }

  getActivityBadgeClass(type: string): string {
    switch (type) {
      case 'CONVERTED':
        return 'badge-green';
      case 'CREATED':
      case 'BULK_UPLOADED':
        return 'badge-purple';
      case 'ASSIGNED':
      case 'REASSIGNED':
        return 'badge-blue';
      case 'CALL_LOGGED':
      case 'FOLLOWUP_UPDATED':
        return 'badge-amber';
      default:
        return 'badge-neutral';
    }
  }
}
