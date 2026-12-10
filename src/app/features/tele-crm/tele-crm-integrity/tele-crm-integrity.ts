import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-integrity',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-integrity.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmIntegrityComponent implements OnInit {
  dateFrom = '';
  dateTo = '';
  report: any = null;
  spotNotes: Record<number, string> = {};

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {
    const now = new Date();
    this.dateFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    this.dateTo = now.toISOString().slice(0, 10);
  }

  ngOnInit(): void {
    this.loadReport();
  }

  loadReport(): void {
    this.crm.getIntegrityReport(this.dateFrom, this.dateTo).subscribe({
      next: (res) => {
        this.report = res;
        this.cdr.detectChanges();
      },
    });
  }

  markSpotCheck(item: any, status: 'verified_accurate' | 'flagged_mismatch'): void {
    this.crm.submitSpotCheck(item.attempt_id, status, this.spotNotes[item.attempt_id] || '').subscribe({
      next: () => this.loadReport(),
    });
  }
}
