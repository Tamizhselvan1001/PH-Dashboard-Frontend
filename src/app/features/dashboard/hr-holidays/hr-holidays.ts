import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { HrHolidaysService } from '../../../services/holidays.service';
import { EndPoints } from '../../../Http/endpoints';

@Component({
  selector: 'app-hr-holidays',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hr-holidays.html',
  styleUrls: ['./hr-holidays.scss'],
})
export class HrHolidaysComponent implements OnInit {
  loading = true;
  submitting = false;
  errorMsg = '';
  successMsg = '';

  selectedYear: number;
  years: number[] = [];
  holidays: any[] = [];
  officeLocations: any[] = [];

  // Create Holiday Modal
  showCreateModal = false;
  newName = '';
  newDate = '';
  newIsNational = true;
  newOfficeLocation: number | null = null;
  newDescription = '';

  private todayStr: string;

  constructor(
    private holidaysService: HrHolidaysService,
    private http: HttpClient,
    private endpoints: EndPoints,
    private cdr: ChangeDetectorRef
  ) {
    const now = new Date();
    this.selectedYear = now.getFullYear();
    this.todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    for (let y = this.selectedYear - 2; y <= this.selectedYear + 2; y++) {
      this.years.push(y);
    }
  }

  ngOnInit(): void {
    this.loadHolidays();
    this.loadOfficeLocations();
  }

  loadHolidays(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.markForCheck();

    this.holidaysService.getHolidays(this.selectedYear).subscribe({
      next: (res) => {
        this.holidays = Array.isArray(res) ? res : res?.results || res?.data || [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load holidays.';
        this.cdr.markForCheck();
      },
    });
  }

  private loadOfficeLocations(): void {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({ Authorization: `Token ${token}` });
    this.http
      .get<any>(this.endpoints.officeLocations, { headers })
      .pipe(catchError(() => of([])))
      .subscribe((res) => {
        this.officeLocations = Array.isArray(res) ? res : res?.results || res?.data || [];
        this.cdr.markForCheck();
      });
  }

  get totalLogged(): number {
    return this.holidays.length;
  }

  get upcomingCount(): number {
    return this.holidays.filter((h) => (h.date || '') >= this.todayStr).length;
  }

  get nationalCount(): number {
    return this.holidays.filter((h) => !!h.is_national).length;
  }

  get officeSpecificCount(): number {
    return this.holidays.filter((h) => !h.is_national).length;
  }

  isUpcoming(dateStr: string): boolean {
    return (dateStr || '') >= this.todayStr;
  }

  getMonthAbbr(dateStr: string): string {
    if (!dateStr) return '';
    const m = parseInt(dateStr.split('-')[1], 10) - 1;
    return ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][m] || '';
  }

  getDayNum(dateStr: string): string {
    if (!dateStr) return '';
    return dateStr.split('-')[2] || '';
  }

  getYearNum(dateStr: string): string {
    if (!dateStr) return '';
    return dateStr.split('-')[0] || '';
  }

  getWeekdayName(dateStr: string): string {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map((v) => parseInt(v, 10));
    if (!y || !m || !d) return '';
    const dt = new Date(y, m - 1, d);
    return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dt.getDay()];
  }

  openCreateModal(): void {
    this.newName = '';
    this.newDate = `${this.selectedYear}-01-01`;
    this.newIsNational = true;
    this.newOfficeLocation = null;
    this.newDescription = '';
    this.showCreateModal = true;
    this.cdr.markForCheck();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.cdr.markForCheck();
  }

  submitCreateHoliday(): void {
    this.errorMsg = '';
    this.successMsg = '';

    if (!this.newName.trim() || !this.newDate) {
      this.errorMsg = 'Holiday Name and Date are required.';
      this.cdr.markForCheck();
      return;
    }

    const payload: any = {
      name: this.newName.trim(),
      date: this.newDate,
      is_national: this.newIsNational,
      office_location: this.newIsNational ? null : this.newOfficeLocation,
      description: this.newDescription.trim() || 'Corporate holiday event.',
    };

    this.submitting = true;
    this.cdr.markForCheck();

    this.holidaysService.createHoliday(payload).subscribe({
      next: (res) => {
        this.submitting = false;
        this.showCreateModal = false;
        this.successMsg = res?.message || 'Holiday created successfully!';
        this.cdr.markForCheck();
        this.loadHolidays();
      },
      error: (err) => {
        this.submitting = false;
        this.showCreateModal = false;
        const e = err?.error;
        this.errorMsg =
          e?.detail ||
          (Array.isArray(e?.non_field_errors) ? e.non_field_errors[0] : null) ||
          'Failed to create holiday (Manager/Admin role required).';
        this.cdr.markForCheck();
      },
    });
  }
}
