import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-pledges',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-pledges.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmPledgesComponent implements OnInit {
  statusFilter = '';
  pledges: any[] = [];
  verifiedContributions: any[] = [];

  verifyModalPledge: any = null;
  receiptId = '';
  verifyAmount: number | null = null;
  verifyNotes = '';

  exportDateFrom = '';
  exportDateTo = '';

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadPledges();
  }

  loadPledges(): void {
    this.crm.getPledges({ status: this.statusFilter }).subscribe({
      next: (res) => {
        this.pledges = res?.pledges || [];
        this.verifiedContributions = res?.verified_contributions || [];
        this.cdr.detectChanges();
      },
    });
  }

  openVerify(p: any): void {
    this.verifyModalPledge = p;
    this.verifyAmount = Number(p.amount);
    this.receiptId = p.external_reference || '';
    this.verifyNotes = '';
  }

  submitVerify(): void {
    if (!this.verifyModalPledge) return;
    this.crm
      .verifyPledge(this.verifyModalPledge.id, {
        external_receipt_id: this.receiptId,
        amount: this.verifyAmount,
        notes: this.verifyNotes,
      })
      .subscribe({
        next: () => {
          this.verifyModalPledge = null;
          this.loadPledges();
        },
      });
  }

  markLapsed(): void {
    this.crm.markLapsedPledges().subscribe({ next: () => this.loadPledges() });
  }

  downloadExport(type: 'pledges' | 'updated_contacts' | 'dnc_list'): void {
    this.crm.exportDailyBundle(type, this.exportDateFrom, this.exportDateTo).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tele_crm_${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }
}
