import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AppraisalService } from '../../../services/appraisal.service';
import { ToastService } from '../../../services/toast.service';

type ReviewTab = 'GOAL_APPROVALS' | 'RM_REVIEWS' | 'AM_FINAL_CALL' | 'ALL_TEAM';

@Component({
  selector: 'app-appraisal-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './appraisal-reviews.html',
  styleUrls: ['../appraisal-shared.scss'],
})
export class AppraisalReviewsComponent implements OnInit {
  loading = true;
  drawerLoading = false;
  submitting = false;

  activeTab: ReviewTab = 'RM_REVIEWS';
  cycles: any[] = [];
  records: any[] = [];
  summary: any = {
    total: 0,
    goal_drafting: 0,
    goal_approval_pending: 0,
    self_review_pending: 0,
    pending_rm_review: 0,
    pending_am_review: 0,
    completed: 0,
    avg_am_rating: null,
  };

  filterCycleId: string = 'all';
  filterStatus: string = 'all';
  searchQuery = '';

  selectedDetail: any = null;

  // Goal Approval Form
  goalRemarks = '';

  // RM Review Form
  rmGoalInputs: Record<number, { rm_achieved_value: string; rm_rating: number; rm_comments: string }> = {};
  rmForm = {
    rm_recommendation_type: 'SALARY_INCREMENT',
    rm_recommended_hike_percent: '',
    rm_recommended_bonus: '',
    rm_recommended_designation: '',
    rm_summary_comments: '',
  };

  // AM Finalize Form
  amGoalInputs: Record<number, { am_rating: number; am_comments: string }> = {};
  amForm = {
    final_decision_type: 'SALARY_INCREMENT',
    final_hike_percent: '',
    final_new_monthly_salary: '',
    final_bonus_amount: '',
    final_new_designation: '',
    effective_from: '',
    am_summary_comments: '',
    apply_to_payroll: false,
  };

  readonly recommendationOptions = [
    { value: 'SALARY_INCREMENT', label: 'Salary Increment' },
    { value: 'PROMOTION', label: 'Promotion + Salary Revision' },
    { value: 'BONUS_ONE_TIME', label: 'One-Time Performance Bonus' },
    { value: 'CONFIRMATION', label: 'Role Confirmation / Probation Clear' },
    { value: 'RETAIN_NO_CHANGE', label: 'Retain / No Revision' },
    { value: 'PIP_TRAINING', label: 'Performance Improvement Plan (PIP)' },
    { value: 'DEFER_REVIEW', label: 'Defer Decision' },
  ];

  readonly statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'GOAL_DRAFTING', label: 'Goal Drafting' },
    { value: 'GOAL_APPROVAL_PENDING', label: 'Goal Approval Pending' },
    { value: 'SELF_REVIEW_PENDING', label: 'Self-Review Pending' },
    { value: 'PENDING_RM_REVIEW', label: 'Pending Reporting Manager' },
    { value: 'PENDING_AM_REVIEW', label: 'Pending Appraisal Manager' },
    { value: 'COMPLETED', label: 'Completed' },
  ];

  constructor(
    private aprSvc: AppraisalService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCycles();
    this.loadRecords();
  }

  loadCycles(): void {
    this.aprSvc.getCycles().subscribe({
      next: (res) => {
        this.cycles = res || [];
        this.cdr.detectChanges();
      },
    });
  }

  loadRecords(): void {
    this.loading = true;
    const filters: any = { scope: 'team' };
    if (this.filterCycleId !== 'all') filters.cycle_id = this.filterCycleId;
    if (this.searchQuery.trim()) filters.q = this.searchQuery.trim();
    if (this.activeTab === 'ALL_TEAM' && this.filterStatus !== 'all') {
      filters.status = this.filterStatus;
    }

    this.aprSvc.getRecords(filters).subscribe({
      next: (res) => {
        this.loading = false;
        this.records = res?.results || [];
        if (res?.summary) {
          this.summary = res.summary;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load team appraisals.');
        this.cdr.detectChanges();
      },
    });
  }

  setTab(tab: ReviewTab): void {
    this.activeTab = tab;
    if (tab === 'ALL_TEAM') {
      this.loadRecords();
    }
  }

  get filteredTabRecords(): any[] {
    if (this.activeTab === 'GOAL_APPROVALS') {
      return this.records.filter((r) => r.status === 'GOAL_APPROVAL_PENDING');
    }
    if (this.activeTab === 'RM_REVIEWS') {
      return this.records.filter((r) => r.status === 'PENDING_RM_REVIEW');
    }
    if (this.activeTab === 'AM_FINAL_CALL') {
      return this.records.filter((r) => r.status === 'PENDING_AM_REVIEW');
    }
    if (this.filterStatus !== 'all') {
      return this.records.filter((r) => r.status === this.filterStatus);
    }
    return this.records;
  }

  openWorkbench(row: any): void {
    this.drawerLoading = true;
    this.selectedDetail = { id: row.id, employee_name: row.employee_name, emp_id: row.emp_id };
    this.aprSvc.getRecordDetail(row.id).subscribe({
      next: (res) => {
        this.drawerLoading = false;
        const appr = res?.appraisal;
        this.selectedDetail = appr;
        this.initDrawerForms(appr);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.drawerLoading = false;
        this.selectedDetail = null;
        this.toast.error(err?.error?.detail || 'Could not load appraisal details.');
        this.cdr.detectChanges();
      },
    });
  }

  closeWorkbench(): void {
    this.selectedDetail = null;
  }

  private initDrawerForms(appr: any): void {
    if (!appr) return;
    this.goalRemarks = appr.goal_review_remarks || '';

    this.rmGoalInputs = {};
    this.amGoalInputs = {};
    for (const g of appr.goals || []) {
      this.rmGoalInputs[g.id] = {
        rm_achieved_value: g.rm_achieved_value || g.self_achieved_value || '',
        rm_rating: g.rm_rating !== null && g.rm_rating !== undefined ? Number(g.rm_rating) : 4,
        rm_comments: g.rm_comments || '',
      };
      this.amGoalInputs[g.id] = {
        am_rating:
          g.am_rating !== null && g.am_rating !== undefined
            ? Number(g.am_rating)
            : g.rm_rating !== null && g.rm_rating !== undefined
              ? Number(g.rm_rating)
              : 4,
        am_comments: g.am_comments || '',
      };
    }

    this.rmForm = {
      rm_recommendation_type: appr.rm_recommendation_type || 'SALARY_INCREMENT',
      rm_recommended_hike_percent: appr.rm_recommended_hike_percent ?? '',
      rm_recommended_bonus: appr.rm_recommended_bonus ?? '',
      rm_recommended_designation: appr.rm_recommended_designation || '',
      rm_summary_comments: appr.rm_summary_comments || '',
    };

    this.amForm = {
      final_decision_type: appr.final_decision_type || appr.rm_recommendation_type || 'SALARY_INCREMENT',
      final_hike_percent: appr.final_hike_percent ?? appr.rm_recommended_hike_percent ?? '',
      final_new_monthly_salary: appr.final_new_monthly_salary ?? '',
      final_bonus_amount: appr.final_bonus_amount ?? appr.rm_recommended_bonus ?? '',
      final_new_designation: appr.final_new_designation || appr.rm_recommended_designation || '',
      effective_from: appr.effective_from || new Date().toISOString().slice(0, 10),
      am_summary_comments: appr.am_summary_comments || '',
      apply_to_payroll: false, // Strictly optional & unchecked by default
    };
  }

  get liveRmWeightedScore(): number {
    const goals = this.selectedDetail?.goals || [];
    let total = 0;
    for (const g of goals) {
      const w = Number(g.weightage || 0);
      const r = Number(this.rmGoalInputs[g.id]?.rm_rating || 0);
      total += (w / 100) * r;
    }
    return Math.round(total * 100) / 100;
  }

  get liveAmWeightedScore(): number {
    const goals = this.selectedDetail?.goals || [];
    let total = 0;
    for (const g of goals) {
      const w = Number(g.weightage || 0);
      const r = Number(this.amGoalInputs[g.id]?.am_rating || 0);
      total += (w / 100) * r;
    }
    return Math.round(total * 100) / 100;
  }

  bandForScore(score: number): string {
    if (score >= 4.5) return 'Outstanding';
    if (score >= 3.75) return 'Exceeds Expectations';
    if (score >= 2.75) return 'Meets Expectations';
    if (score >= 1.75) return 'Needs Improvement';
    return 'Unsatisfactory';
  }

  copyRmRatingsToAm(): void {
    for (const g of this.selectedDetail?.goals || []) {
      if (this.amGoalInputs[g.id] && g.rm_rating !== null && g.rm_rating !== undefined) {
        this.amGoalInputs[g.id].am_rating = Number(g.rm_rating);
      }
    }
  }

  calculateNewSalaryFromHike(): void {
    const base = Number(this.selectedDetail?.current_monthly_salary || 0);
    const pct = Number(this.amForm.final_hike_percent || 0);
    if (!base) {
      this.toast.error('No active payroll salary structure found for auto-calculation.');
      return;
    }
    const next = Math.round(base * (1 + pct / 100) * 100) / 100;
    this.amForm.final_new_monthly_salary = String(next);
  }

  handleGoalApproval(action: 'APPROVE' | 'SEND_BACK'): void {
    if (!this.selectedDetail) return;
    if (action === 'SEND_BACK' && !this.goalRemarks.trim()) {
      this.toast.error('Please enter remarks when sending goals back for edits.');
      return;
    }
    this.submitting = true;
    this.aprSvc.approveGoals(this.selectedDetail.id, action, this.goalRemarks).subscribe({
      next: (res) => {
        this.submitting = false;
        this.toast.success(res?.detail || 'Goal status updated.');
        this.selectedDetail = res?.appraisal;
        this.initDrawerForms(this.selectedDetail);
        this.loadRecords();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.submitting = false;
        this.toast.error(err?.error?.detail || 'Failed to update goal approval.');
        this.cdr.detectChanges();
      },
    });
  }

  submitRmReview(): void {
    if (!this.selectedDetail) return;
    const goals = (this.selectedDetail.goals || []).map((g: any) => ({
      id: g.id,
      rm_achieved_value: this.rmGoalInputs[g.id]?.rm_achieved_value || '',
      rm_rating: Number(this.rmGoalInputs[g.id]?.rm_rating || 0),
      rm_comments: this.rmGoalInputs[g.id]?.rm_comments || '',
    }));

    for (const item of goals) {
      if (isNaN(item.rm_rating) || item.rm_rating < 1 || item.rm_rating > 5) {
        this.toast.error('Every goal rating must be between 1.0 and 5.0.');
        return;
      }
    }

    this.submitting = true;
    const payload: any = {
      goals,
      rm_recommendation_type: this.rmForm.rm_recommendation_type,
      rm_recommended_hike_percent:
        this.rmForm.rm_recommended_hike_percent !== '' ? Number(this.rmForm.rm_recommended_hike_percent) : null,
      rm_recommended_bonus:
        this.rmForm.rm_recommended_bonus !== '' ? Number(this.rmForm.rm_recommended_bonus) : null,
      rm_recommended_designation: this.rmForm.rm_recommended_designation,
      rm_summary_comments: this.rmForm.rm_summary_comments,
    };

    this.aprSvc.submitRmReview(this.selectedDetail.id, payload).subscribe({
      next: (res) => {
        this.submitting = false;
        this.toast.success(res?.detail || 'Reporting Manager review submitted.');
        this.selectedDetail = res?.appraisal;
        this.initDrawerForms(this.selectedDetail);
        this.loadRecords();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.submitting = false;
        this.toast.error(err?.error?.detail || 'Failed to submit Reporting Manager review.');
        this.cdr.detectChanges();
      },
    });
  }

  submitAmFinalize(): void {
    if (!this.selectedDetail) return;
    const goals = (this.selectedDetail.goals || []).map((g: any) => ({
      id: g.id,
      am_rating: Number(this.amGoalInputs[g.id]?.am_rating || 0),
      am_comments: this.amGoalInputs[g.id]?.am_comments || '',
    }));

    for (const item of goals) {
      if (isNaN(item.am_rating) || item.am_rating < 1 || item.am_rating > 5) {
        this.toast.error('Every goal AM rating must be between 1.0 and 5.0.');
        return;
      }
    }

    this.submitting = true;
    const payload: any = {
      goals,
      final_decision_type: this.amForm.final_decision_type,
      final_hike_percent: this.amForm.final_hike_percent !== '' ? Number(this.amForm.final_hike_percent) : null,
      final_new_monthly_salary:
        this.amForm.final_new_monthly_salary !== '' ? Number(this.amForm.final_new_monthly_salary) : null,
      final_bonus_amount: this.amForm.final_bonus_amount !== '' ? Number(this.amForm.final_bonus_amount) : null,
      final_new_designation: this.amForm.final_new_designation,
      effective_from: this.amForm.effective_from || null,
      am_summary_comments: this.amForm.am_summary_comments,
      apply_to_payroll: Boolean(this.amForm.apply_to_payroll),
    };

    this.aprSvc.submitAmFinalize(this.selectedDetail.id, payload).subscribe({
      next: (res) => {
        this.submitting = false;
        this.toast.success(res?.detail || 'Appraisal finalized successfully.');
        this.selectedDetail = res?.appraisal;
        this.initDrawerForms(this.selectedDetail);
        this.loadRecords();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.submitting = false;
        this.toast.error(err?.error?.detail || 'Failed to finalize appraisal.');
        this.cdr.detectChanges();
      },
    });
  }

  statusBadgeClass(status: string): string {
    switch (status) {
      case 'COMPLETED':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'PENDING_AM_REVIEW':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'PENDING_RM_REVIEW':
        return 'bg-info-subtle text-info border border-info-subtle';
      case 'SELF_REVIEW_PENDING':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'GOAL_APPROVAL_PENDING':
        return 'bg-secondary-subtle text-dark border';
      default:
        return 'bg-light text-secondary border';
    }
  }
}
