import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ExitManagementService } from '../../../services/exit-management.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-my-resignation',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './my-resignation.html',
  styleUrls: ['../exit-management-shared.scss'],
})
export class MyResignationComponent implements OnInit {
  loading = true;
  submitting = false;
  withdrawing = false;

  hasEmployeeProfile = true;
  employeeInfo: any = null;
  activeResignation: any = null;
  pastResignations: any[] = [];
  pendingApprovalsCount = 0;

  reasonCategory = 'CAREER_GROWTH';
  preferredLwd = '';
  reasonDetails = '';

  showWithdrawModal = false;
  withdrawReason = '';

  readonly reasonCategories = [
    { code: 'CAREER_GROWTH', label: 'Better Career Opportunity' },
    { code: 'HIGHER_EDUCATION', label: 'Higher Education' },
    { code: 'PERSONAL_FAMILY', label: 'Personal / Family Reasons' },
    { code: 'RELOCATION', label: 'Relocation' },
    { code: 'HEALTH', label: 'Health Reasons' },
    { code: 'COMPENSATION', label: 'Compensation & Benefits' },
    { code: 'WORK_ENVIRONMENT', label: 'Work Environment / Role Fit' },
    { code: 'OTHER', label: 'Other' },
  ];

  constructor(
    private exitSvc: ExitManagementService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.exitSvc.getMyResignation().subscribe({
      next: (res) => {
        this.loading = false;
        this.hasEmployeeProfile = Boolean(res?.has_employee_profile);
        this.employeeInfo = res?.employee || null;
        this.activeResignation = res?.active_resignation || null;
        this.pastResignations = res?.past_resignations || [];
        this.pendingApprovalsCount = res?.pending_approvals_count || 0;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load exit details.');
        this.cdr.detectChanges();
      },
    });
  }

  submit(): void {
    if (!this.reasonDetails.trim()) {
      this.toast.error('Please enter your resignation reason details.');
      return;
    }
    this.submitting = true;
    this.exitSvc
      .submitResignation({
        reason_category: this.reasonCategory,
        reason_details: this.reasonDetails.trim(),
        preferred_last_working_day: this.preferredLwd || null,
      })
      .subscribe({
        next: (res) => {
          this.submitting = false;
          this.toast.success(res?.detail || 'Resignation request submitted.');
          this.reasonDetails = '';
          this.preferredLwd = '';
          this.loadData();
        },
        error: (err) => {
          this.submitting = false;
          this.toast.error(err?.error?.detail || 'Could not submit resignation request.');
          this.cdr.detectChanges();
        },
      });
  }

  confirmWithdraw(): void {
    if (!this.activeResignation || this.withdrawing) return;
    this.withdrawing = true;
    this.exitSvc
      .withdrawResignation(this.activeResignation.id, this.withdrawReason.trim())
      .subscribe({
        next: (res) => {
          this.withdrawing = false;
          this.showWithdrawModal = false;
          this.withdrawReason = '';
          this.toast.success(res?.detail || 'Resignation request withdrawn.');
          this.loadData();
        },
        error: (err) => {
          this.withdrawing = false;
          this.toast.error(err?.error?.detail || 'Failed to withdraw resignation.');
          this.cdr.detectChanges();
        },
      });
  }

  stepClass(step: number): string {
    const st = this.activeResignation?.status;
    if (!st) return '';
    if (st === 'REJECTED') {
      if (step === 1) return 'done';
      if (step === 2 && this.activeResignation.rm_decision === 'REJECT') return 'rejected';
      if (step === 3 && this.activeResignation.am_decision === 'REJECT') return 'rejected';
      if (step === 2 && this.activeResignation.rm_decision !== 'REJECT') return 'done';
      return '';
    }
    if (st === 'PENDING_RM') {
      if (step === 1) return 'done';
      if (step === 2) return 'active';
      return '';
    }
    if (st === 'PENDING_AM') {
      if (step <= 2) return 'done';
      if (step === 3) return 'active';
      return '';
    }
    if (st === 'APPROVED_IN_NOTICE') {
      if (step <= 3) return 'done';
      if (step === 4) return 'active';
      return '';
    }
    if (st === 'COMPLETED') {
      return 'done';
    }
    return '';
  }

  statusBadgeClass(status: string): string {
    switch (status) {
      case 'PENDING_RM':
      case 'PENDING_AM':
        return 'bg-warning text-dark';
      case 'APPROVED_IN_NOTICE':
        return 'bg-info text-dark';
      case 'COMPLETED':
        return 'bg-success text-white';
      case 'REJECTED':
        return 'bg-danger text-white';
      default:
        return 'bg-secondary text-white';
    }
  }
}
