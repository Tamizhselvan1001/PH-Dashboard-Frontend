import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ANNOUNCEMENT_CATEGORIES,
  AnnouncementCategory,
  AnnouncementItem,
  AnnouncementPayload,
  AnnouncementService,
} from '../../../services/announcement.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-hr-announcements',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hr-announcements.html',
  styleUrls: ['./hr-announcements.scss'],
})
export class HrAnnouncementsComponent implements OnInit {
  loading = true;
  saving = false;
  activeTab: 'active' | 'inactive' = 'active';
  filterCategory: '' | AnnouncementCategory = '';
  searchText = '';

  items: AnnouncementItem[] = [];
  offices: any[] = [];
  categories = ANNOUNCEMENT_CATEGORIES;

  showModal = false;
  editingId: number | string | null = null;
  form: AnnouncementPayload = this.emptyForm();

  // Bulk Excel / CSV Upload modal state
  showBulkModal = false;
  bulkFile: File | null = null;
  uploadingBulk = false;
  downloadingTemplate = false;
  bulkResult: {
    detail: string;
    created_count: number;
    skipped_count: number;
    errors: string[];
  } | null = null;

  constructor(
    private announcementService: AnnouncementService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (!this.hasManagePermission()) {
      this.toast.error('Only Admin or Management can manage announcements.');
      this.router.navigate(['/dashboard/hr-dashboard']);
      return;
    }
    this.loadOffices();
    this.loadAnnouncements();
  }

  hasManagePermission(): boolean {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user?.is_superuser || user?.is_staff) return true;
      const tokens: string[] = [];
      for (const r of user?.roles || []) {
        if (typeof r === 'string') tokens.push(r);
        else if (r) {
          if (r.name) tokens.push(String(r.name));
          if (r.code) tokens.push(String(r.code));
        }
      }
      const norm = tokens.map((t) => t.trim().toLowerCase().replace(/_/g, ' '));
      return norm.includes('admin') || norm.includes('management');
    } catch {
      return false;
    }
  }

  get todayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  emptyForm(): AnnouncementPayload {
    return {
      title: '',
      category: 'EVENT',
      event_date: this.todayIso,
      end_date: null,
      event_time: null,
      location_or_link: '',
      description: '',
      priority: 'NORMAL',
      office_location: null,
    };
  }

  loadOffices(): void {
    this.announcementService.getOfficeLocations().subscribe({
      next: (list) => {
        this.offices = Array.isArray(list) ? list : [];
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  loadAnnouncements(): void {
    this.loading = true;
    this.cdr.detectChanges();
    this.announcementService
      .getAnnouncements({
        include_inactive: true,
        status: this.activeTab,
        category: this.filterCategory || undefined,
        search: this.searchText.trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.items = res?.data || [];
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.toast.error(err?.error?.detail || 'Failed to load announcements.');
          this.cdr.detectChanges();
        },
      });
  }

  switchTab(tab: 'active' | 'inactive'): void {
    this.activeTab = tab;
    this.loadAnnouncements();
  }

  openCreate(): void {
    this.editingId = null;
    this.form = this.emptyForm();
    this.showModal = true;
    this.cdr.detectChanges();
  }

  openEdit(item: AnnouncementItem): void {
    this.editingId = item.id;
    this.form = {
      title: item.title,
      category: item.category,
      event_date: item.event_date,
      end_date: item.end_date || null,
      event_time: item.event_time || null,
      location_or_link: item.location_or_link || '',
      description: item.description || '',
      priority: item.priority || 'NORMAL',
      office_location: item.office_location ?? null,
    };
    this.showModal = true;
    this.cdr.detectChanges();
  }

  closeModal(): void {
    this.showModal = false;
    this.cdr.detectChanges();
  }

  saveAnnouncement(): void {
    if (!this.form.title?.trim() || !this.form.event_date) {
      this.toast.error('Title and Date are required.');
      return;
    }

    const payload: AnnouncementPayload = {
      ...this.form,
      title: this.form.title.trim(),
      end_date: this.form.end_date || null,
      event_time: this.form.event_time || null,
      office_location: this.form.office_location ? Number(this.form.office_location) : null,
    };

    this.saving = true;
    this.cdr.detectChanges();
    const req$ = this.editingId
      ? this.announcementService.updateAnnouncement(this.editingId, payload)
      : this.announcementService.createAnnouncement(payload);

    req$.subscribe({
      next: (res) => {
        this.saving = false;
        this.showModal = false;
        this.toast.success(
          res?.detail || (this.editingId ? 'Announcement updated.' : 'Announcement created.')
        );
        this.loadAnnouncements();
      },
      error: (err) => {
        this.saving = false;
        const msg =
          err?.error?.event_date?.[0] ||
          err?.error?.end_date?.[0] ||
          err?.error?.detail ||
          'Failed to save announcement.';
        this.toast.error(msg);
        this.cdr.detectChanges();
      },
    });
  }

  deactivateItem(item: AnnouncementItem): void {
    this.announcementService
      .updateAnnouncement(item.id, { is_active: false })
      .subscribe({
        next: () => {
          this.toast.success(`"${item.title}" moved to Past / Inactive.`);
          this.loadAnnouncements();
        },
        error: (err) => {
          this.toast.error(err?.error?.detail || 'Failed to deactivate announcement.');
        },
      });
  }

  deleteItem(item: AnnouncementItem): void {
    if (!confirm(`Delete announcement "${item.title}" permanently?`)) return;
    this.announcementService.deleteAnnouncement(item.id).subscribe({
      next: () => {
        this.toast.success('Announcement deleted.');
        this.loadAnnouncements();
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Failed to delete announcement.');
      },
    });
  }

  categoryMeta(cat: string) {
    return (
      this.categories.find((c) => c.code === cat) ||
      this.categories[this.categories.length - 1]
    );
  }

  formatTime(t?: string | null): string {
    if (!t) return 'All Day';
    const parts = t.split(':');
    if (parts.length < 2) return t;
    let h = parseInt(parts[0], 10);
    const m = parts[1];
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  openBulkModal(): void {
    this.bulkFile = null;
    this.bulkResult = null;
    this.showBulkModal = true;
    this.cdr.detectChanges();
  }

  closeBulkModal(): void {
    this.showBulkModal = false;
    this.cdr.detectChanges();
  }

  onBulkFileSelected(ev: any): void {
    this.bulkFile = ev?.target?.files?.[0] || null;
    this.bulkResult = null;
    this.cdr.detectChanges();
  }

  downloadTemplate(format: 'xlsx' | 'csv'): void {
    this.downloadingTemplate = true;
    this.cdr.detectChanges();
    this.announcementService.downloadBulkTemplate(format).subscribe({
      next: (blob) => {
        this.downloadingTemplate = false;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `announcements_upload_template.${format}`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.downloadingTemplate = false;
        this.toast.error(err?.error?.detail || 'Failed to download template.');
        this.cdr.detectChanges();
      },
    });
  }

  uploadBulkFile(): void {
    if (!this.bulkFile) {
      this.toast.error('Please select an .xlsx or .csv file first.');
      return;
    }
    this.uploadingBulk = true;
    this.bulkResult = null;
    this.cdr.detectChanges();
    this.announcementService.bulkImportAnnouncements(this.bulkFile).subscribe({
      next: (res) => {
        this.uploadingBulk = false;
        this.bulkResult = res;
        if (res.created_count > 0) {
          this.toast.success(res.detail || `Imported ${res.created_count} announcement(s).`);
          this.loadAnnouncements();
        } else {
          this.toast.error('No new announcements imported. Check the row notes below.');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.uploadingBulk = false;
        this.toast.error(err?.error?.detail || 'Bulk import failed.');
        this.cdr.detectChanges();
      },
    });
  }
}
