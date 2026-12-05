import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PayrollService, SalarySplitPreview } from '../../../services/payroll.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-payroll-salaries',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payroll-salaries.html',
  styleUrls: ['../payroll-shared.scss'],
})
export class PayrollSalariesComponent implements OnInit {
  loading = true;
  saving = false;
  rows: any[] = [];
  settings: any = null;
  search = '';

  showModal = false;
  selectedEmp: any = null;
  form: any = this.emptyForm();

  showHistoryModal = false;
  historyData: any = null;

  constructor(
    private payrollService: PayrollService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.hasManagementRole()) {
      this.toast.error('Salary Structures are restricted to Management role only.');
      this.router.navigate(['/dashboard/payroll/my-payslips']);
      return;
    }
    this.payrollService.getSettings().subscribe({
      next: (s) => {
        this.settings = s;
        this.cdr.detectChanges();
      },
      error: () => {},
    });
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
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    return {
      employee: null,
      monthly_fixed_salary: 20000,
      salary_stage: 'CONFIRMED',
      probation_months: 6,
      confirmation_monthly_salary: null,
      effective_from: iso,
      remarks: '',
      pf_applicable: false,
      esic_applicable: false,
      pt_applicable: false,
      tds_monthly_override: 0,
    };
  }

  load(): void {
    this.loading = true;
    this.cdr.detectChanges();
    this.payrollService.getSalaries().subscribe({
      next: (res) => {
        this.rows = res?.data || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load salary structures.');
        this.cdr.detectChanges();
      },
    });
  }

  get filteredRows(): any[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.rows;
    return this.rows.filter(
      (r) =>
        r.emp_id?.toLowerCase().includes(q) ||
        r.name?.toLowerCase().includes(q) ||
        r.department?.toLowerCase().includes(q)
    );
  }

  get splitPreview(): SalarySplitPreview {
    return this.payrollService.computeSplitPreview(this.form.monthly_fixed_salary, this.settings);
  }

  openEdit(row: any): void {
    this.selectedEmp = row;
    this.form = this.emptyForm();
    this.form.employee = row.employee_id;
    if (row.current_structure) {
      this.form.monthly_fixed_salary = Number(row.current_structure.monthly_fixed_salary);
      this.form.salary_stage = row.current_structure.salary_stage || 'CONFIRMED';
      this.form.probation_months = row.current_structure.probation_months || 6;
      this.form.confirmation_monthly_salary = row.current_structure.confirmation_monthly_salary || null;
      this.form.pf_applicable = !!row.current_structure.pf_applicable;
      this.form.esic_applicable = !!row.current_structure.esic_applicable;
      this.form.pt_applicable = !!row.current_structure.pt_applicable;
      this.form.tds_monthly_override = Number(row.current_structure.tds_monthly_override || 0);
    }
    this.showModal = true;
    this.cdr.detectChanges();
  }

  closeModal(): void {
    this.showModal = false;
    this.cdr.detectChanges();
  }

  saveSalary(): void {
    if (!this.form.employee || !this.form.monthly_fixed_salary || Number(this.form.monthly_fixed_salary) <= 0) {
      this.toast.error('Please enter a valid Monthly Fixed Salary.');
      return;
    }
    this.saving = true;
    this.cdr.detectChanges();
    this.payrollService.saveSalary(this.form).subscribe({
      next: (res) => {
        this.saving = false;
        this.showModal = false;
        this.toast.success(res?.detail || 'Salary structure saved.');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to save salary structure.');
        this.cdr.detectChanges();
      },
    });
  }

  openHistory(row: any): void {
    this.historyData = null;
    this.showHistoryModal = true;
    this.cdr.detectChanges();
    this.payrollService.getSalaryHistory(row.employee_id).subscribe({
      next: (res) => {
        this.historyData = res;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.showHistoryModal = false;
        this.toast.error(err?.error?.detail || 'Failed to load revision history.');
        this.cdr.detectChanges();
      },
    });
  }
}
