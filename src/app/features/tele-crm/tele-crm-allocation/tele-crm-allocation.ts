import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-allocation',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-allocation.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmAllocationComponent implements OnInit {
  workload: any = { unassigned_count: 0, callers: [] };
  tasks: any[] = [];
  rules: any[] = [];
  projects: any[] = [];
  campaigns: any[] = [];

  selectedTaskIds = new Set<number>();
  filterStatus = '';
  filterAssignedTo = '';
  filterUnassigned = false;
  searchQuery = '';

  selectedTaskDetail: any = null;
  detailLoading = false;

  targetCallerId: number | null = null;
  reassignReason = '';
  transferCallbacks = true;

  // Rule form
  showRuleForm = false;
  ruleName = '';
  rulePriority = 50;
  ruleLanguage = '';
  ruleProjectId: number | null = null;
  ruleCampaignId: number | null = null;
  ruleSourceType = '';
  ruleSegment = 'all';
  ruleCallerIds: number[] = [];

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.crm.getProjects().subscribe({ next: (r) => (this.projects = r || []) });
    this.crm.getCampaigns().subscribe({ next: (r) => (this.campaigns = r || []) });
    this.loadAll();
  }

  loadAll(): void {
    this.crm.getAllocationWorkload().subscribe({
      next: (res) => {
        this.workload = res || { unassigned_count: 0, callers: [] };
        this.cdr.detectChanges();
      },
    });
    this.crm.getAllocationRules().subscribe({
      next: (res) => {
        this.rules = res || [];
        this.cdr.detectChanges();
      },
    });
    this.loadTasks();
  }

  loadTasks(): void {
    this.crm
      .getTasks({
        status: this.filterStatus,
        assigned_to: this.filterAssignedTo,
        unassigned: this.filterUnassigned ? 'true' : '',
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

  filterByCaller(userId: number): void {
    this.filterUnassigned = false;
    this.filterAssignedTo = this.filterAssignedTo === String(userId) ? '' : String(userId);
    this.loadTasks();
  }

  openTaskHistory(task: any): void {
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
        reason: this.reassignReason || 'Supervisor queue allocation',
        transfer_open_callbacks: this.transferCallbacks,
      })
      .subscribe({
        next: () => {
          this.reassignReason = '';
          this.loadAll();
        },
      });
  }

  runAutoAllocate(): void {
    this.crm.runAutoAllocation().subscribe({
      next: () => this.loadAll(),
    });
  }

  toggleRuleCaller(uid: number): void {
    const idx = this.ruleCallerIds.indexOf(uid);
    if (idx >= 0) this.ruleCallerIds.splice(idx, 1);
    else this.ruleCallerIds.push(uid);
  }

  createRule(): void {
    if (!this.ruleName) return;
    this.crm
      .createAllocationRule({
        name: this.ruleName,
        priority_order: this.rulePriority,
        language: this.ruleLanguage,
        project: this.ruleProjectId,
        campaign: this.ruleCampaignId,
        source_type: this.ruleSourceType,
        segment: this.ruleSegment,
        eligible_callers: this.ruleCallerIds,
      })
      .subscribe({
        next: () => {
          this.showRuleForm = false;
          this.ruleName = '';
          this.ruleCallerIds = [];
          this.loadAll();
        },
      });
  }

  deleteRule(rule: any): void {
    this.crm.deleteAllocationRule(rule.id).subscribe({ next: () => this.loadAll() });
  }
}
