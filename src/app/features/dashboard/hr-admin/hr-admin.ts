import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { HrAdminService } from '../../../services/admin.service';

@Component({
  selector: 'app-hr-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hr-admin.html',
  styleUrls: ['./hr-admin.scss'],
})
export class HrAdminComponent implements OnInit {
  loading = true;
  submitting = false;
  errorMsg = '';
  successMsg = '';

  // Filters
  filterYear: number;
  filterMonth: number;
  filterEmpId = '';
  filterDepartment = '';
  filterStatus = '';

  months = [
    { value: 1, label: 'Jan' },
    { value: 2, label: 'Feb' },
    { value: 3, label: 'Mar' },
    { value: 4, label: 'Apr' },
    { value: 5, label: 'May' },
    { value: 6, label: 'Jun' },
    { value: 7, label: 'Jul' },
    { value: 8, label: 'Aug' },
    { value: 9, label: 'Sep' },
    { value: 10, label: 'Oct' },
    { value: 11, label: 'Nov' },
    { value: 12, label: 'Dec' },
  ];

  statusOptions = [
    { value: 'P', label: 'Present' },
    { value: 'A', label: 'Absent' },
    { value: 'WFH', label: 'WFH' },
    { value: 'L', label: 'Late' },
    { value: 'HD', label: 'Half Day' },
    { value: 'H', label: 'Holiday' },
    { value: 'WH', label: 'Weekly Off' },
  ];

  employees: any[] = [];
  records: any[] = [];

  // Pagination
  page = 1;
  pageSize = 20;
  totalCount = 0;
  totalPages = 1;
  pageSizeOptions = [10, 20, 50, 100];

  // Compose / Edit Modal
  showModal = false;
  isEditMode = false;
  modalEmpId = '';
  modalDate = '';
  modalStatus = 'P';
  modalInTime = '09:30';
  modalOutTime = '';
  modalNotes = '';

  private todayStr: string;

  constructor(
    private adminService: HrAdminService,
    private cdr: ChangeDetectorRef
  ) {
    const now = new Date();
    this.filterYear = now.getFullYear();
    this.filterMonth = now.getMonth() + 1;
    this.todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }

  ngOnInit(): void {
    this.loadInitial();
  }

  private buildParams(): any {
    const params: any = {
      page: this.page,
      page_size: this.pageSize,
    };
    if (this.filterYear) params.year = this.filterYear;
    if (this.filterMonth) params.month = this.filterMonth;
    if (this.filterEmpId.trim()) params.emp_id = this.filterEmpId.trim();
    if (this.filterDepartment.trim()) params.department = this.filterDepartment.trim();
    if (this.filterStatus) params.status = this.filterStatus;
    return params;
  }

  private applyRecordsResponse(res: any): void {
    if (Array.isArray(res)) {
      this.records = res;
      this.totalCount = res.length;
      this.totalPages = 1;
      this.page = 1;
    } else {
      this.records = res?.results || [];
      this.totalCount = res?.count ?? this.records.length;
      this.totalPages = Math.max(1, res?.total_pages ?? 1);
      this.page = res?.page ?? this.page;
    }
  }

  loadInitial(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    forkJoin({
      employees: this.adminService.getEmployees().pipe(catchError(() => of([]))),
      records: this.adminService.getAttendanceList(this.buildParams()),
    }).subscribe({
      next: ({ employees, records }) => {
        this.employees = Array.isArray(employees)
          ? employees
          : employees?.results || employees?.data || [];
        this.applyRecordsResponse(records);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load attendance records.';
        this.cdr.detectChanges();
      },
    });
  }

  loadRecords(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    this.adminService.getAttendanceList(this.buildParams()).subscribe({
      next: (res) => {
        this.applyRecordsResponse(res);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load attendance records.';
        this.cdr.detectChanges();
      },
    });
  }

  applyFilters(): void {
    this.page = 1;
    this.loadRecords();
  }

  onPageSizeChange(): void {
    this.page = 1;
    this.loadRecords();
  }

  changePage(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages || newPage === this.page) return;
    this.page = newPage;
    this.loadRecords();
  }

  get rangeStart(): number {
    if (!this.totalCount) return 0;
    return (this.page - 1) * this.pageSize + 1;
  }

  get rangeEnd(): number {
    return Math.min(this.page * this.pageSize, this.totalCount);
  }

  resetFilters(): void {
    const now = new Date();
    this.filterYear = now.getFullYear();
    this.filterMonth = now.getMonth() + 1;
    this.filterEmpId = '';
    this.filterDepartment = '';
    this.filterStatus = '';
    this.page = 1;
    this.loadRecords();
  }

  get selectedMonthLabel(): string {
    return this.months.find((m) => m.value === this.filterMonth)?.label || '';
  }

  // ── Modal Actions ───────────────────────────────────────────────────
  openAddModal(): void {
    this.isEditMode = false;
    this.modalEmpId = '';
    this.modalDate = this.todayStr;
    this.modalStatus = 'P';
    this.modalInTime = '09:30';
    this.modalOutTime = ''; // Optional: leave blank by default
    this.modalNotes = '';
    this.showModal = true;
    this.cdr.detectChanges();
  }

  openEditModal(rec: any): void {
    this.isEditMode = true;
    this.modalEmpId = rec.employee_id;
    this.modalDate = rec.date;
    this.modalStatus = rec.status || 'P';
    this.modalInTime = rec.in_time ? String(rec.in_time).slice(0, 5) : '09:30';
    this.modalOutTime = rec.out_time ? String(rec.out_time).slice(0, 5) : '';
    this.modalNotes = rec.notes || '';
    this.showModal = true;
    this.cdr.detectChanges();
  }

  closeModal(): void {
    this.showModal = false;
    this.cdr.detectChanges();
  }

  submitAdjustment(): void {
    this.errorMsg = '';
    this.successMsg = '';

    if (!this.modalEmpId || !this.modalDate || !this.modalInTime) {
      this.errorMsg = 'Employee, Date, and Check-In time are required.';
      this.cdr.detectChanges();
      return;
    }

    const payload: any = {
      emp_id: this.modalEmpId,
      date: this.modalDate,
      status: this.modalStatus,
      in_time: this.modalInTime,
      notes: this.modalNotes.trim(),
    };

    // Check-out is optional: only send if user entered it
    if (this.modalOutTime) {
      payload.out_time = this.modalOutTime;
    }

    this.submitting = true;
    this.cdr.detectChanges();

    this.adminService.editAttendance(payload).subscribe({
      next: (res) => {
        this.submitting = false;
        this.showModal = false;
        this.successMsg = res?.detail || 'Attendance saved successfully!';
        this.cdr.detectChanges();
        this.loadRecords();
      },
      error: (err) => {
        this.submitting = false;
        this.showModal = false;
        this.errorMsg = err?.error?.detail || 'Failed to save attendance.';
        this.cdr.detectChanges();
      },
    });
  }

  // ── Formatting Helpers ──────────────────────────────────────────────
  getWeekdayShort(dateStr: string): string {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map((v) => parseInt(v, 10));
    if (!y || !m || !d) return '';
    return ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][new Date(y, m - 1, d).getDay()];
  }

  getMonthDay(dateStr: string): string {
    if (!dateStr) return '';
    const [, m, d] = dateStr.split('-');
    const monthName = this.months.find((x) => x.value === parseInt(m, 10))?.label || m;
    return `${monthName} ${d}`;
  }

  brokenAvatars = new Set<string>();

  markAvatarBroken(key: string): void {
    this.brokenAvatars.add(key);
    this.cdr.detectChanges();
  }

  getInitial(name: string): string {
    return (name || 'E').trim().charAt(0).toUpperCase();
  }

  getStatusLabel(code: string): string {
    return this.statusOptions.find((s) => s.value === code)?.label?.toUpperCase() || code;
  }

  getStatusClass(code: string): string {
    switch (code) {
      case 'P':
        return 'badge-present';
      case 'A':
        return 'badge-absent';
      case 'WFH':
        return 'badge-wfh';
      case 'L':
        return 'badge-late';
      case 'HD':
        return 'badge-halfday';
      default:
        return 'badge-neutral';
    }
  }

  formatTime(timeStr: string | null | undefined): string {
    if (!timeStr) return '-';
    const parts = String(timeStr).split(':');
    if (parts.length < 2) return timeStr;
    let h = parseInt(parts[0], 10);
    const m = parts[1];
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }
}
