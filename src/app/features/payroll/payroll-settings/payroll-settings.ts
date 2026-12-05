import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PayrollService } from '../../../services/payroll.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-payroll-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payroll-settings.html',
  styleUrls: ['../payroll-shared.scss'],
})
export class PayrollSettingsComponent implements OnInit {
  loading = true;
  saving = false;
  form: any = {};

  constructor(
    private payrollService: PayrollService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.hasManagementRole()) {
      this.toast.error('Payroll Settings are restricted to Management role only.');
      this.router.navigate(['/dashboard/payroll/my-payslips']);
      return;
    }
    this.payrollService.getSettings().subscribe({
      next: (res) => {
        this.form = { ...res };
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load payroll settings.');
        this.cdr.detectChanges();
      },
    });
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

  save(): void {
    this.saving = true;
    this.cdr.detectChanges();
    this.payrollService.updateSettings(this.form).subscribe({
      next: (res) => {
        this.form = { ...res.data };
        this.saving = false;
        this.toast.success(res?.detail || 'Settings updated.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Save failed.');
        this.cdr.detectChanges();
      },
    });
  }
}
