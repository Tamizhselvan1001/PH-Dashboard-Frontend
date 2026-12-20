import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ANNOUNCEMENT_CATEGORIES,
  AnnouncementCategory,
  AnnouncementItem,
  AnnouncementPayload,
  AnnouncementService,
} from '../../../../services/announcement.service';
import { ToastService } from '../../../../services/toast.service';

@Component({
  selector: 'app-announcements-widget',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './announcements-widget.html',
  styleUrls: ['./announcements-widget.scss'],
})
export class AnnouncementsWidgetComponent implements OnInit {
  @Input() items: AnnouncementItem[] = [];
  @Input() canManage = false;
  @Output() changed = new EventEmitter<void>();

  selectedCategory: '' | AnnouncementCategory = '';
  categories = ANNOUNCEMENT_CATEGORIES;

  selectedItem: AnnouncementItem | null = null;
  showCreateModal = false;
  saving = false;
  offices: any[] = [];

  form: AnnouncementPayload = this.emptyForm();

  constructor(
    private announcementService: AnnouncementService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (this.canManage) {
      this.announcementService.getOfficeLocations().subscribe({
        next: (list) => {
          this.offices = Array.isArray(list) ? list : [];
          this.cdr.detectChanges();
        },
        error: () => {},
      });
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

  get filteredItems(): AnnouncementItem[] {
    const list = this.items || [];
    if (!this.selectedCategory) return list;
    return list.filter((i) => i.category === this.selectedCategory);
  }

  selectCategory(cat: '' | AnnouncementCategory): void {
    this.selectedCategory = cat;
    this.cdr.detectChanges();
  }

  categoryMeta(cat: string) {
    return (
      this.categories.find((c) => c.code === cat) ||
      this.categories[this.categories.length - 1]
    );
  }

  monthShort(isoDate: string): string {
    if (!isoDate) return '';
    const d = new Date(`${isoDate}T00:00:00`);
    return isNaN(d.getTime())
      ? ''
      : d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  }

  dayNum(isoDate: string): string {
    if (!isoDate) return '';
    const parts = isoDate.split('-');
    return parts.length === 3 ? parts[2] : '';
  }

  countdownLabel(item: AnnouncementItem): string {
    if (item.is_today || item.days_until === 0) return 'Today';
    if (item.days_until === 1) return 'Tomorrow';
    if (typeof item.days_until === 'number') return `In ${item.days_until}d`;
    return '';
  }

  formatTime(t?: string | null): string {
    if (!t) return '';
    const parts = t.split(':');
    if (parts.length < 2) return t;
    let h = parseInt(parts[0], 10);
    const m = parts[1];
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  isUrl(val?: string): boolean {
    return this.safeHref(val) !== null;
  }

  safeHref(val?: string): string | null {
    if (!val) return null;
    try {
      const parsed = new URL(val.trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:'
        ? parsed.toString()
        : null;
    } catch {
      return null;
    }
  }

  openDetail(item: AnnouncementItem): void {
    this.selectedItem = item;
    this.cdr.detectChanges();
  }

  closeDetail(): void {
    this.selectedItem = null;
    this.cdr.detectChanges();
  }

  openCreateModal(): void {
    this.form = this.emptyForm();
    this.showCreateModal = true;
    if (!this.offices.length) {
      this.announcementService.getOfficeLocations().subscribe({
        next: (list) => {
          this.offices = Array.isArray(list) ? list : [];
          this.cdr.detectChanges();
        },
        error: () => {},
      });
    }
    this.cdr.detectChanges();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.cdr.detectChanges();
  }

  goToManage(): void {
    this.router.navigate(['/dashboard/hr-announcements']);
  }

  saveQuickAnnouncement(): void {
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
    this.announcementService.createAnnouncement(payload).subscribe({
      next: (res) => {
        this.saving = false;
        this.showCreateModal = false;
        this.toast.success(res?.detail || 'Announcement published.');
        this.changed.emit();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.saving = false;
        const msg =
          err?.error?.event_date?.[0] ||
          err?.error?.end_date?.[0] ||
          err?.error?.detail ||
          'Failed to create announcement.';
        this.toast.error(msg);
        this.cdr.detectChanges();
      },
    });
  }
}
