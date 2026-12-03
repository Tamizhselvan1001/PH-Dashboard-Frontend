import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { LeadsService } from '../../../services/leads.service';
import { HrAdminService } from '../../../services/admin.service';

@Component({
  selector: 'app-lead-show',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './lead-show.html',
  styleUrls: ['./lead-show.scss'],
})
export class LeadShowComponent implements OnInit {
  activeTab: 'live' | 'followup' = 'live';

  loading = true;
  saving = false;
  exporting = false;
  errorMsg = '';
  successMsg = '';

  // Filters
  search = '';
  selectedSource = '';
  selectedSubSource = '';
  leadDate = '';
  followUpDate = '';
  selectedEmployee = '';
  selectedCallStatus = '';
  selectedConvStatus = '';
  sortBy = '-created_at';

  // Pagination
  page = 1;
  pageSize = 20;
  totalCount = 0;
  totalPages = 1;

  leads: any[] = [];
  employees: any[] = [];
  telecallerEmployees: any[] = [];
  uniqueSources: string[] = [];
  uniqueCampaigns: string[] = [];

  selectedLeadIds = new Set<number>();

  callStatusOptions = [
    'Pending',
    'Connected',
    'Busy',
    'Disconnected',
    'Call Back',
    'RNR',
    'Call Return',
    'Switched Off',
    'Other Language',
    'No Response',
  ];

  conversionStatusOptions = [
    'New',
    'Converted/Paid',
    'Lost',
    'Follow-up',
    'In Progress/Will Pay',
    'Not Interested',
  ];

  // View / Edit Modals
  viewLead: any = null;
  editLead: any = null;
  editForm: any = {};

  // Assign / Batch Assign Modal
  showAssignModal = false;
  canAssign = false;
  assignMode: 'selected' | 'batch' = 'selected';
  assignEmpId = '';
  assignNotes = '';
  batchCount = 50;
  batchEmpIds = new Set<string>();

  // Export Preview Modal
  showExportPreview = false;
  exportPreviewFormat: 'xlsx' | 'csv' = 'xlsx';
  exportPreviewRows: any[] = [];
  loadingExportPreview = false;

  // Request New Leads Modal
  showRequestModal = false;
  requestCount = 50;
  requestNotes = '';
  requestingLeads = false;
  myRequests: any[] = [];

  constructor(
    private leadsService: LeadsService,
    private adminService: HrAdminService,
    private cdr: ChangeDetectorRef
  ) {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const roles: string[] = (user?.roles || []).map((r: any) =>
        String(r?.name || r?.code || r || '').trim().toLowerCase()
      );
      this.canAssign =
        !!user?.is_staff ||
        roles.some((r) => ['management', 'admin', 'team lead', 'team_lead'].includes(r));
    } catch {
      this.canAssign = false;
    }
  }

  ngOnInit(): void {
    this.loadInitial();
  }

  private buildFilterParams(): any {
    const p: any = {
      tab: this.activeTab,
      page: this.page,
      page_size: this.pageSize,
      sort_by: this.sortBy,
    };
    if (!this.canAssign) p.my_leads = 'true';
    if (this.search.trim()) p.search = this.search.trim();
    if (this.selectedSource) p.source = this.selectedSource;
    if (this.selectedSubSource.trim()) p.sub_source = this.selectedSubSource.trim();
    if (this.leadDate) p.lead_date = this.leadDate;
    if (this.followUpDate) p.follow_up_date = this.followUpDate;
    if (this.selectedEmployee) p.employee = this.selectedEmployee;
    if (this.selectedCallStatus) p.call_status = this.selectedCallStatus;
    if (this.selectedConvStatus) p.conversion_status = this.selectedConvStatus;
    return p;
  }

  loadInitial(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    forkJoin({
      leads: this.leadsService.getLeads(this.buildFilterParams()),
      sources: this.leadsService.getSources().pipe(catchError(() => of([]))),
      employees: this.adminService.getEmployees().pipe(catchError(() => of([]))),
      requests: this.leadsService.getLeadRequests().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ leads, sources, employees, requests }) => {
        this.applyLeadsRes(leads);
        const srcList = Array.isArray(sources) ? sources : [];
        this.uniqueSources = Array.from(new Set(srcList.map((s: any) => s.name).filter(Boolean)));
        this.uniqueCampaigns = Array.from(
          new Set(srcList.map((s: any) => String(s.sub_source || '').trim()).filter(Boolean))
        ).sort();
        this.employees = Array.isArray(employees)
          ? employees
          : employees?.results || employees?.data || [];
        const telecallers = this.employees.filter((emp: any) => {
          const roles: string[] = Array.isArray(emp?.roles)
            ? emp.roles.map((r: any) => String(r?.name || r || '').trim().toLowerCase())
            : [];
          const dept = String(emp?.department || '').trim().toLowerCase();
          const desig = String(emp?.designation || '').trim().toLowerCase();
          return (
            roles.some((r) => r.includes('telecall')) ||
            dept.includes('telecall') ||
            desig.includes('telecall')
          );
        });
        this.telecallerEmployees = telecallers.length ? telecallers : this.employees;
        this.myRequests = Array.isArray(requests) ? requests : [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load leads.';
        this.cdr.detectChanges();
      },
    });
  }

  loadLeads(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    this.leadsService.getLeads(this.buildFilterParams()).subscribe({
      next: (res) => {
        this.applyLeadsRes(res);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load leads.';
        this.cdr.detectChanges();
      },
    });
  }

  private applyLeadsRes(res: any): void {
    this.leads = res?.results || [];
    this.totalCount = res?.count ?? this.leads.length;
    this.page = res?.page ?? 1;
    this.totalPages = res?.total_pages ?? 1;
  }

  switchTab(tab: 'live' | 'followup'): void {
    this.activeTab = tab;
    this.page = 1;
    this.selectedLeadIds.clear();
    this.loadLeads();
  }

  applyFilters(): void {
    this.page = 1;
    this.loadLeads();
  }

  resetFilters(): void {
    this.search = '';
    this.selectedSource = '';
    this.selectedSubSource = '';
    this.leadDate = '';
    this.followUpDate = '';
    this.selectedEmployee = '';
    this.selectedCallStatus = '';
    this.selectedConvStatus = '';
    this.page = 1;
    this.loadLeads();
  }

  toggleSort(field: string): void {
    this.sortBy = this.sortBy === field ? `-${field}` : field;
    this.loadLeads();
  }

  changePage(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages) return;
    this.page = newPage;
    this.loadLeads();
  }

  // ── Selection ───────────────────────────────────────────────────────
  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.leads.forEach((l) => this.selectedLeadIds.add(l.id));
    } else {
      this.leads.forEach((l) => this.selectedLeadIds.delete(l.id));
    }
  }

  toggleSelectOne(id: number): void {
    if (this.selectedLeadIds.has(id)) {
      this.selectedLeadIds.delete(id);
    } else {
      this.selectedLeadIds.add(id);
    }
  }

  get allVisibleSelected(): boolean {
    return this.leads.length > 0 && this.leads.every((l) => this.selectedLeadIds.has(l.id));
  }

  // ── View & Edit Modals ──────────────────────────────────────────────
  openView(lead: any): void {
    this.viewLead = lead;
    this.cdr.detectChanges();
  }

  openEdit(lead: any): void {
    this.editLead = lead;
    this.editForm = {
      customer_name: lead.customer_name || '',
      mobile_number: lead.mobile_number || '',
      email: lead.email || '',
      source_name: lead.source_name || '',
      sub_source: lead.sub_source || '',
      lead_date: lead.lead_date || '',
      special_date: lead.special_date || '',
      call_status: lead.call_status,
      conversion_status: lead.conversion_status,
      follow_up_date: lead.follow_up_date || '',
      assigned_to: lead.assigned_to || '',
      comments: lead.comments || '',
    };
    this.cdr.detectChanges();
  }

  saveEdit(): void {
    if (!this.editLead) return;
    this.saving = true;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.detectChanges();

    const sourceName = String(this.editForm.source_name || '').trim();
    const payload: any = {
      customer_name: String(this.editForm.customer_name || '').trim(),
      mobile_number: String(this.editForm.mobile_number || '').trim(),
      email: this.editForm.email?.trim() || null,
      source_name: sourceName,
      source_input: sourceName,
      sub_source: String(this.editForm.sub_source || '').trim(),
      lead_date: this.editForm.lead_date || this.editLead.lead_date,
      special_date: this.editForm.special_date || null,
      call_status: this.editForm.call_status,
      conversion_status: this.editForm.conversion_status,
      follow_up_date: this.editForm.follow_up_date || null,
      comments: this.editForm.comments || '',
    };
    if (this.canAssign) {
      payload.assigned_to = this.editForm.assigned_to ? Number(this.editForm.assigned_to) : null;
    }

    this.leadsService.updateLead(this.editLead.id, payload).subscribe({
      next: (res) => {
        this.saving = false;
        this.editLead = null;
        this.successMsg = res?.detail || 'Lead updated.';
        this.cdr.detectChanges();
        this.loadLeads();
      },
      error: (err) => {
        this.saving = false;
        const body = err?.error;
        if (body?.detail) {
          this.errorMsg = body.detail;
        } else if (body && typeof body === 'object') {
          const firstKey = Object.keys(body)[0];
          const firstVal = body[firstKey];
          this.errorMsg = Array.isArray(firstVal) ? String(firstVal[0]) : String(firstVal);
        } else {
          this.errorMsg = 'Failed to update lead.';
        }
        this.cdr.detectChanges();
      },
    });
  }

  // ── Assign / Batch Assign ───────────────────────────────────────────
  openAssignSelected(leadId?: number): void {
    if (leadId) {
      this.selectedLeadIds.clear();
      this.selectedLeadIds.add(leadId);
    }
    this.assignMode = 'selected';
    this.assignEmpId = '';
    this.assignNotes = '';
    this.showAssignModal = true;
    this.cdr.detectChanges();
  }

  openBatchAssign(): void {
    this.assignMode = 'batch';
    this.batchCount = 50;
    this.batchEmpIds.clear();
    this.assignNotes = '';
    this.showAssignModal = true;
    this.cdr.detectChanges();
  }

  toggleBatchEmployee(empId: string): void {
    if (this.batchEmpIds.has(empId)) {
      this.batchEmpIds.delete(empId);
    } else {
      this.batchEmpIds.add(empId);
    }
  }

  confirmAssign(): void {
    this.saving = true;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.detectChanges();

    const payload =
      this.assignMode === 'selected'
        ? {
            lead_ids: Array.from(this.selectedLeadIds),
            emp_id: this.assignEmpId,
            notes: this.assignNotes.trim(),
          }
        : {
            batch_count: this.batchCount,
            emp_ids: Array.from(this.batchEmpIds),
            notes: this.assignNotes.trim(),
          };

    this.leadsService.assignLeads(payload).subscribe({
      next: (res) => {
        this.saving = false;
        this.showAssignModal = false;
        this.selectedLeadIds.clear();
        this.successMsg = res?.detail || 'Leads assigned successfully!';
        this.cdr.detectChanges();
        this.loadLeads();
      },
      error: (err) => {
        this.saving = false;
        this.showAssignModal = false;
        this.errorMsg = err?.error?.detail || 'Assignment failed.';
        this.cdr.detectChanges();
      },
    });
  }

  // ── Export with Preview ─────────────────────────────────────────────
  openExportPreview(format: 'xlsx' | 'csv'): void {
    this.exportPreviewFormat = format;
    this.showExportPreview = true;
    this.loadingExportPreview = true;
    this.exportPreviewRows = [];
    this.cdr.detectChanges();

    const previewParams = { ...this.buildFilterParams(), page: 1, page_size: 200 };
    this.leadsService.getLeads(previewParams).subscribe({
      next: (res) => {
        this.exportPreviewRows = res?.results || [];
        this.loadingExportPreview = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.exportPreviewRows = this.leads;
        this.loadingExportPreview = false;
        this.cdr.detectChanges();
      },
    });
  }

  confirmExport(): void {
    this.exportData(this.exportPreviewFormat);
  }

  exportData(format: 'xlsx' | 'csv'): void {
    this.exporting = true;
    this.errorMsg = '';
    this.cdr.detectChanges();
    this.leadsService.exportLeads(this.buildFilterParams(), format).subscribe({
      next: (blob) => {
        this.exporting = false;
        this.showExportPreview = false;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `leads_export.${format}`;
        a.click();
        URL.revokeObjectURL(url);
        this.cdr.detectChanges();
      },
      error: () => {
        this.exporting = false;
        this.showExportPreview = false;
        this.errorMsg = 'Export failed.';
        this.cdr.detectChanges();
      },
    });
  }

  get hasPendingLeadRequest(): boolean {
    return this.myRequests.some((r) => r.status === 'pending');
  }

  openRequestModal(): void {
    this.requestCount = 50;
    this.requestNotes = '';
    this.showRequestModal = true;
    this.cdr.detectChanges();
  }

  submitLeadRequest(): void {
    this.requestingLeads = true;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.detectChanges();

    this.leadsService
      .requestNewLeads({
        requested_count: this.requestCount,
        notes: this.requestNotes.trim(),
      })
      .subscribe({
        next: (res) => {
          this.requestingLeads = false;
          this.showRequestModal = false;
          this.successMsg = res?.detail || 'New leads request submitted!';
          if (res?.request) {
            this.myRequests = [res.request, ...this.myRequests];
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.requestingLeads = false;
          this.showRequestModal = false;
          this.errorMsg = err?.error?.detail || 'Failed to submit lead request.';
          this.cdr.detectChanges();
        },
      });
  }

  getConvBadgeClass(status: string): string {
    if (status === 'Converted/Paid' || status === 'Converted' || status === 'Paid') return 'badge-green';
    if (status === 'Follow-up' || status === 'In Progress/Will Pay' || status === 'In Progress') return 'badge-amber';
    if (status === 'Not Interested' || status === 'Lost' || status === 'Closed') return 'badge-red';
    return 'badge-purple';
  }

  getCallBadgeClass(status: string): string {
    if (status === 'Connected' || status === 'Converted') return 'badge-green';
    if (
      status === 'Call Back' ||
      status === 'RNR' ||
      status === 'Call Return' ||
      status === 'Busy' ||
      status === 'Follow-up Required'
    ) {
      return 'badge-amber';
    }
    if (
      status === 'Disconnected' ||
      status === 'Switched Off' ||
      status === 'Other Language' ||
      status === 'No Response' ||
      status === 'Not Interested' ||
      status === 'Not Connected'
    ) {
      return 'badge-red';
    }
    return 'badge-neutral';
  }
}
