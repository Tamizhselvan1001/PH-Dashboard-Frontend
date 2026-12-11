import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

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

  // Filters
  searchQuery = '';
  filterContactType = '';
  filterStatus = '';
  filterAssignedTo = '';
  filterUnassigned = false;
  filterFailedPayments = false;

  // Bulk assignment (strictly Telecallers)
  selectedTaskIds = new Set<number>();
  targetCallerId: number | null = null;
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

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.crm.getCampaigns(true).subscribe({ next: (r) => (this.campaigns = r || []) });
    this.loadAll();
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

  loadTasks(): void {
    this.crm
      .getTasks({
        contact_type: this.filterContactType,
        status: this.filterStatus,
        assigned_to: this.filterAssignedTo,
        unassigned: this.filterUnassigned ? 'true' : '',
        failed_payments_only: this.filterFailedPayments ? 'true' : '',
        q: this.searchQuery,
      })
      .subscribe({
        next: (res) => {
          this.tasks = res?.results || [];
          this.selectedTaskIds.clear();
          this.cdr.detectChanges();
        },
      });
  }

  loadInterestedLater(): void {
    this.crm.getTasks({ status: 'interested_later', q: this.searchQuery }).subscribe({
      next: (res) => {
        this.laterTasks = res?.results || [];
        this.cdr.detectChanges();
      },
    });
  }

  loadOtherLanguage(): void {
    this.crm.getTasks({ status: 'other_language' }).subscribe({
      next: (res) => {
        this.otherLangTasks = res?.results || [];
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
        this.cdr.detectChanges();
      },
    });
  }

  filterByCaller(userId: number): void {
    this.activeTab = 'all';
    this.filterUnassigned = false;
    this.filterAssignedTo = this.filterAssignedTo === String(userId) ? '' : String(userId);
    this.loadTasks();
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
        next: () => {
          this.reassignReason = '';
          this.loadAll();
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
