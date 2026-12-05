import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { PayrollService } from '../../../services/payroll.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-my-payslips',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './my-payslips.html',
  styleUrls: ['../payroll-shared.scss'],
})
export class MyPayslipsComponent implements OnInit {
  loading = true;
  savingBank = false;
  activeTab: 'payslips' | 'bank' = 'payslips';
  payslips: any[] = [];
  selectedSlip: any = null;
  bankForm: any = {
    account_holder_name: '',
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    branch_name: '',
    account_type: 'SAVINGS',
    pan_number: '',
    uan_number: '',
  };
  bankRecord: any = null;

  constructor(
    private payrollService: PayrollService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading = true;
    this.cdr.detectChanges();
    forkJoin({
      slips: this.payrollService.getMyPayslips(),
      bank: this.payrollService.getMyBankDetails(),
    }).subscribe({
      next: ({ slips, bank }) => {
        this.payslips = slips?.data || [];
        this.bankRecord = bank;
        this.bankForm = {
          account_holder_name: bank?.account_holder_name || '',
          bank_name: bank?.bank_name || '',
          account_number: bank?.account_number || '',
          ifsc_code: bank?.ifsc_code || '',
          branch_name: bank?.branch_name || '',
          account_type: bank?.account_type || 'SAVINGS',
          pan_number: bank?.pan_number || '',
          uan_number: bank?.uan_number || '',
        };
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load payslip data.');
        this.cdr.detectChanges();
      },
    });
  }

  downloadPdf(slip: any): void {
    this.payrollService.downloadMyPayslipPdf(slip.id).subscribe({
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

  saveBank(): void {
    this.savingBank = true;
    this.cdr.detectChanges();
    this.payrollService.saveMyBankDetails(this.bankForm).subscribe({
      next: (res) => {
        this.savingBank = false;
        this.bankRecord = res?.data;
        this.toast.success(res?.detail || 'Your bank details have been saved.');
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.savingBank = false;
        this.toast.error(err?.error?.detail || 'Failed to update bank details.');
        this.cdr.detectChanges();
      },
    });
  }

  monthLabel(y: number, m: number): string {
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
}
