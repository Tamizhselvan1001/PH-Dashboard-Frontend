import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { TeleCrmService } from '../../../services/tele-crm.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-tele-crm-pledges',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-pledges.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmPledgesComponent implements OnInit {
  activeTab: 'reported_paid' | 'pledged' | 'payment_rejected' | 'verified_paid' | 'lapsed' | 'cancelled' | 'all' = 'reported_paid';
  searchQuery = '';
  loading = false;
  pledges: any[] = [];
  counts: Record<string, number> = {
    pledged: 0,
    reported_paid: 0,
    payment_rejected: 0,
    verified_paid: 0,
    lapsed: 0,
    cancelled: 0,
  };

  isManagement = false;

  // Verify Modal (Management & Admin)
  verifyTarget: any = null;
  verifyAmount: number | null = null;
  verifyPaymentMode = 'upi';
  verifyReceiptId = '';
  verifyNotes = '';
  verifying = false;

  // Reject Modal (Management & Admin — NEVER sends back to pledged!)
  rejectTarget: any = null;
  rejectReason = '';
  rejectOutcome: 'return_to_caller' | 'cancel_no_payment' = 'return_to_caller';
  rejecting = false;

  // Mark Paid Modal (moves pledged -> reported_paid review)
  markPaidTarget: any = null;
  markPaidAmount: number | null = null;
  markPaidMode = 'upi';
  markPaidRef = '';
  markPaidNotes = '';
  markingPaid = false;

  constructor(
    private crm: TeleCrmService,
    private auth: AuthService,
    private route: ActivatedRoute,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.isManagement = this.auth.hasRole(['Management']);
    this.route.queryParamMap.subscribe((params) => {
      const tab = (params.get('tab') || '').trim();
      if (['reported_paid', 'pledged', 'payment_rejected', 'verified_paid', 'lapsed', 'cancelled', 'all'].includes(tab)) {
        this.activeTab = tab as any;
      }
      this.loadPledges();
    });
  }

  switchTab(tab: 'reported_paid' | 'pledged' | 'payment_rejected' | 'verified_paid' | 'lapsed' | 'cancelled' | 'all'): void {
    this.activeTab = tab;
    this.loadPledges();
  }

  loadPledges(): void {
    this.loading = true;
    this.crm
      .getPledges({
        status: this.activeTab === 'all' ? 'all' : this.activeTab,
        q: this.searchQuery.trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.pledges = res?.pledges || [];
          if (res?.counts) {
            this.counts = res.counts;
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  openVerifyModal(pledge: any): void {
    this.verifyTarget = pledge;
    this.verifyAmount = Number(pledge.amount) || null;
    this.verifyPaymentMode = pledge.payment_mode || 'upi';
    this.verifyReceiptId = pledge.external_reference || '';
    this.verifyNotes = '';
  }

  submitVerify(): void {
    if (!this.verifyTarget || this.verifying) return;
    const amt = Number(this.verifyAmount);
    if (!amt || amt <= 0) {
      this.toast.error('Please enter a valid verified amount greater than 0.');
      return;
    }
    this.verifying = true;
    this.crm
      .verifyPledge(this.verifyTarget.id, {
        amount: amt,
        payment_mode: this.verifyPaymentMode,
        external_receipt_id: this.verifyReceiptId.trim(),
        notes: this.verifyNotes.trim(),
      })
      .subscribe({
        next: () => {
          this.verifying = false;
          this.verifyTarget = null;
          this.toast.success('Payment verified and lead marked Converted.');
          this.loadPledges();
          this.cdr.detectChanges();
        },
        error: () => {
          this.verifying = false;
          this.cdr.detectChanges();
        },
      });
  }

  openMarkPaidModal(pledge: any): void {
    this.markPaidTarget = pledge;
    this.markPaidAmount = Number(pledge.amount) > 0 ? Number(pledge.amount) : null;
    this.markPaidMode = pledge.payment_mode || 'upi';
    this.markPaidRef = pledge.external_reference || '';
    this.markPaidNotes = '';
  }

  submitMarkPaid(): void {
    if (!this.markPaidTarget || this.markingPaid) return;
    const amt = Number(this.markPaidAmount);
    if (!amt || amt <= 0) {
      this.toast.error('Please enter a valid paid amount greater than 0.');
      return;
    }
    this.markingPaid = true;
    this.crm
      .markPledgePaid(this.markPaidTarget.id, {
        paid_amount: amt,
        payment_mode: this.markPaidMode,
        external_reference: this.markPaidRef.trim(),
        notes: this.markPaidNotes.trim(),
      })
      .subscribe({
        next: () => {
          this.markingPaid = false;
          this.markPaidTarget = null;
          this.toast.success('Moved to Pending Conversion Review.');
          this.loadPledges();
          this.cdr.detectChanges();
        },
        error: () => {
          this.markingPaid = false;
          this.cdr.detectChanges();
        },
      });
  }

  markLapsed(): void {
    this.crm.markLapsedPledges().subscribe({
      next: (res) => {
        this.toast.success(res?.detail || 'Overdue pledges checked.');
        this.loadPledges();
      },
    });
  }

  openRejectModal(pledge: any): void {
    this.rejectTarget = pledge;
    this.rejectReason = '';
    this.rejectOutcome = 'return_to_caller';
  }

  submitReject(): void {
    if (!this.rejectTarget || this.rejecting) return;
    if (!this.rejectReason.trim()) {
      this.toast.error('Please enter a rejection reason.');
      return;
    }
    this.rejecting = true;
    this.crm
      .rejectPledge(this.rejectTarget.id, this.rejectReason.trim(), this.rejectOutcome)
      .subscribe({
        next: (res) => {
          this.rejecting = false;
          this.rejectTarget = null;
          this.toast.success(res?.detail || 'Entry rejected.');
          this.loadPledges();
          this.cdr.detectChanges();
        },
        error: () => {
          this.rejecting = false;
          this.cdr.detectChanges();
        },
      });
  }

  statusLabel(status: string): string {
    const map: Record<string, string> = {
      pledged: 'Pledged (Follow-Up)',
      reported_paid: 'Converted — Pending Review',
      payment_rejected: 'Rejected (Caller Action)',
      verified_paid: 'Verified Paid',
      lapsed: 'Lapsed',
      cancelled: 'Cancelled (No Payment)',
    };
    return map[status] || status;
  }

  statusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      pledged: 'bg-warning-subtle text-dark border border-warning-subtle',
      reported_paid: 'bg-info-subtle text-dark border border-info-subtle',
      payment_rejected: 'bg-danger-subtle text-danger border border-danger-subtle',
      verified_paid: 'bg-success-subtle text-success border border-success-subtle',
      lapsed: 'bg-danger-subtle text-danger border border-danger-subtle',
      cancelled: 'bg-secondary-subtle text-muted',
    };
    return map[status] || 'bg-light text-dark';
  }
}
