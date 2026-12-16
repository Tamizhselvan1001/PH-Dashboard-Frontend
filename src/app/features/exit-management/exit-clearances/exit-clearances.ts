import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ExitManagementService } from '../../../services/exit-management.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-exit-clearances',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './exit-clearances.html',
  styleUrls: ['../exit-management-shared.scss'],
})
export class ExitClearancesComponent implements OnInit {
  loading = true;
  summary: any = {};
  cases: any[] = [];
  filterStatus = '';
  searchQuery = '';

  // Slide-over workbench drawer
  selectedExit: any = null;
  detailLoading = false;
  drawerTab: 'overview' | 'assets' | 'fnf' | 'clearances' = 'overview';

  // Per-row edit maps
  assetEditMap: Record<number, { status: string; returned_condition: string; recovery_amount: number; notes: string }> = {};
  clearanceRemarksMap: Record<number, string> = {};

  // F&F Form
  fnfForm: any = {};
  savingFnf = false;

  // Complete Exit form
  completionRemarks = '';
  closeRecoveredLoans = true;
  completing = false;

  constructor(
    private exitSvc: ExitManagementService,
    private toast: ToastService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCases();
    const idParam = this.route.snapshot.queryParamMap.get('id');
    if (idParam && Number(idParam)) {
      this.openWorkbench({ id: Number(idParam) });
    }
  }

  loadCases(): void {
    this.loading = true;
    this.exitSvc
      .getResignations({
        scope: 'clearances',
        status: this.filterStatus,
        q: this.searchQuery,
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.summary = res?.summary || {};
          this.cases = res?.results || [];
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  openWorkbench(item: any): void {
    this.detailLoading = true;
    this.drawerTab = 'overview';
    this.selectedExit = { id: item.id, exit_code: item.exit_code, employee_name: item.employee_name };
    this.exitSvc.getResignationDetail(item.id).subscribe({
      next: (res) => {
        this.detailLoading = false;
        this.applyDetail(res?.resignation || null);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.detailLoading = false;
        this.toast.error(err?.error?.detail || 'Failed to load exit workbench.');
        this.cdr.detectChanges();
      },
    });
  }

  private applyDetail(resig: any): void {
    this.selectedExit = resig;
    if (!resig) return;

    this.assetEditMap = {};
    for (const ai of resig.asset_items || []) {
      this.assetEditMap[ai.id] = {
        status: ai.status || 'PENDING',
        returned_condition: ai.returned_condition || 'GOOD',
        recovery_amount: Number(ai.recovery_amount || 0),
        notes: ai.notes || '',
      };
    }

    this.clearanceRemarksMap = {};
    for (const cl of resig.clearance_items || []) {
      this.clearanceRemarksMap[cl.id] = cl.remarks || '';
    }

    if (resig.fnf_settlement) {
      const f = resig.fnf_settlement;
      this.fnfForm = {
        pending_salary_days: Number(f.pending_salary_days || 0),
        pending_salary_amount: Number(f.pending_salary_amount || 0),
        unpaid_payslips_payable: Number(f.unpaid_payslips_payable || 0),
        leave_encashment_days: Number(f.leave_encashment_days || 0),
        leave_encashment_amount: Number(f.leave_encashment_amount || 0),
        bonus_or_reimbursements: Number(f.bonus_or_reimbursements || 0),
        loan_recovery_amount: Number(f.loan_recovery_amount || 0),
        asset_recovery_amount: Number(f.asset_recovery_amount || 0),
        notice_shortfall_recovery: Number(f.notice_shortfall_recovery || 0),
        other_deductions: Number(f.other_deductions || 0),
        other_deductions_notes: f.other_deductions_notes || '',
        status: f.status || 'DRAFT',
        payment_mode: f.payment_mode || 'BANK_TRANSFER',
        payment_date: f.payment_date || '',
        payment_reference: f.payment_reference || '',
        remarks: f.remarks || '',
      };
    }
  }

  syncAssets(): void {
    if (!this.selectedExit) return;
    this.exitSvc.syncExitAssets(this.selectedExit.id).subscribe({
      next: (res) => {
        this.toast.success(res?.detail || 'Synced assigned assets.');
        this.applyDetail(res?.resignation || this.selectedExit);
        this.loadCases();
      },
      error: (err) => this.toast.error(err?.error?.detail || 'Failed to sync assets.'),
    });
  }

  saveAssetItem(ai: any): void {
    const edit = this.assetEditMap[ai.id];
    if (!edit) return;
    this.exitSvc.updateAssetClearance(ai.id, edit).subscribe({
      next: (res) => {
        this.toast.success(res?.detail || 'Asset handover updated.');
        this.applyDetail(res?.resignation || this.selectedExit);
        this.loadCases();
      },
      error: (err) => this.toast.error(err?.error?.detail || 'Failed to update asset handover.'),
    });
  }

  updateTrack(cl: any, statusVal: string): void {
    this.exitSvc
      .updateClearanceTrack(cl.id, {
        status: statusVal,
        remarks: this.clearanceRemarksMap[cl.id] || '',
      })
      .subscribe({
        next: (res) => {
          this.toast.success(res?.detail || 'Clearance updated.');
          this.applyDetail(res?.resignation || this.selectedExit);
          this.loadCases();
        },
        error: (err) => this.toast.error(err?.error?.detail || 'Cannot update clearance track.'),
      });
  }

  get liveFnfPayable(): number {
    return (
      Number(this.fnfForm.pending_salary_amount || 0) +
      Number(this.fnfForm.unpaid_payslips_payable || 0) +
      Number(this.fnfForm.leave_encashment_amount || 0) +
      Number(this.fnfForm.bonus_or_reimbursements || 0)
    );
  }

  get liveFnfDeductions(): number {
    return (
      Number(this.fnfForm.loan_recovery_amount || 0) +
      Number(this.fnfForm.asset_recovery_amount || 0) +
      Number(this.fnfForm.notice_shortfall_recovery || 0) +
      Number(this.fnfForm.other_deductions || 0)
    );
  }

  get liveFnfNet(): number {
    return this.liveFnfPayable - this.liveFnfDeductions;
  }

  saveFnf(targetStatus?: string): void {
    if (!this.selectedExit || this.savingFnf) return;
    this.savingFnf = true;
    const payload = {
      ...this.fnfForm,
      status: targetStatus || this.fnfForm.status,
      payment_date: this.fnfForm.payment_date || null,
    };
    this.exitSvc.updateFnFSettlement(this.selectedExit.id, payload).subscribe({
      next: (res) => {
        this.savingFnf = false;
        this.toast.success(res?.detail || 'F&F Settlement updated.');
        this.applyDetail(res?.resignation || this.selectedExit);
        this.loadCases();
      },
      error: (err) => {
        this.savingFnf = false;
        this.toast.error(err?.error?.detail || 'Failed to update F&F Settlement.');
        this.cdr.detectChanges();
      },
    });
  }

  finalizeExit(): void {
    if (!this.selectedExit || this.completing) return;
    this.completing = true;
    this.exitSvc
      .completeExit(this.selectedExit.id, {
        completion_remarks: this.completionRemarks.trim(),
        close_recovered_loans: this.closeRecoveredLoans,
      })
      .subscribe({
        next: (res) => {
          this.completing = false;
          this.completionRemarks = '';
          this.toast.success(res?.detail || 'Employee exit completed.');
          this.applyDetail(res?.resignation || this.selectedExit);
          this.loadCases();
        },
        error: (err) => {
          this.completing = false;
          this.toast.error(err?.error?.detail || 'Cannot complete exit yet.');
          this.cdr.detectChanges();
        },
      });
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
