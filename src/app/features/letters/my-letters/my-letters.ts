import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { LettersService } from '../../../services/letters.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-my-letters',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './my-letters.html',
  styleUrls: ['../letters-shared.scss'],
})
export class MyLettersComponent implements OnInit {
  loading = true;
  submitting = false;
  hasEmployeeProfile = true;
  isManagement = false;

  letters: any[] = [];
  categories: { value: string; label: string }[] = [];
  summary = {
    total: 0,
    pending_acknowledgement: 0,
    acknowledged: 0,
  };

  selectedCategory = 'ALL';
  searchQuery = '';
  selectedLetter: any = null;
  ackRemarks = '';

  constructor(
    private lettersSvc: LettersService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.lettersSvc
      .getMyLetters({
        category: this.selectedCategory,
        q: this.searchQuery.trim(),
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.hasEmployeeProfile = Boolean(res?.has_employee_profile);
          this.isManagement = Boolean(res?.is_management);
          this.summary = res?.summary || { total: 0, pending_acknowledgement: 0, acknowledged: 0 };
          this.categories = res?.categories || [];
          this.letters = res?.results || [];
          if (this.selectedLetter) {
            const refreshed = this.letters.find((l) => l.id === this.selectedLetter.id);
            if (refreshed) this.selectedLetter = refreshed;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.toast.error(err?.error?.detail || 'Failed to load your letters.');
          this.cdr.detectChanges();
        },
      });
  }

  setCategory(cat: string): void {
    this.selectedCategory = cat;
    this.loadData();
  }

  openLetter(row: any): void {
    this.selectedLetter = row;
    this.ackRemarks = '';
  }

  closeDrawer(): void {
    this.selectedLetter = null;
  }

  download(letter: any, mode: 'pdf' | 'uploaded'): void {
    this.lettersSvc.downloadLetter(letter.id, mode).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download =
          mode === 'uploaded' && letter.uploaded_filename
            ? letter.uploaded_filename
            : `${letter.reference_number}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Download failed.');
      },
    });
  }

  acknowledgeSelected(): void {
    if (!this.selectedLetter || this.submitting) return;
    this.submitting = true;
    this.lettersSvc.acknowledgeLetter(this.selectedLetter.id, this.ackRemarks.trim()).subscribe({
      next: (res) => {
        this.submitting = false;
        this.toast.success(res?.detail || 'Letter acknowledged.');
        this.selectedLetter = res?.letter || this.selectedLetter;
        this.loadData();
      },
      error: (err) => {
        this.submitting = false;
        this.toast.error(err?.error?.detail || 'Could not acknowledge letter.');
        this.cdr.detectChanges();
      },
    });
  }

  categoryBadgeClass(category: string): string {
    switch (category) {
      case 'WARNING_LETTER':
      case 'SHOW_CAUSE_NOTICE':
        return 'bg-danger-subtle text-danger border border-danger-subtle';
      case 'APPRAISAL_LETTER':
      case 'PROMOTION_LETTER':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'OFFER_LETTER':
      case 'CONFIRMATION_LETTER':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'MEMO':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      default:
        return 'bg-light text-dark border';
    }
  }
}
