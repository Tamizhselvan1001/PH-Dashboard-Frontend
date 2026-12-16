import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PoliciesService } from '../../../services/policies.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-my-policies',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './my-policies.html',
  styleUrls: ['../policies-shared.scss'],
})
export class MyPoliciesComponent implements OnInit {
  loading = true;
  submitting = false;
  hasEmployeeProfile = true;
  canManage = false;

  documents: any[] = [];
  categories: { value: string; label: string }[] = [];
  summary = {
    total: 0,
    mandatory_total: 0,
    acknowledged: 0,
    pending: 0,
    overdue: 0,
  };

  selectedCategory = 'ALL';
  pendingOnly = false;
  searchQuery = '';

  selectedDoc: any = null;
  confirmReadChecked = false;
  ackRemarks = '';

  constructor(
    private polSvc: PoliciesService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.polSvc
      .getMyPolicies({
        category: this.selectedCategory,
        ack_status: this.pendingOnly ? 'PENDING' : 'ALL',
        q: this.searchQuery.trim(),
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.hasEmployeeProfile = Boolean(res?.has_employee_profile);
          this.canManage = Boolean(res?.can_manage);
          this.summary = res?.summary || this.summary;
          this.categories = res?.categories || [];
          this.documents = res?.results || [];
          if (this.selectedDoc) {
            const updated = this.documents.find((d) => d.id === this.selectedDoc.id);
            if (updated) this.selectedDoc = updated;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.toast.error(err?.error?.detail || 'Failed to load company policies.');
          this.cdr.detectChanges();
        },
      });
  }

  get completionPercent(): number {
    const total = this.summary.total || 0;
    if (total === 0) return 100;
    return Math.round(((this.summary.acknowledged || 0) / total) * 100);
  }

  setCategory(cat: string): void {
    this.selectedCategory = cat;
    this.loadData();
  }

  togglePendingOnly(): void {
    this.pendingOnly = !this.pendingOnly;
    this.loadData();
  }

  openReader(doc: any): void {
    this.selectedDoc = doc;
    this.confirmReadChecked = false;
    this.ackRemarks = '';

    // Automatically log first/last viewed timestamp for compliance tracking
    this.polSvc.markRead(doc.id).subscribe({
      next: (res) => {
        if (res?.document) {
          this.selectedDoc = res.document;
          const idx = this.documents.findIndex((d) => d.id === doc.id);
          if (idx !== -1) this.documents[idx] = res.document;
          this.cdr.detectChanges();
        }
      },
    });
  }

  closeReader(): void {
    this.selectedDoc = null;
  }

  acknowledgeSelected(): void {
    if (!this.selectedDoc || !this.confirmReadChecked || this.submitting) return;
    this.submitting = true;
    this.polSvc.acknowledgeDocument(this.selectedDoc.id, this.ackRemarks.trim()).subscribe({
      next: (res) => {
        this.submitting = false;
        this.toast.success(res?.detail || 'Document acknowledged.');
        this.selectedDoc = res?.document || this.selectedDoc;
        this.confirmReadChecked = false;
        this.loadData();
      },
      error: (err) => {
        this.submitting = false;
        this.toast.error(err?.error?.detail || 'Could not acknowledge document.');
        this.cdr.detectChanges();
      },
    });
  }

  download(doc: any, mode: 'pdf' | 'uploaded'): void {
    this.polSvc.downloadDocument(doc.id, mode).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download =
          mode === 'uploaded' && doc.uploaded_filename
            ? doc.uploaded_filename
            : `${doc.doc_code}_v${doc.version_label}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Download failed.');
      },
    });
  }

  categoryBadgeClass(category: string): string {
    switch (category) {
      case 'POLICY':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'SOP':
        return 'bg-info-subtle text-info border border-info-subtle';
      case 'CIRCULAR':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      default:
        return 'bg-light text-dark border';
    }
  }
}
