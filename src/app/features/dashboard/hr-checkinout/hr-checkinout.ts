import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { HrAttendanceService } from '../../../services/attendance.service';
import { HrAdminService } from '../../../services/admin.service';

@Component({
  selector: 'app-hr-checkinout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hr-checkinout.html',
  styleUrls: ['./hr-checkinout.scss'],
})
export class HrCheckinoutComponent implements OnInit {
  loading = true;
  exportingExcel = false;
  exportingCsv = false;
  errorMsg = '';

  employees: any[] = [];
  allRecords: any[] = [];
  totalCount = 0;

  // Filters
  selectedEmployee = '';
  fromDate = '';
  toDate = '';
  selectedMonth: number | '' = '';
  selectedYear: number | '' = '';

  months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];
  years: number[] = [];

  // Pagination
  pageSize = 15;
  currentPage = 1;
  pageSizeOptions = [15, 25, 50, 100];

  constructor(
    private attendanceService: HrAttendanceService,
    private adminService: HrAdminService,
    private cdr: ChangeDetectorRef
  ) {
    const currentYear = new Date().getFullYear();
    for (let y = currentYear - 2; y <= currentYear + 1; y++) {
      this.years.push(y);
    }
  }

  ngOnInit(): void {
    this.loadInitial();
  }

  private buildFilters(): any {
    const filters: any = {};
    if (this.selectedEmployee) filters.employee = this.selectedEmployee;
    if (this.fromDate) filters.from_date = this.fromDate;
    if (this.toDate) filters.to_date = this.toDate;
    if (this.selectedMonth) filters.month = this.selectedMonth;
    if (this.selectedYear) filters.year = this.selectedYear;
    return filters;
  }

  loadInitial(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    forkJoin({
      employees: this.adminService.getEmployees().pipe(catchError(() => of([]))),
      checkinout: this.attendanceService.getCheckinoutList(this.buildFilters()),
    }).subscribe({
      next: ({ employees, checkinout }) => {
        this.employees = Array.isArray(employees)
          ? employees
          : employees?.results || employees?.data || [];
        this.applyRecordsResponse(checkinout);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load check in/out logs.';
        this.cdr.detectChanges();
      },
    });
  }

  loadLogs(): void {
    this.loading = true;
    this.errorMsg = '';
    this.currentPage = 1;
    this.cdr.detectChanges();

    this.attendanceService.getCheckinoutList(this.buildFilters()).subscribe({
      next: (res) => {
        this.applyRecordsResponse(res);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load check in/out logs.';
        this.cdr.detectChanges();
      },
    });
  }

  private applyRecordsResponse(res: any): void {
    this.allRecords = res?.data || [];
    this.totalCount = res?.count ?? this.allRecords.length;
    this.currentPage = 1;
  }

  resetFilters(): void {
    this.selectedEmployee = '';
    this.fromDate = '';
    this.toDate = '';
    this.selectedMonth = '';
    this.selectedYear = '';
    this.loadLogs();
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.cdr.detectChanges();
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.cdr.detectChanges();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.cdr.detectChanges();
    }
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.allRecords.length / this.pageSize));
  }

  get pagedRecords(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.allRecords.slice(start, start + this.pageSize);
  }

  get rangeStart(): number {
    if (!this.allRecords.length) return 0;
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get rangeEnd(): number {
    return Math.min(this.currentPage * this.pageSize, this.allRecords.length);
  }

  brokenAvatars = new Set<string>();

  markAvatarBroken(key: string): void {
    this.brokenAvatars.add(key);
    this.cdr.detectChanges();
  }

  getInitials(employeeLabel: string): string {
    if (!employeeLabel) return 'PH';
    const prefix = employeeLabel.split(' - ')[0]?.trim() || '';
    return prefix.slice(0, 2).toUpperCase() || 'PH';
  }

  exportExcel(): void {
    this.exportingExcel = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    this.attendanceService.exportCheckinoutExcel(this.buildFilters()).subscribe({
      next: (blob) => {
        this.exportingExcel = false;
        this.triggerDownload(blob, 'checkin_out_logs.xlsx');
        this.cdr.detectChanges();
      },
      error: () => {
        this.exportingExcel = false;
        this.errorMsg = 'Failed to export Excel file.';
        this.cdr.detectChanges();
      },
    });
  }

  exportCSV(): void {
    this.exportingCsv = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    this.attendanceService.exportCheckinoutCSV(this.buildFilters()).subscribe({
      next: (blob) => {
        this.exportingCsv = false;
        this.triggerDownload(blob, 'checkin_out_logs.csv');
        this.cdr.detectChanges();
      },
      error: () => {
        this.exportingCsv = false;
        this.errorMsg = 'Failed to export CSV file.';
        this.cdr.detectChanges();
      },
    });
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
