import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PayrollService } from '../../../services/payroll.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-payroll-lop-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payroll-lop-approvals.html',
  styleUrls: ['../payroll-shared.scss'],
})
export class PayrollLopApprovalsComponent implements OnInit {
  loading = true;
  acting = false;
  downloadingPayout = false;
  canViewAmounts = false;
  rows: any[] = [];
  selectedYear: number;
  selectedMonth: number;
  statusFilter = '';

  overrideItem: any = null;
  overrideDays = 0;
  overrideRemarks = '';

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
    if (!this.hasHrOrManagementRole()) {
      this.toast.error('LOP Approvals are restricted to HR and Management.');
      this.router.navigate(['/dashboard/payroll/my-payslips']);
      return;
    }
    this.load(false);
  }

  hasHrOrManagementRole(): boolean {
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
      return tokens.some((t) => ['management', 'hr'].includes(t.trim().toLowerCase().replace(/_/g, ' ')));
    } catch {
      return false;
    }
  }

  load(refresh = false): void {
    this.loading = true;
    this.cdr.detectChanges();
    this.payrollService
      .getLopReviews(Number(this.selectedYear), Number(this.selectedMonth), this.statusFilter, refresh)
      .subscribe({
        next: (res) => {
          this.rows = res?.data || [];
          this.canViewAmounts = !!res?.can_view_amounts;
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.toast.error(err?.error?.detail || 'Failed to load LOP reviews.');
          this.cdr.detectChanges();
        },
      });
  }

  approve(row: any): void {
    this.acting = true;
    this.payrollService.actOnLopReview(row.id, { action: 'approve' }).subscribe({
      next: (res) => {
        this.acting = false;
        this.toast.success(res?.detail || 'Approved.');
        this.load(false);
      },
      error: (err) => {
        this.acting = false;
        this.toast.error(err?.error?.detail || 'Action failed.');
      },
    });
  }

  waive(row: any): void {
    this.acting = true;
    this.payrollService.actOnLopReview(row.id, { action: 'waive', remarks: 'Waived' }).subscribe({
      next: (res) => {
        this.acting = false;
        this.toast.success(res?.detail || 'Waived (₹0 deducted).');
        this.load(false);
      },
      error: (err) => {
        this.acting = false;
        this.toast.error(err?.error?.detail || 'Action failed.');
      },
    });
  }

  openOverride(row: any): void {
    this.overrideItem = row;
    this.overrideDays = Number(row.approved_late_break_lop_days || row.suggested_late_break_lop_days || 0);
    this.overrideRemarks = row.review_remarks || '';
    this.cdr.detectChanges();
  }

  submitOverride(): void {
    if (!this.overrideItem) return;
    this.acting = true;
    this.payrollService
      .actOnLopReview(this.overrideItem.id, {
        action: 'override',
        approved_days: Number(this.overrideDays),
        remarks: this.overrideRemarks,
      })
      .subscribe({
        next: (res) => {
          this.acting = false;
          this.overrideItem = null;
          this.toast.success(res?.detail || 'LOP updated.');
          this.load(false);
        },
        error: (err) => {
          this.acting = false;
          this.toast.error(err?.error?.detail || 'Override failed.');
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
        this.toast.error(err?.error?.detail || 'Only Management can download the Payout Excel.');
        this.cdr.detectChanges();
      },
    });
  }
}
