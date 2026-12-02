import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { LeadsService } from '../../../services/leads.service';
import { HrAdminService } from '../../../services/admin.service';

@Component({
  selector: 'app-lead-upload',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lead-upload.html',
  styleUrls: ['./lead-upload.scss'],
})
export class LeadUploadComponent implements OnInit {
  activeTab: 'manual' | 'bulk' = 'bulk';

  loadingSources = true;
  submitting = false;
  previewingBulk = false;
  uploadingBulk = false;
  downloadingTemplate = false;

  errorMsg = '';
  successMsg = '';

  sourcesCatalog: { id: number; name: string; sub_source: string }[] = [];
  uniqueSourceNames: string[] = [];
  uniqueCampaigns: string[] = [];
  filteredSubSources: string[] = [];

  // Manual Form Fields
  customerName = '';
  mobileNumber = '';
  email = '';
  selectedSourceName = '';
  selectedSubSource = '';
  specialDate = '';
  leadDate = '';
  uploadedByName = '';
  callStatus = 'Pending';
  conversionStatus = 'New';
  followUpDate = '';
  comments = '';

  callStatusOptions = [
    'Pending',
    'Connected',
    'Not Connected',
    'RNR',
    'Busy',
    'Switched Off',
    'Follow-up Required',
    'Call Back',
    'Other Language',
    'Not Interested',
  ];

  conversionStatusOptions = [
    'New',
    'In Progress',
    'Follow-up',
    'Converted',
    'Paid',
    'Not Interested',
    'Lost',
    'Closed',
  ];

  // Bulk Upload
  selectedFile: File | null = null;
  bulkPreview: any = null;
  bulkReport: any = null;

  // Below-upload Assign Section (only for Management / Admin / Team Lead, NOT Digital Marketing)
  canAssignLeads = false;
  loadingUnassigned = false;
  assigning = false;
  unassignedLeads: any[] = [];
  unassignedTotal = 0;
  pendingRequests: any[] = [];
  processingReqId: number | null = null;
  employees: any[] = [];
  selectedLeadIds = new Set<number>();
  assignMode: 'selected' | 'batch' = 'batch';
  singleAssignEmpId = '';
  batchCount = 50;
  batchEmpIds = new Set<string>();
  selectedAssignCampaign = '';
  assignNotes = '';

  constructor(
    private leadsService: LeadsService,
    private adminService: HrAdminService,
    private cdr: ChangeDetectorRef
  ) {
    const now = new Date();
    this.leadDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      this.uploadedByName = user?.full_name || user?.emp_id || 'Current User';
      const roles: string[] = (user?.roles || []).map((r: any) =>
        String(r?.name || r?.code || r || '').trim().toLowerCase()
      );
      this.canAssignLeads =
        !!user?.is_staff ||
        roles.some((r) => ['management', 'admin', 'team lead', 'team_lead'].includes(r));
    } catch {
      this.uploadedByName = 'Current User';
    }
  }

  ngOnInit(): void {
    this.loadSources();
    if (this.canAssignLeads) {
      this.loadAssignData();
    }
  }

  loadAssignData(): void {
    this.loadingUnassigned = true;
    this.cdr.markForCheck();

    const leadParams: any = { employee: 'unassigned', page_size: 50 };
    if (this.selectedAssignCampaign) {
      leadParams.sub_source = this.selectedAssignCampaign;
    }

    forkJoin({
      unassigned: this.leadsService
        .getLeads(leadParams)
        .pipe(catchError(() => of({ count: 0, results: [] }))),
      employees: this.employees.length
        ? of(this.employees)
        : this.adminService.getEmployees().pipe(catchError(() => of([]))),
      requests: this.leadsService.getLeadRequests('pending').pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ unassigned, employees, requests }) => {
        this.unassignedLeads = unassigned?.results || [];
        this.unassignedTotal = unassigned?.count ?? this.unassignedLeads.length;
        const allEmployees: any[] = Array.isArray(employees)
          ? employees
          : employees?.results || employees?.data || [];
        this.employees = allEmployees.filter((emp: any) => {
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
        this.pendingRequests = Array.isArray(requests) ? requests : [];
        this.loadingUnassigned = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loadingUnassigned = false;
        this.cdr.markForCheck();
      },
    });
  }

  handleTelecallerRequest(reqId: number, action: 'fulfill' | 'reject'): void {
    this.processingReqId = reqId;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.markForCheck();

    this.leadsService.processLeadRequest(reqId, action).subscribe({
      next: (res) => {
        this.processingReqId = null;
        this.successMsg = res?.detail || 'Request processed.';
        this.cdr.markForCheck();
        this.loadAssignData();
      },
      error: (err) => {
        this.processingReqId = null;
        this.errorMsg = this.extractError(err, 'Failed to process request.');
        this.cdr.markForCheck();
      },
    });
  }

  toggleSelectLead(id: number): void {
    if (this.selectedLeadIds.has(id)) this.selectedLeadIds.delete(id);
    else this.selectedLeadIds.add(id);
  }

  toggleSelectAllUnassigned(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) this.unassignedLeads.forEach((l) => this.selectedLeadIds.add(l.id));
    else this.unassignedLeads.forEach((l) => this.selectedLeadIds.delete(l.id));
  }

  toggleBatchEmp(empId: string): void {
    if (this.batchEmpIds.has(empId)) this.batchEmpIds.delete(empId);
    else this.batchEmpIds.add(empId);
  }

  onAssignCampaignChange(): void {
    this.selectedLeadIds.clear();
    this.loadAssignData();
  }

  submitAssign(): void {
    this.errorMsg = '';
    this.successMsg = '';

    const payload =
      this.assignMode === 'selected'
        ? {
            lead_ids: Array.from(this.selectedLeadIds),
            emp_id: this.singleAssignEmpId,
            notes: this.assignNotes.trim(),
          }
        : {
            batch_count: this.batchCount,
            emp_ids: Array.from(this.batchEmpIds),
            sub_source: this.selectedAssignCampaign,
            notes: this.assignNotes.trim(),
          };

    this.assigning = true;
    this.cdr.markForCheck();

    this.leadsService.assignLeads(payload).subscribe({
      next: (res) => {
        this.assigning = false;
        this.selectedLeadIds.clear();
        this.successMsg = res?.detail || 'Leads assigned successfully!';
        this.cdr.markForCheck();
        this.loadAssignData();
      },
      error: (err) => {
        this.assigning = false;
        this.errorMsg = this.extractError(err, 'Failed to assign leads.');
        this.cdr.markForCheck();
      },
    });
  }

  loadSources(): void {
    this.loadingSources = true;
    this.leadsService.getSources().subscribe({
      next: (res) => {
        this.sourcesCatalog = Array.isArray(res) ? res : [];
        this.uniqueSourceNames = Array.from(new Set(this.sourcesCatalog.map((s) => s.name)));
        this.uniqueCampaigns = Array.from(
          new Set(this.sourcesCatalog.map((s) => String(s.sub_source || '').trim()).filter(Boolean))
        ).sort();
        if (this.uniqueSourceNames.length && !this.selectedSourceName) {
          this.selectedSourceName = this.uniqueSourceNames[0];
          this.onSourceChange();
        }
        this.loadingSources = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loadingSources = false;
        this.cdr.markForCheck();
      },
    });
  }

  onSourceChange(): void {
    this.filteredSubSources = this.sourcesCatalog
      .filter((s) => s.name === this.selectedSourceName && s.sub_source)
      .map((s) => s.sub_source);
    this.selectedSubSource = this.filteredSubSources[0] || '';
  }

  onSubmitManual(): void {
    this.errorMsg = '';
    this.successMsg = '';

    const digits = this.mobileNumber.replace(/\D/g, '');
    if (!this.customerName.trim()) {
      this.errorMsg = 'Customer Name is required.';
      this.cdr.markForCheck();
      return;
    }
    if (digits.length < 10 || digits.length > 15) {
      this.errorMsg = 'Please enter a valid 10 to 15 digit Mobile Number.';
      this.cdr.markForCheck();
      return;
    }
    if (this.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      this.errorMsg = 'Please enter a valid Email Address.';
      this.cdr.markForCheck();
      return;
    }

    const matched = this.sourcesCatalog.find(
      (s) => s.name === this.selectedSourceName && s.sub_source === this.selectedSubSource
    );

    const payload: any = {
      customer_name: this.customerName.trim(),
      mobile_number: digits,
      email: this.email.trim() || null,
      source: matched ? matched.id : null,
      source_input: this.selectedSourceName,
      source_name: this.selectedSourceName,
      sub_source: this.selectedSubSource,
      special_date: this.specialDate || null,
      lead_date: this.leadDate || undefined,
      call_status: this.callStatus,
      conversion_status: this.conversionStatus,
      follow_up_date: this.followUpDate || null,
      comments: this.comments.trim(),
    };

    this.submitting = true;
    this.cdr.markForCheck();

    this.leadsService.uploadLead(payload).subscribe({
      next: (res) => {
        this.submitting = false;
        this.successMsg = `Lead ${res?.lead?.lead_id || ''} uploaded successfully!`;
        this.resetManualForm();
        this.cdr.markForCheck();
        this.loadAssignData();
      },
      error: (err) => {
        this.submitting = false;
        this.errorMsg = this.extractError(err, 'Failed to upload lead.');
        this.cdr.markForCheck();
      },
    });
  }

  resetManualForm(): void {
    this.customerName = '';
    this.mobileNumber = '';
    this.email = '';
    this.specialDate = '';
    this.followUpDate = '';
    this.comments = '';
    this.callStatus = 'Pending';
    this.conversionStatus = 'New';
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] || null;
    this.bulkPreview = null;
    this.bulkReport = null;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.markForCheck();
  }

  previewBulkFile(): void {
    if (!this.selectedFile) {
      this.errorMsg = 'Please choose an Excel (.xlsx) or CSV file.';
      this.cdr.markForCheck();
      return;
    }

    this.previewingBulk = true;
    this.errorMsg = '';
    this.successMsg = '';
    this.bulkPreview = null;
    this.bulkReport = null;
    this.cdr.markForCheck();

    this.leadsService.bulkUploadLeads(this.selectedFile, true).subscribe({
      next: (res) => {
        this.previewingBulk = false;
        this.bulkPreview = res;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.previewingBulk = false;
        this.errorMsg = this.extractError(err, 'Failed to preview file.');
        this.cdr.markForCheck();
      },
    });
  }

  downloadTemplate(format: 'xlsx' | 'csv' = 'xlsx'): void {
    this.downloadingTemplate = true;
    this.cdr.markForCheck();
    this.leadsService.downloadTemplate(format).subscribe({
      next: (blob) => {
        this.downloadingTemplate = false;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `lead_upload_template.${format}`;
        a.click();
        URL.revokeObjectURL(url);
        this.cdr.markForCheck();
      },
      error: () => {
        this.downloadingTemplate = false;
        this.errorMsg = 'Failed to download template.';
        this.cdr.markForCheck();
      },
    });
  }

  uploadBulkFile(): void {
    if (!this.selectedFile) {
      this.errorMsg = 'Please choose an Excel (.xlsx) or CSV file.';
      this.cdr.markForCheck();
      return;
    }

    this.uploadingBulk = true;
    this.errorMsg = '';
    this.successMsg = '';
    this.bulkReport = null;
    this.cdr.markForCheck();

    this.leadsService.bulkUploadLeads(this.selectedFile, false).subscribe({
      next: (res) => {
        this.uploadingBulk = false;
        this.bulkPreview = null;
        this.bulkReport = res;
        this.successMsg = res?.detail || 'Bulk upload completed.';
        this.cdr.markForCheck();
        this.loadAssignData();
      },
      error: (err) => {
        this.uploadingBulk = false;
        this.errorMsg = this.extractError(err, 'Bulk upload failed.');
        this.cdr.markForCheck();
      },
    });
  }

  private extractError(err: any, fallback: string): string {
    const e = err?.error;
    if (!e) return fallback;
    if (typeof e === 'string') return e;
    if (e.detail) return e.detail;
    const firstKey = Object.keys(e)[0];
    if (firstKey) {
      const val = e[firstKey];
      return Array.isArray(val) ? `${firstKey}: ${val[0]}` : String(val);
    }
    return fallback;
  }
}
