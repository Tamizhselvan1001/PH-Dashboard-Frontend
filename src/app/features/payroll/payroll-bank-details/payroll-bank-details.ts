import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PayrollService } from '../../../services/payroll.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-payroll-bank-details',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payroll-bank-details.html',
  styleUrls: ['../payroll-shared.scss'],
})
export class PayrollBankDetailsComponent implements OnInit {
  loading = true;
  saving = false;
  rows: any[] = [];
  search = '';
  editing: any = null;
  form: any = {};

  constructor(
    private payrollService: PayrollService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.hasHrOrManagementRole()) {
      this.toast.error('Bank Directory is restricted to HR and Management.');
      this.router.navigate(['/dashboard/payroll/my-payslips']);
      return;
    }
    this.load();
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

  load(): void {
    this.loading = true;
    this.cdr.detectChanges();
    this.payrollService.getBankDirectory().subscribe({
      next: (res) => {
        this.rows = res?.data || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load bank records.');
        this.cdr.detectChanges();
      },
    });
  }

  get filteredRows(): any[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.rows;
    return this.rows.filter(
      (r) =>
        r.employee_emp_id?.toLowerCase().includes(q) ||
        r.employee_name?.toLowerCase().includes(q) ||
        r.bank_name?.toLowerCase().includes(q)
    );
  }

  openEdit(row: any): void {
    this.editing = row;
    this.form = {
      account_holder_name: row.account_holder_name || row.employee_name,
      bank_name: row.bank_name || '',
      account_number: row.account_number || '',
      ifsc_code: row.ifsc_code || '',
      branch_name: row.branch_name || '',
      account_type: row.account_type || 'SAVINGS',
      payment_mode: row.payment_mode || 'BANK_TRANSFER',
      pan_number: row.pan_number || '',
      uan_number: row.uan_number || '',
      pf_number: row.pf_number || '',
      esic_number: row.esic_number || '',
      is_verified: !!row.is_verified,
    };
    this.cdr.detectChanges();
  }

  save(): void {
    if (!this.editing) return;
    this.saving = true;
    this.payrollService.updateEmployeeBank(this.editing.employee, this.form).subscribe({
      next: (res) => {
        this.saving = false;
        this.editing = null;
        this.toast.success(res?.detail || 'Bank details saved.');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Save failed.');
        this.cdr.detectChanges();
      },
    });
  }
}
