import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HrApprovalsService } from '../../../services/approvals.service';
import { HrLeaveService } from '../../../services/leave.service';
import { HrWfhService } from '../../../services/wfh.service';

@Component({
  selector: 'app-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './approvals.html',
  styleUrls: ['./approvals.scss'],
})
export class ApprovalsComponent implements OnInit {
  activeTab: 'pending' | 'history' = 'pending';

  loadingPending = true;
  loadingHistory = false;
  actionLoading = false;

  errorMsg = '';
  successMsg = '';

  pendingLeaves: any[] = [];
  pendingWfh: any[] = [];
  historyItems: any[] = [];

  // History filters
  historyType: 'leave' | 'wfh' = 'leave';
  historyStatus: 'approved' | 'rejected' = 'approved';
  historyEmployee = '';

  // Action modal (optional remarks)
  showActionModal = false;
  modalCategory: 'leave' | 'wfh' = 'leave';
  modalAction: 'approve' | 'reject' = 'approve';
  modalTarget: any = null;
  modalRemarks = '';

  constructor(
    private approvalsService: HrApprovalsService,
    private leaveService: HrLeaveService,
    private wfhService: HrWfhService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadPending();
  }

  switchTab(tab: 'pending' | 'history'): void {
    this.activeTab = tab;
    if (tab === 'history' && !this.historyItems.length) {
      this.loadHistory();
    }
    this.cdr.markForCheck();
  }

  loadPending(): void {
    this.loadingPending = true;
    this.errorMsg = '';
    this.cdr.markForCheck();

    this.approvalsService.getPendingApprovals().subscribe({
      next: (res) => {
        this.pendingLeaves = res?.leaves || [];
        this.pendingWfh = res?.wfh || [];
        this.loadingPending = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.loadingPending = false;
        this.errorMsg = err?.error?.detail || 'Failed to load pending approvals.';
        this.cdr.markForCheck();
      },
    });
  }

  loadHistory(): void {
    this.loadingHistory = true;
    this.errorMsg = '';
    this.cdr.markForCheck();

    const filters: any = {
      type: this.historyType,
      status: this.historyStatus,
    };
    if (this.historyEmployee.trim()) {
      filters.employee = this.historyEmployee.trim();
    }

    this.approvalsService.getApprovalHistory(filters).subscribe({
      next: (res) => {
        this.historyItems = res?.results || [];
        this.loadingHistory = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.loadingHistory = false;
        this.errorMsg = err?.error?.detail || 'Failed to load approval history.';
        this.cdr.markForCheck();
      },
    });
  }

  openActionModal(
    category: 'leave' | 'wfh',
    action: 'approve' | 'reject',
    item: any
  ): void {
    this.modalCategory = category;
    this.modalAction = action;
    this.modalTarget = item;
    this.modalRemarks = '';
    this.showActionModal = true;
    this.cdr.markForCheck();
  }

  closeActionModal(): void {
    this.showActionModal = false;
    this.modalTarget = null;
    this.modalRemarks = '';
    this.cdr.markForCheck();
  }

  confirmAction(): void {
    if (!this.modalTarget) return;

    this.actionLoading = true;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.markForCheck();

    const id = this.modalTarget.id;
    const remarks = this.modalRemarks.trim() || undefined;
    const req$ =
      this.modalCategory === 'leave'
        ? this.leaveService.approveRejectLeave(id, this.modalAction, remarks)
        : this.wfhService.approveRejectWFH(id, this.modalAction, remarks);

    req$.subscribe({
      next: (res) => {
        this.actionLoading = false;
        this.showActionModal = false;
        this.modalTarget = null;
        this.successMsg =
          res?.detail ||
          `${this.modalCategory === 'leave' ? 'Leave' : 'WFH'} request ${this.modalAction}d successfully.`;
        this.cdr.markForCheck();
        this.loadPending();
      },
      error: (err) => {
        this.actionLoading = false;
        this.showActionModal = false;
        this.errorMsg = err?.error?.detail || 'Action failed. Please try again.';
        this.cdr.markForCheck();
      },
    });
  }
}
