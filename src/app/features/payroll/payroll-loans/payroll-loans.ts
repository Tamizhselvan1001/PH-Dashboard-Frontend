import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PayrollService } from '../../../services/payroll.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-payroll-loans',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payroll-loans.html',
  styleUrls: ['../payroll-shared.scss'],
})
export class PayrollLoansComponent implements OnInit {
  loading = true;
  saving = false;
  loans: any[] = [];
  employees: any[] = [];
  showModal = false;
  form: any = this.emptyForm();

  constructor(
    private payrollService: PayrollService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.hasManagementRole()) {
      this.toast.error('Loans & Advances are restricted to Management role only.');
      this.router.navigate(['/dashboard/payroll/my-payslips']);
      return;
    }
    this.load();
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

  emptyForm() {
    const d = new Date();
    return {
      employee: '',
      loan_type: 'SALARY_ADVANCE',
      principal_amount: 10000,
      monthly_emi: 2500,
      start_year: d.getFullYear(),
      start_month: d.getMonth() + 1,
      notes: '',
    };
  }

  load(): void {
    this.loading = true;
    this.cdr.detectChanges();
    forkJoin({
      loans: this.payrollService.getLoans(),
      salaries: this.payrollService.getSalaries(),
    }).subscribe({
      next: ({ loans, salaries }) => {
        this.loans = loans?.data || [];
        this.employees = salaries?.data || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load loans.');
        this.cdr.detectChanges();
      },
    });
  }

  openCreate(): void {
    this.form = this.emptyForm();
    this.showModal = true;
    this.cdr.detectChanges();
  }

  saveLoan(): void {
    if (!this.form.employee || !this.form.principal_amount || !this.form.monthly_emi) {
      this.toast.error('Employee, Principal Amount, and Monthly EMI are required.');
      return;
    }
    this.saving = true;
    this.payrollService.createLoan(this.form).subscribe({
      next: () => {
        this.saving = false;
        this.showModal = false;
        this.toast.success('Loan / Advance created.');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to create loan.');
        this.cdr.detectChanges();
      },
    });
  }

  toggleStatus(loan: any): void {
    const nextStatus = loan.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    this.payrollService.updateLoan(loan.id, { status: nextStatus }).subscribe({
      next: () => {
        this.toast.success(`Loan status updated to ${nextStatus}.`);
        this.load();
      },
    });
  }

  deleteLoan(loan: any): void {
    if (!confirm('Delete this loan record?')) return;
    this.payrollService.deleteLoan(loan.id).subscribe({
      next: () => {
        this.toast.success('Deleted.');
        this.load();
      },
    });
  }
}
