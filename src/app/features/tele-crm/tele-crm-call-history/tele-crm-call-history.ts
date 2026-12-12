import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-tele-crm-call-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-call-history.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmCallHistoryComponent implements OnInit {
  searchQuery = '';
  callerId = '';
  disposition = '';
  dateFrom = '';
  dateTo = '';
  quickSaveOnly = false;
  page = 1;
  totalCount = 0;
  loading = false;
  downloadingFormat: 'csv' | 'xlsx' | null = null;

  callers: any[] = [];
  records: any[] = [];

  selectedTaskDetail: any = null;
  detailLoading = false;

  readonly dispositionOptions = [
    { code: 'connected_pledged', label: 'Committed / Pledged' },
    { code: 'connected_paid', label: 'Paid / Converted' },
    { code: 'connected_callback', label: 'Interested - Call Back Soon' },
    { code: 'connected_interested_later', label: 'Interested Later (1-2 Weeks)' },
    { code: 'other_language', label: 'Other Language' },
    { code: 'connected_already_contributed', label: 'Already Contributed' },
    { code: 'connected_not_interested', label: 'Not Interested' },
    { code: 'no_answer', label: 'No Answer' },
    { code: 'busy', label: 'Busy' },
    { code: 'switched_off', label: 'Switched Off / Not Reachable' },
    { code: 'wrong_number', label: 'Wrong Number' },
    { code: 'dnc_requested', label: 'Do Not Contact (DNC)' },
  ];

  constructor(
    private crm: TeleCrmService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.crm.getCallers().subscribe({
      next: (res) => {
        this.callers = res || [];
        this.cdr.detectChanges();
      },
    });
    this.loadHistory();
  }

  loadHistory(resetPage = false): void {
    if (resetPage) this.page = 1;
    this.loading = true;
    this.crm
      .getCallHistory({
        q: this.searchQuery,
        caller_id: this.callerId,
        disposition: this.disposition,
        date_from: this.dateFrom,
        date_to: this.dateTo,
        quick_save_only: this.quickSaveOnly,
        page: this.page,
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.records = res?.results || [];
          this.totalCount = res?.count || 0;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  openLeadTrail(rec: any): void {
    this.detailLoading = true;
    this.selectedTaskDetail = { lead_code: rec.lead_code, contact_name: rec.contact_name, phone: rec.phone };
    this.crm.getTaskDetail(rec.task).subscribe({
      next: (res) => {
        this.detailLoading = false;
        this.selectedTaskDetail = res?.task || null;
        this.cdr.detectChanges();
      },
      error: () => {
        this.detailLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  prevPage(): void {
    if (this.page > 1) {
      this.page--;
      this.loadHistory();
    }
  }

  nextPage(): void {
    if (this.page * 50 < this.totalCount) {
      this.page++;
      this.loadHistory();
    }
  }

  downloadReport(fileFormat: 'csv' | 'xlsx'): void {
    if (this.downloadingFormat) return;
    this.downloadingFormat = fileFormat;
    this.crm
      .exportCallHistory(
        {
          q: this.searchQuery,
          caller_id: this.callerId,
          disposition: this.disposition,
          date_from: this.dateFrom,
          date_to: this.dateTo,
          quick_save_only: this.quickSaveOnly,
        },
        fileFormat
      )
      .subscribe({
        next: (blob) => {
          this.downloadingFormat = null;
          const suffix =
            this.dateFrom && this.dateTo
              ? `${this.dateFrom}_to_${this.dateTo}`
              : this.dateFrom
                ? `from_${this.dateFrom}`
                : this.dateTo
                  ? `until_${this.dateTo}`
                  : `all_${new Date().toISOString().slice(0, 10)}`;
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `call_history_${suffix}.${fileFormat}`;
          link.click();
          URL.revokeObjectURL(url);
          this.toast.success(`Call report exported as ${fileFormat.toUpperCase()}.`);
          this.cdr.detectChanges();
        },
        error: () => {
          this.downloadingFormat = null;
          this.toast.error('Failed to export call report.');
          this.cdr.detectChanges();
        },
      });
  }
}
