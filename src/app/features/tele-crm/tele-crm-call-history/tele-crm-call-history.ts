import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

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

  callers: any[] = [];
  records: any[] = [];

  selectedTaskDetail: any = null;
  detailLoading = false;

  readonly dispositionOptions = [
    { code: 'connected_pledged', label: 'Connected - Pledged' },
    { code: 'connected_callback', label: 'Connected - Callback Requested' },
    { code: 'connected_interested', label: 'Connected - Interested' },
    { code: 'connected_info_sent', label: 'Connected - Info Sent' },
    { code: 'connected_already_contributed', label: 'Connected - Already Contributed' },
    { code: 'connected_not_interested', label: 'Connected - Not Interested' },
    { code: 'no_answer', label: 'No Answer' },
    { code: 'busy', label: 'Busy' },
    { code: 'switched_off', label: 'Switched Off / Not Reachable' },
    { code: 'wrong_number', label: 'Wrong Number' },
    { code: 'dnc_requested', label: 'Do Not Contact Requested' },
  ];

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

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
}
