import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AppraisalService } from '../../../services/appraisal.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-my-appraisal',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './my-appraisal.html',
  styleUrls: ['../appraisal-shared.scss'],
})
export class MyAppraisalComponent implements OnInit {
  loading = true;
  saving = false;
  hasEmployeeProfile = true;
  appraisals: any[] = [];
  selectedAppraisal: any = null;
  templates: any[] = [];
  pendingReviewsCount = 0;

  selectedTemplateId: number | null = null;
  draftGoals: any[] = [];

  selfGoalsMap: Record<number, { self_achieved_value: string; self_comments: string }> = {};
  selfSummaryComments = '';

  readonly categoryOptions = [
    'Core KPI',
    'Quality',
    'Productivity',
    'Process',
    'Compliance',
    'Leadership',
    'People',
    'Reporting',
    'Discipline',
    'Teamwork',
    'Growth',
    'Cost',
    'Reliability',
    'Security',
    'Performance',
    'Audit',
    'Recovery',
    'Data',
    'Initiative',
  ];

  constructor(
    private aprSvc: AppraisalService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(keepAppraisalId?: number): void {
    this.loading = true;
    this.aprSvc.getMyAppraisals().subscribe({
      next: (res) => {
        this.loading = false;
        this.hasEmployeeProfile = Boolean(res?.has_employee_profile);
        this.appraisals = res?.appraisals || [];
        this.templates = res?.templates || [];
        this.pendingReviewsCount = res?.pending_reviews_count || 0;
        const target =
          (keepAppraisalId && this.appraisals.find((a) => a.id === keepAppraisalId)) ||
          this.appraisals[0] ||
          null;
        this.selectAppraisal(target);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load appraisal details.');
        this.cdr.detectChanges();
      },
    });
  }

  selectAppraisal(appr: any): void {
    this.selectedAppraisal = appr;
    if (!appr) return;
    this.draftGoals = (appr.goals || []).map((g: any) => ({ ...g }));
    this.selfGoalsMap = {};
    for (const g of appr.goals || []) {
      this.selfGoalsMap[g.id] = {
        self_achieved_value: g.self_achieved_value || '',
        self_comments: g.self_comments || '',
      };
    }
    this.selfSummaryComments = appr.self_summary_comments || '';
  }

  get draftWeightageSum(): number {
    return this.draftGoals.reduce((acc, g) => acc + Number(g.weightage || 0), 0);
  }

  get isDraftValid(): boolean {
    const minReq = this.selectedAppraisal?.min_goals_required || 10;
    return (
      this.draftGoals.length >= minReq &&
      Math.abs(this.draftWeightageSum - 100) < 0.01 &&
      this.draftGoals.every((g) => g.title?.trim() && g.target_value?.toString().trim() && Number(g.weightage) > 0)
    );
  }

  loadTemplate(): void {
    if (!this.selectedAppraisal || this.saving) return;
    this.saving = true;
    this.aprSvc.applyTemplate(this.selectedAppraisal.id, this.selectedTemplateId).subscribe({
      next: (res) => {
        this.saving = false;
        this.toast.success(res?.detail || 'Goal template loaded.');
        this.loadData(this.selectedAppraisal.id);
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to apply template.');
        this.cdr.detectChanges();
      },
    });
  }

  addGoalRow(): void {
    this.draftGoals.push({
      id: null,
      order_index: this.draftGoals.length + 1,
      category: 'Core KPI',
      title: '',
      description: '',
      target_value: '',
      unit: '%',
      weightage: 10,
    });
  }

  removeGoalRow(idx: number): void {
    this.draftGoals.splice(idx, 1);
  }

  saveDraft(): void {
    if (!this.selectedAppraisal || this.saving) return;
    this.saving = true;
    this.aprSvc.saveDraftGoals(this.selectedAppraisal.id, this.draftGoals).subscribe({
      next: (res) => {
        this.saving = false;
        this.toast.success(res?.detail || 'Draft goals saved.');
        this.loadData(this.selectedAppraisal.id);
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Check goal fields and try again.');
        this.cdr.detectChanges();
      },
    });
  }

  saveAndSubmitGoals(): void {
    if (!this.selectedAppraisal || this.saving) return;
    this.saving = true;
    this.aprSvc.saveDraftGoals(this.selectedAppraisal.id, this.draftGoals).subscribe({
      next: () => {
        this.aprSvc.submitGoals(this.selectedAppraisal.id).subscribe({
          next: (res) => {
            this.saving = false;
            this.toast.success(res?.detail || 'Goals submitted for manager approval.');
            this.loadData(this.selectedAppraisal.id);
          },
          error: (err) => {
            this.saving = false;
            this.toast.error(err?.error?.detail || 'Goals must be at least 10 and sum to 100%.');
            this.cdr.detectChanges();
          },
        });
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to save draft goals.');
        this.cdr.detectChanges();
      },
    });
  }

  submitSelfReview(): void {
    if (!this.selectedAppraisal || this.saving) return;
    const goalsPayload = (this.selectedAppraisal.goals || []).map((g: any) => ({
      id: g.id,
      self_achieved_value: this.selfGoalsMap[g.id]?.self_achieved_value || '',
      self_comments: this.selfGoalsMap[g.id]?.self_comments || '',
    }));
    const missing = goalsPayload.find((gp: any) => !gp.self_achieved_value.trim());
    if (missing) {
      this.toast.error('Please enter Achieved Value for all goals before submitting mandatory self-review.');
      return;
    }
    this.saving = true;
    this.aprSvc
      .submitSelfReview(this.selectedAppraisal.id, {
        goals: goalsPayload,
        self_summary_comments: this.selfSummaryComments,
      })
      .subscribe({
        next: (res) => {
          this.saving = false;
          this.toast.success(res?.detail || 'Mandatory self-review submitted to Reporting Manager.');
          this.loadData(this.selectedAppraisal.id);
        },
        error: (err) => {
          this.saving = false;
          this.toast.error(err?.error?.detail || 'Failed to submit self-review.');
          this.cdr.detectChanges();
        },
      });
  }

  stepClass(step: number): string {
    const order: Record<string, number> = {
      GOAL_DRAFTING: 1,
      GOAL_APPROVAL_PENDING: 2,
      SELF_REVIEW_PENDING: 3,
      PENDING_RM_REVIEW: 4,
      PENDING_AM_REVIEW: 5,
      COMPLETED: 6,
    };
    const curr = order[this.selectedAppraisal?.status] || 1;
    if (this.selectedAppraisal?.status === 'COMPLETED') return 'done';
    if (step < curr) return 'done';
    if (step === curr) return 'active';
    return '';
  }
}
