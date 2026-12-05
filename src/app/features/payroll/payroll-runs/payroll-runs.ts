import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PayrollService } from '../../../services/payroll.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-payroll-runs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payroll-runs.html',
  styleUrls: ['../payroll-shared.scss'],
})
export class PayrollRunsComponent implements OnInit {
  loading = true;
  processing = false;
  downloadingPayout = false;
  runs: any[] = [];
  selectedRun: any = null;
  payslips: any[] = [];
  assetRecoveries: any[] = [];
  salariedEmployees: any[] = [];

  selectedYear: number;
  selectedMonth: number;
  months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  // Generate / Refresh Selective Modal
  showGenerateModal = false;
  genMode: 'all' | 'selected' = 'all';
  overwritePaid = false;
  empSearch = '';
  selectedEmpIds = new Set<number>();

  // Adjust Payslip Modal
  editingSlip: any = null;
  slipForm: any = {};

  constructor(
    private payrollService: PayrollService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    const now = new Date();
    if (now.getMonth() === 0) {
      this.selectedYear = now.getFullYear() - 1;
      this.selectedMonth = 12;
    } else {
      this.selectedYear = now.getFullYear();
      this.selectedMonth = now.getMonth();
    }
  }

  ngOnInit(): void {
    if (!this.hasManagementRole()) {
      this.toast.error('Payroll Runs are restricted to Management role only.');
      this.router.navigate(['/dashboard/payroll/my-payslips']);
      return;
    }
    this.loadSalariedEmployees();
    this.loadRuns();
  }

  hasManagementRole(): boolean {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const tokens: string[] = [];
      for (const r of user?.roles || []) {
        if (typeof r === 'string') tokens.push(r);
        else if (r) {
          if (r.name) tokens.push(String(r.name));
          if (r.code) tokens.push(String(r.code));
        }
      }
      return tokens.some((t) => t.trim().toLowerCase().replace(/_/g, ' ') === 'management');
    } catch {
      return false;
    }
  }

  loadSalariedEmployees(): void {
    this.payrollService.getSalaries().subscribe({
      next: (res) => {
        const all = res?.data || [];
        this.salariedEmployees = all.filter((r: any) => !!r.current_structure);
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  loadRuns(selectRunId?: number): void {
    this.loading = true;
    this.cdr.detectChanges();
    this.payrollService.getRuns().subscribe({
      next: (res) => {
        this.runs = res?.data || [];
        this.loading = false;
        const targetId = selectRunId || this.selectedRun?.id || this.runs[0]?.id;
        if (targetId) {
          this.selectRun(targetId);
        } else {
          this.selectedRun = null;
          this.payslips = [];
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load payroll runs.');
        this.cdr.detectChanges();
      },
    });
  }

  selectRun(runId: number): void {
    this.payrollService.getRunDetail(runId).subscribe({
      next: (res) => {
        this.selectedRun = res?.run;
        this.payslips = res?.payslips || [];
        this.assetRecoveries = res?.asset_recoveries || [];
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Failed to load run details.');
      },
    });
  }

  openGenerateModal(mode: 'all' | 'selected' = 'all', prefillSelectedRun = false): void {
    if (prefillSelectedRun && this.selectedRun) {
      this.selectedYear = this.selectedRun.year;
      this.selectedMonth = this.selectedRun.month;
    }
    this.genMode = mode;
    this.overwritePaid = false;
    this.empSearch = '';
    if (mode === 'all') {
      this.selectedEmpIds.clear();
    }
    if (!this.salariedEmployees.length) {
      this.loadSalariedEmployees();
    }
    this.showGenerateModal = true;
    this.cdr.detectChanges();
  }

  closeGenerateModal(): void {
    this.showGenerateModal = false;
    this.cdr.detectChanges();
  }

  get existingRunForPicker(): any {
    return this.runs.find(
      (r) => Number(r.year) === Number(this.selectedYear) && Number(r.month) === Number(this.selectedMonth)
    );
  }

  get filteredSalariedEmployees(): any[] {
    const q = this.empSearch.trim().toLowerCase();
    if (!q) return this.salariedEmployees;
    return this.salariedEmployees.filter(
      (e) =>
        e.emp_id?.toLowerCase().includes(q) ||
        e.name?.toLowerCase().includes(q) ||
        e.department?.toLowerCase().includes(q)
    );
  }

  isEmpInSelectedRun(empId: number): boolean {
    if (
      !this.selectedRun ||
      Number(this.selectedRun.year) !== Number(this.selectedYear) ||
      Number(this.selectedRun.month) !== Number(this.selectedMonth)
    ) {
      return false;
    }
    return this.payslips.some((p) => p.employee === empId);
  }

  toggleEmpSelection(empId: number): void {
    if (this.selectedEmpIds.has(empId)) {
      this.selectedEmpIds.delete(empId);
    } else {
      this.selectedEmpIds.add(empId);
    }
    this.cdr.detectChanges();
  }

  selectAllFiltered(): void {
    for (const e of this.filteredSalariedEmployees) {
      this.selectedEmpIds.add(e.employee_id);
    }
    this.cdr.detectChanges();
  }

  clearSelection(): void {
    this.selectedEmpIds.clear();
    this.cdr.detectChanges();
  }

  submitGenerate(): void {
    if (this.genMode === 'selected' && this.selectedEmpIds.size === 0) {
      this.toast.error('Please select at least one employee.');
      return;
    }
    this.processing = true;
    this.cdr.detectChanges();
    const options: any = {
      allow_refresh_existing: true,
      overwrite_paid: this.overwritePaid,
    };
    if (this.genMode === 'selected') {
      options.employee_ids = Array.from(this.selectedEmpIds);
    }

    this.payrollService
      .generateRun(Number(this.selectedYear), Number(this.selectedMonth), options)
      .subscribe({
        next: (res) => {
          this.processing = false;
          this.showGenerateModal = false;
          this.toast.success(res?.detail || 'Payroll generated/refreshed.');
          this.loadRuns(res?.data?.id);
        },
        error: (err) => {
          this.processing = false;
          this.toast.error(err?.error?.detail || 'Unable to generate payroll.');
          this.cdr.detectChanges();
        },
      });
  }

  refreshSinglePayslip(slip: any): void {
    if (!this.selectedRun) return;
    if (
      this.selectedRun.status !== 'DRAFT' &&
      !confirm(
        `Refreshing ${slip.employee_name_snapshot}'s payslip will reopen ${this.monthLabel(this.selectedRun.month)} ${this.selectedRun.year} to DRAFT so you can re-lock and publish. Continue?`
      )
    ) {
      return;
    }
    this.processing = true;
    this.cdr.detectChanges();
    this.payrollService
      .generateRun(this.selectedRun.year, this.selectedRun.month, {
        employee_ids: [slip.employee],
        allow_refresh_existing: true,
        overwrite_paid: true,
      })
      .subscribe({
        next: (res) => {
          this.processing = false;
          this.toast.success(res?.detail || `Refreshed payslip for ${slip.employee_name_snapshot}.`);
          this.loadRuns(res?.data?.id || this.selectedRun.id);
        },
        error: (err) => {
          this.processing = false;
          this.toast.error(err?.error?.detail || 'Failed to refresh payslip.');
          this.cdr.detectChanges();
        },
      });
  }

  reopenSelectedRun(): void {
    if (
      !this.selectedRun ||
      !confirm('Reopen this payroll run to DRAFT to add employees, refresh calculations, or adjust payslips?')
    ) {
      return;
    }
    this.processing = true;
    this.payrollService.reopenRun(this.selectedRun.id).subscribe({
      next: (res) => {
        this.processing = false;
        this.toast.success(res?.detail || 'Payroll reopened to DRAFT.');
        this.loadRuns(this.selectedRun.id);
      },
      error: (err) => {
        this.processing = false;
        this.toast.error(err?.error?.detail || 'Failed to reopen payroll.');
        this.cdr.detectChanges();
      },
    });
  }

  lockSelectedRun(): void {
    if (!this.selectedRun || !confirm('Lock this payroll run? Pending EMI balances will be deducted and components frozen.')) return;
    this.processing = true;
    this.payrollService.lockRun(this.selectedRun.id).subscribe({
      next: (res) => {
        this.processing = false;
        this.toast.success(res?.detail || 'Payroll locked.');
        this.loadRuns(this.selectedRun.id);
      },
      error: (err) => {
        this.processing = false;
        this.toast.error(err?.error?.detail || 'Failed to lock payroll.');
        this.cdr.detectChanges();
      },
    });
  }

  publishSelectedRun(): void {
    if (!this.selectedRun || !confirm('Publish payslips so employees can download them from My Payslips?')) return;
    this.processing = true;
    this.payrollService.publishRun(this.selectedRun.id).subscribe({
      next: (res) => {
        this.processing = false;
        this.toast.success(res?.detail || 'Payslips published.');
        this.loadRuns(this.selectedRun.id);
      },
      error: (err) => {
        this.processing = false;
        this.toast.error(err?.error?.detail || 'Failed to publish payroll.');
        this.cdr.detectChanges();
      },
    });
  }

  downloadBankSheet(fmt: 'xlsx' | 'csv'): void {
    if (!this.selectedRun) return;
    this.payrollService.downloadBankExport(this.selectedRun.id, fmt).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bank_transfer_${this.selectedRun.year}_${String(this.selectedRun.month).padStart(2, '0')}.${fmt}`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.toast.error('Failed to download bank export.'),
    });
  }

  downloadPdf(slip: any): void {
    this.payrollService.downloadPayslipPdf(slip.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${slip.payslip_number}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.toast.error('Failed to download payslip PDF.'),
    });
  }

  openAdjust(slip: any): void {
    this.editingSlip = slip;
    this.slipForm = {
      bonus_or_incentive: slip.bonus_or_incentive || 0,
      reimbursements: slip.reimbursements || 0,
      arrears: slip.arrears || 0,
      asset_recovery_deduction: slip.asset_recovery_deduction || 0,
      other_deduction: slip.other_deduction || 0,
      other_deduction_notes: slip.other_deduction_notes || '',
      payment_status: slip.payment_status || 'PENDING',
      payment_reference: slip.payment_reference || '',
    };
    this.cdr.detectChanges();
  }

  saveAdjustment(): void {
    if (!this.editingSlip) return;
    this.processing = true;
    this.payrollService.adjustPayslip(this.editingSlip.id, this.slipForm).subscribe({
      next: () => {
        this.processing = false;
        this.editingSlip = null;
        this.toast.success('Payslip updated.');
        this.loadRuns(this.selectedRun.id);
      },
      error: (err) => {
        this.processing = false;
        this.toast.error(err?.error?.detail || 'Update failed.');
        this.cdr.detectChanges();
      },
    });
  }

  downloadPayoutSheet(): void {
    const y = Number(this.selectedYear);
    const m = Number(this.selectedMonth);
    this.downloadingPayout = true;
    this.cdr.detectChanges();
    this.payrollService.downloadPayoutSheet(y, m).subscribe({
      next: (blob) => {
        this.downloadingPayout = false;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pre_payroll_payout_${y}_${String(m).padStart(2, '0')}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.toast.success('Pre-Payroll Payout Excel downloaded.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.downloadingPayout = false;
        this.toast.error(err?.error?.detail || 'Failed to download Payout Excel.');
        this.cdr.detectChanges();
      },
    });
  }

  monthLabel(m: number): string {
    return this.months.find((x) => x.value === m)?.label || String(m);
  }
}
