import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ExitManagementService } from '../../../services/exit-management.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-exit-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './exit-approvals.html',
  styleUrls: ['../exit-management-shared.scss'],
})
export class ExitApprovalsComponent implements OnInit {
  activeTab: 'rm' | 'am' | 'notice' = 'rm';
  loading = true;
  items: any[] = [];
  summary: any = {};
  searchQuery = '';

  // Stage 1 RM Review modal
  rmModalItem: any = null;
  rmDecision: 'APPROVE_WITH_NOTICE' | 'APPROVE_WITHOUT_NOTICE' | 'REJECT' = 'APPROVE_WITH_NOTICE';
  rmNoticeDays = 30;
  rmRecommendedLwd = '';
  rmComments = '';
  savingRm = false;

  // Stage 2 AM Final Call modal
  amModalItem: any = null;
  amDecision: 'APPROVE' | 'REJECT' = 'APPROVE';
  finalNoticeServed = true;
  finalNoticeDays = 30;
  finalLwd = '';
  noticeBuyoutApplicable = false;
  amComments = '';
  savingAm = false;

  constructor(
    private exitSvc: ExitManagementService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading = true;
    this.exitSvc.getResignations({ scope: 'approvals', q: this.searchQuery }).subscribe({
      next: (res) => {
        this.loading = false;
        this.items = res?.results || [];
        this.summary = res?.summary || {};
        // Auto-pick whichever queue has actionable items
        if (this.rmPendingItems.length === 0 && this.amPendingItems.length > 0 && this.activeTab === 'rm') {
          this.activeTab = 'am';
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  get rmPendingItems(): any[] {
    return this.items.filter((i) => i.status === 'PENDING_RM' && i.can_rm_review);
  }

  get amPendingItems(): any[] {
    return this.items.filter((i) => i.status === 'PENDING_AM' && i.can_am_review);
  }

  get teamNoticeItems(): any[] {
    return this.items.filter((i) => !['PENDING_RM', 'PENDING_AM'].includes(i.status));
  }

  openRmModal(item: any): void {
    this.rmModalItem = item;
    this.rmDecision = 'APPROVE_WITH_NOTICE';
    this.rmNoticeDays = 30;
    this.rmRecommendedLwd = this.addDaysIso(item.resignation_date, 30);
    this.rmComments = '';
  }

  onRmDecisionChange(): void {
    if (!this.rmModalItem) return;
    if (this.rmDecision === 'APPROVE_WITH_NOTICE') {
      this.rmNoticeDays = this.rmNoticeDays || 30;
      this.rmRecommendedLwd = this.addDaysIso(this.rmModalItem.resignation_date, this.rmNoticeDays);
    } else if (this.rmDecision === 'APPROVE_WITHOUT_NOTICE') {
      this.rmNoticeDays = 0;
      this.rmRecommendedLwd = new Date().toISOString().slice(0, 10);
    }
  }

  onRmNoticeDaysChange(): void {
    if (this.rmModalItem && this.rmNoticeDays > 0) {
      this.rmRecommendedLwd = this.addDaysIso(this.rmModalItem.resignation_date, Number(this.rmNoticeDays));
    }
  }

  submitRmReview(): void {
    if (!this.rmModalItem || this.savingRm) return;
    if (!this.rmComments.trim()) {
      this.toast.error('Please enter Reporting Manager comments.');
      return;
    }
    this.savingRm = true;
    this.exitSvc
      .rmReviewResignation(this.rmModalItem.id, {
        rm_decision: this.rmDecision,
        rm_notice_period_days: this.rmDecision === 'APPROVE_WITH_NOTICE' ? Number(this.rmNoticeDays || 30) : 0,
        rm_recommended_lwd: this.rmRecommendedLwd || null,
        rm_comments: this.rmComments.trim(),
      })
      .subscribe({
        next: (res) => {
          this.savingRm = false;
          this.rmModalItem = null;
          this.toast.success(res?.detail || 'Stage 1 review saved.');
          this.loadRequests();
        },
        error: (err) => {
          this.savingRm = false;
          this.toast.error(err?.error?.detail || 'Failed to save review.');
          this.cdr.detectChanges();
        },
      });
  }

  openAmModal(item: any): void {
    this.amModalItem = item;
    this.amDecision = 'APPROVE';
    this.finalNoticeServed = item.rm_decision !== 'APPROVE_WITHOUT_NOTICE';
    this.finalNoticeDays = item.rm_notice_period_days ?? (this.finalNoticeServed ? 30 : 0);
    this.finalLwd = item.rm_recommended_lwd || this.addDaysIso(item.resignation_date, this.finalNoticeDays);
    this.noticeBuyoutApplicable = false;
    this.amComments = '';
  }

  onFinalNoticeToggle(): void {
    if (!this.amModalItem) return;
    if (this.finalNoticeServed) {
      this.finalNoticeDays = this.finalNoticeDays || 30;
      this.finalLwd = this.addDaysIso(this.amModalItem.resignation_date, Number(this.finalNoticeDays));
    } else {
      this.finalNoticeDays = 0;
      this.finalLwd = new Date().toISOString().slice(0, 10);
    }
  }

  submitAmDecision(): void {
    if (!this.amModalItem || this.savingAm) return;
    if (!this.amComments.trim()) {
      this.toast.error('Please enter Appraisal Manager final comments.');
      return;
    }
    this.savingAm = true;
    this.exitSvc
      .amFinalDecision(this.amModalItem.id, {
        am_decision: this.amDecision,
        final_notice_served: this.finalNoticeServed,
        final_notice_period_days: this.finalNoticeServed ? Number(this.finalNoticeDays || 30) : 0,
        final_last_working_day: this.finalLwd || null,
        notice_buyout_applicable: this.noticeBuyoutApplicable,
        am_comments: this.amComments.trim(),
      })
      .subscribe({
        next: (res) => {
          this.savingAm = false;
          this.amModalItem = null;
          this.toast.success(res?.detail || 'Final decision recorded.');
          this.loadRequests();
        },
        error: (err) => {
          this.savingAm = false;
          this.toast.error(err?.error?.detail || 'Failed to save final call.');
          this.cdr.detectChanges();
        },
      });
  }

  private addDaysIso(baseDateStr: string, days: number): string {
    const dt = baseDateStr ? new Date(baseDateStr + 'T00:00:00') : new Date();
    dt.setDate(dt.getDate() + Math.max(0, days));
    return dt.toISOString().slice(0, 10);
  }
}
