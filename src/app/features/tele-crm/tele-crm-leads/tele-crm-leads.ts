import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-tele-crm-leads',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-leads.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmLeadsComponent implements OnInit {
  activeTab: 'all' | 'interested_later' | 'other_language' | 'duplicates' | 'dnc' = 'all';

  workload: any = { unassigned_count: 0, callers: [] };
  tasks: any[] = [];
  laterTasks: any[] = [];
  otherLangTasks: any[] = [];
  duplicates: any[] = [];
  dncEntries: any[] = [];
  campaigns: any[] = [];
  importBatches: any[] = [];

  // Exact backend counts & pagination
  allTasksTotal = 0;
  allPage = 1;
  allPageSize = 50;
  allTotalPages = 1;

  laterTasksTotal = 0;
  laterPage = 1;
  laterTotalPages = 1;

  otherLangTasksTotal = 0;
  otherLangPage = 1;
  otherLangTotalPages = 1;

  dncTotal = 0;

  // Filters
  searchQuery = '';
  filterContactType = '';
  filterStatus = '';
  filterAssignedTo = '';
  filterCampaignId = '';
  filterSourceType = '';
  filterLanguage = '';
  filterAttempts = '';
  filterImportBatchId = '';
  filterSpecialMonth = '';
  filterDateFrom = '';
  filterDateTo = '';
  filterUnassigned = false;
  filterFailedPayments = false;

  // Bulk assignment (strictly Telecallers)
  selectedTaskIds = new Set<number>();
  targetCallerId: number | null = null;
  bulkAllotCount = 50;
  allottingMatching = false;
  reassignReason = '';
  transferCallbacks = true;
  otherLangAssignMap: Record<number, number | null> = {};

  // 360 Drawer
  selectedTaskDetail: any = null;
  detailLoading = false;

  // Add Lead Modal
  showAddModal = false;
  newLead: any = {
    contact_type: 'website',
    full_name: '',
    phone: '',
    email: '',
    language: 'English',
    city: '',
    source_type: 'website_form',
    sub_source: '',
    interested_campaign: '',
    special_date: '',
    special_occasion: '',
    special_note: '',
    contribution_amount: '',
    contribution_date: '',
    campaign_id: '',
  };

  // Duplicate & DNC
  dupNotesMap: Record<number, string> = {};
  dncPhone = '';
  dncReason = '';

  readonly contactTypeOptions = [
    { code: 'previous_contributor', label: 'Previous Contributors' },
    { code: 'web_chat', label: 'Web Chat Leads' },
    { code: 'website', label: 'Website Leads' },
    { code: 'meta', label: 'Meta Leads' },
  ];

  readonly sourceTypeOptions = [
    { code: 'existing_file', label: 'Existing Records File' },
    { code: 'meta', label: 'Meta Lead Ads' },
    { code: 'tawk', label: 'Tawk.to Webchat' },
    { code: 'website_form', label: 'Website Form' },
    { code: 'failed_payment', label: 'Failed / Incomplete Payment' },
    { code: 'referral', label: 'Referral' },
    { code: 'event', label: 'Event' },
    { code: 'manual', label: 'Manual Entry' },
  ];

  readonly languageFilterOptions = ['English', 'Tamil', 'Hindi', 'Telugu', 'Malayalam', 'Kannada', 'Other'];

  readonly monthOptions = [
    { value: '1', label: 'January' },
    { value: '2', label: 'February' },
    { value: '3', label: 'March' },
    { value: '4', label: 'April' },
    { value: '5', label: 'May' },
    { value: '6', label: 'June' },
    { value: '7', label: 'July' },
    { value: '8', label: 'August' },
    { value: '9', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' },
  ];

  constructor(
    private crm: TeleCrmService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.crm.getCampaigns(false).subscribe({ next: (r) => (this.campaigns = r || []) });
    this.crm.getImportBatches().subscribe({ next: (r) => (this.importBatches = r || []) });
    this.loadAll();
  }

  get allRangeStart(): number {
    if (this.allTasksTotal === 0) return 0;
    return (this.allPage - 1) * this.allPageSize + 1;
  }

  get allRangeEnd(): number {
    return Math.min(this.allTasksTotal, this.allPage * this.allPageSize);
  }

  loadAll(): void {
    this.crm.getAllocationWorkload().subscribe({
      next: (res) => {
        this.workload = res || { unassigned_count: 0, callers: [] };
        this.cdr.detectChanges();
      },
    });
    this.loadTasks();
    this.loadInterestedLater();
    this.loadOtherLanguage();
    this.loadDuplicates();
    this.loadDnc();
  }

  buildCurrentTaskFilters(): Record<string, any> {
    return {
      contact_type: this.filterContactType,
      status: this.filterStatus,
      assigned_to: this.filterAssignedTo,
      campaign_id: this.filterCampaignId,
      source_type: this.filterSourceType,
      language: this.filterLanguage,
      attempts_filter: this.filterAttempts,
      import_batch_id: this.filterImportBatchId,
      special_month: this.filterSpecialMonth,
      date_from: this.filterDateFrom,
      date_to: this.filterDateTo,
      unassigned: this.filterUnassigned ? 'true' : '',
      failed_payments_only: this.filterFailedPayments ? 'true' : '',
      q: this.searchQuery,
    };
  }

  onFilterChange(): void {
    this.allPage = 1;
    this.loadTasks();
  }

  onSearchSubmit(): void {
    this.allPage = 1;
    this.laterPage = 1;
    this.loadTasks();
    this.loadInterestedLater();
    this.loadDnc();
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.filterContactType = '';
    this.filterStatus = '';
    this.filterAssignedTo = '';
    this.filterCampaignId = '';
    this.filterSourceType = '';
    this.filterLanguage = '';
    this.filterAttempts = '';
    this.filterImportBatchId = '';
    this.filterSpecialMonth = '';
    this.filterDateFrom = '';
    this.filterDateTo = '';
    this.filterUnassigned = false;
    this.filterFailedPayments = false;
    this.allPage = 1;
    this.laterPage = 1;
    this.loadTasks();
    this.loadInterestedLater();
    this.loadDnc();
  }

  onPageSizeChange(): void {
    this.allPage = 1;
    this.loadTasks();
  }

  goToAllPage(page: number): void {
    if (page < 1 || page > this.allTotalPages || page === this.allPage) return;
    this.allPage = page;
    this.loadTasks();
  }

  goToLaterPage(page: number): void {
    if (page < 1 || page > this.laterTotalPages || page === this.laterPage) return;
    this.laterPage = page;
    this.loadInterestedLater();
  }

  goToOtherLangPage(page: number): void {
    if (page < 1 || page > this.otherLangTotalPages || page === this.otherLangPage) return;
    this.otherLangPage = page;
    this.loadOtherLanguage();
  }

  loadTasks(): void {
    this.crm
      .getTasks({
        ...this.buildCurrentTaskFilters(),
        page: this.allPage,
        page_size: this.allPageSize,
      })
      .subscribe({
        next: (res) => {
          this.tasks = res?.results || [];
          this.allTasksTotal = res?.count ?? this.tasks.length;
          this.allPage = res?.page ?? this.allPage;
          this.allTotalPages = res?.total_pages ?? 1;
          this.selectedTaskIds.clear();
          this.cdr.detectChanges();
        },
      });
  }

  loadInterestedLater(): void {
    this.crm
      .getTasks({ status: 'interested_later', q: this.searchQuery, page: this.laterPage, page_size: 50 })
      .subscribe({
        next: (res) => {
          this.laterTasks = res?.results || [];
          this.laterTasksTotal = res?.count ?? this.laterTasks.length;
          this.laterPage = res?.page ?? this.laterPage;
          this.laterTotalPages = res?.total_pages ?? 1;
          this.cdr.detectChanges();
        },
      });
  }

  loadOtherLanguage(): void {
    this.crm.getTasks({ status: 'other_language', page: this.otherLangPage, page_size: 50 }).subscribe({
      next: (res) => {
        this.otherLangTasks = res?.results || [];
        this.otherLangTasksTotal = res?.count ?? this.otherLangTasks.length;
        this.otherLangPage = res?.page ?? this.otherLangPage;
        this.otherLangTotalPages = res?.total_pages ?? 1;
        this.cdr.detectChanges();
      },
    });
  }

  loadDuplicates(): void {
    this.crm.getDuplicateReviews('pending').subscribe({
      next: (res) => {
        this.duplicates = res || [];
        this.cdr.detectChanges();
      },
    });
  }

  loadDnc(): void {
    this.crm.getDncList(this.searchQuery).subscribe({
      next: (res) => {
        this.dncEntries = res?.results || [];
        this.dncTotal = res?.count ?? this.dncEntries.length;
        this.cdr.detectChanges();
      },
    });
  }

  filterByCaller(userId: number, status = '', attempts = ''): void {
    this.activeTab = 'all';
    this.filterUnassigned = false;
    this.filterStatus = status;
    this.filterAttempts = attempts;
    if (!status && !attempts && this.filterAssignedTo === String(userId)) {
      this.filterAssignedTo = '';
    } else {
      this.filterAssignedTo = String(userId);
    }
    this.allPage = 1;
    this.loadTasks();
  }

  get targetCallerWorkload(): any {
    if (!this.targetCallerId) return null;
    return (this.workload.callers || []).find((c: any) => c.user_id === this.targetCallerId) || null;
  }

  get pendingAllotCount(): number {
    if (this.selectedTaskIds.size > 0) return this.selectedTaskIds.size;
    return Math.min(this.allTasksTotal, Math.max(0, Number(this.bulkAllotCount || 0)));
  }

  get capacityWarningMessage(): string {
    const c = this.targetCallerWorkload;
    if (!c) return '';
    const adding = this.pendingAllotCount;
    if (adding <= 0) return '';
    const currentOpen = Number(c.actionable_open_count ?? c.open_tasks ?? 0);
    const cap = Number(c.daily_capacity || 0);
    const projected = currentOpen + adding;
    if (cap > 0 && projected > cap) {
      return `Warning: ${c.full_name} already has ${currentOpen} actionable open lead(s) (daily capacity: ${cap}). Allotting ${adding} more will bring them to ${projected} / ${cap}. You can still proceed if needed.`;
    }
    return '';
  }

  callerProgressPercent(c: any): number {
    const cap = Number(c.daily_capacity || 0);
    if (cap <= 0) return 0;
    return Math.min(100, Math.round((Number(c.called_today || 0) / cap) * 100));
  }

  toggleTask(id: number): void {
    if (this.selectedTaskIds.has(id)) this.selectedTaskIds.delete(id);
    else this.selectedTaskIds.add(id);
  }

  toggleAllTasks(checked: boolean): void {
    this.selectedTaskIds.clear();
    if (checked) this.tasks.forEach((t) => this.selectedTaskIds.add(t.id));
  }

  reassignSelected(): void {
    if (this.selectedTaskIds.size === 0) return;
    this.crm
      .reassignTasks({
        task_ids: Array.from(this.selectedTaskIds),
        new_owner_id: this.targetCallerId,
        reason: this.reassignReason || 'Allotted from Leads & Contacts',
        transfer_open_callbacks: this.transferCallbacks,
      })
      .subscribe({
        next: (res) => {
          this.reassignReason = '';
          this.toast.success(res?.detail || 'Lead ownership updated.');
          this.loadAll();
        },
        error: (err) => this.toast.error(err?.error?.detail || 'Failed to update ownership.'),
      });
  }

  allotMatchingLeads(): void {
    const limit = Math.max(1, Math.min(1000, Number(this.bulkAllotCount || 0)));
    if (!limit || this.allTasksTotal === 0) return;
    this.allottingMatching = true;
    this.crm
      .reassignTasks({
        assign_matching: true,
        filters: this.buildCurrentTaskFilters(),
        limit,
        new_owner_id: this.targetCallerId,
        reason: this.reassignReason || 'Bulk allotted using Leads & Contacts filters',
        transfer_open_callbacks: this.transferCallbacks,
      })
      .subscribe({
        next: (res) => {
          this.allottingMatching = false;
          this.reassignReason = '';
          this.toast.success(res?.detail || 'Updated matching leads.');
          this.loadAll();
        },
        error: (err) => {
          this.allottingMatching = false;
          this.toast.error(err?.error?.detail || 'No eligible matching leads to update.');
          this.cdr.detectChanges();
        },
      });
  }

  assignOtherLanguageTask(task: any): void {
    const callerId = this.otherLangAssignMap[task.id];
    if (!callerId) return;
    this.crm
      .reassignTasks({
        task_ids: [task.id],
        new_owner_id: callerId,
        reason: `Assigned for ${task.language} language`,
        transfer_open_callbacks: true,
      })
      .subscribe({ next: () => this.loadAll() });
  }

  runAutoAllocate(): void {
    this.crm.runAutoAllocation().subscribe({ next: () => this.loadAll() });
  }

  openLeadDrawer(task: any): void {
    this.detailLoading = true;
    this.selectedTaskDetail = { lead_code: task.lead_code, contact_name: task.contact_name };
    this.crm.getTaskDetail(task.id).subscribe({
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

  createManualLead(): void {
    if (!this.newLead.full_name || !this.newLead.phone) return;
    const payload: any = { ...this.newLead };
    if (payload.contact_type === 'meta') payload.source_type = 'meta';
    else if (payload.contact_type === 'web_chat') payload.source_type = 'tawk';
    else if (payload.contact_type === 'previous_contributor') payload.source_type = 'existing_file';
    else payload.source_type = 'website_form';

    this.crm.createManualLead(payload).subscribe({
      next: () => {
        this.showAddModal = false;
        this.newLead = {
          contact_type: 'website',
          full_name: '',
          phone: '',
          email: '',
          language: 'English',
          city: '',
          source_type: 'website_form',
          sub_source: '',
          interested_campaign: '',
          special_date: '',
          special_occasion: '',
          special_note: '',
          contribution_amount: '',
          contribution_date: '',
          campaign_id: '',
        };
        this.loadAll();
      },
    });
  }

  resolveDuplicate(item: any, action: 'merge' | 'create_new' | 'skip'): void {
    this.crm.resolveDuplicate(item.id, action, this.dupNotesMap[item.id] || '').subscribe({
      next: () => this.loadAll(),
    });
  }

  addDnc(): void {
    if (!this.dncPhone) return;
    this.crm.addDnc(this.dncPhone, this.dncReason || 'Manual suppression').subscribe({
      next: () => {
        this.dncPhone = '';
        this.dncReason = '';
        this.loadAll();
      },
    });
  }

  deactivateDnc(d: any): void {
    this.crm.deactivateDnc(d.id).subscribe({ next: () => this.loadAll() });
  }

  anonymizeContact(contactId: number, name: string): void {
    if (!confirm(`Anonymize PII for ${name}? This cannot be undone.`)) return;
    this.crm.anonymizeContact(contactId, 'DPDP Erasure Request').subscribe({
      next: () => {
        this.selectedTaskDetail = null;
        this.loadAll();
      },
    });
  }
}
