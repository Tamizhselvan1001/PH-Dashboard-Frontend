import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { HrAttendanceService } from '../../../services/attendance.service';
import { EndPoints } from '../../../Http/endpoints';

@Component({
  selector: 'app-hr-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hr-attendance.html',
  styleUrls: ['./hr-attendance.scss'],
})
export class HrAttendanceComponent implements OnInit {
  loading = true;
  errorMsg = '';

  selectedYear: number;
  selectedMonth: number;
  selectedDepartment = 'All';

  months = [
    { value: 1, label: 'Jan', full: 'January' },
    { value: 2, label: 'Feb', full: 'February' },
    { value: 3, label: 'Mar', full: 'March' },
    { value: 4, label: 'Apr', full: 'April' },
    { value: 5, label: 'May', full: 'May' },
    { value: 6, label: 'Jun', full: 'June' },
    { value: 7, label: 'Jul', full: 'July' },
    { value: 8, label: 'Aug', full: 'August' },
    { value: 9, label: 'Sep', full: 'September' },
    { value: 10, label: 'Oct', full: 'October' },
    { value: 11, label: 'Nov', full: 'November' },
    { value: 12, label: 'Dec', full: 'December' },
  ];
  years: number[] = [];
  departments: { id: string; name: string }[] = [];

  matrixData: any = null;
  days: number[] = [];
  employees: any[] = [];
  holidays: any[] = [];
  holidayDays = new Set<number>();

  private today = new Date();

  constructor(
    private attendanceService: HrAttendanceService,
    private http: HttpClient,
    private endpoints: EndPoints,
    private cdr: ChangeDetectorRef
  ) {
    this.selectedYear = this.today.getFullYear();
    this.selectedMonth = this.today.getMonth() + 1;
    for (let y = this.selectedYear - 2; y <= this.selectedYear + 1; y++) {
      this.years.push(y);
    }
  }

  ngOnInit(): void {
    this.loadInitial();
  }

  loadInitial(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.markForCheck();

    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({ Authorization: `Token ${token}` });

    forkJoin({
      matrix: this.attendanceService.getMonthlyMatrix(
        this.selectedYear,
        this.selectedMonth,
        this.selectedDepartment
      ),
      departments: this.http.get<any[]>(this.endpoints.getDepartments, { headers }),
    }).subscribe({
      next: ({ matrix, departments }) => {
        this.applyMatrixResponse(matrix);
        this.departments = Array.isArray(departments) ? departments : [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load attendance matrix.';
        this.cdr.markForCheck();
      },
    });
  }

  loadMatrix(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.markForCheck();

    this.attendanceService
      .getMonthlyMatrix(this.selectedYear, this.selectedMonth, this.selectedDepartment)
      .subscribe({
        next: (res) => {
          this.applyMatrixResponse(res);
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.loading = false;
          this.errorMsg = err?.error?.detail || 'Failed to load attendance matrix.';
          this.cdr.markForCheck();
        },
      });
  }

  private applyMatrixResponse(res: any): void {
    this.matrixData = res;
    this.days = res?.days || [];
    this.employees = res?.employees || [];
    this.holidays = res?.holidays || [];
    this.holidayDays.clear();
    for (const h of this.holidays) {
      if (h?.date) {
        const d = parseInt(String(h.date).split('-')[2], 10);
        if (!isNaN(d)) this.holidayDays.add(d);
      }
    }
  }

  prevMonth(): void {
    if (this.selectedMonth === 1) {
      this.selectedMonth = 12;
      this.selectedYear--;
    } else {
      this.selectedMonth--;
    }
    this.loadMatrix();
  }

  nextMonth(): void {
    if (this.selectedMonth === 12) {
      this.selectedMonth = 1;
      this.selectedYear++;
    } else {
      this.selectedMonth++;
    }
    this.loadMatrix();
  }

  get selectedMonthShort(): string {
    return this.months.find((m) => m.value === this.selectedMonth)?.label || '';
  }

  get totalEmployees(): number {
    return this.matrixData?.total_employees ?? this.employees.length;
  }

  get effectiveWorkdays(): number {
    return Math.max(0, this.days.length - this.holidays.length);
  }

  getWeekdayShort(day: number): string {
    const dt = new Date(this.selectedYear, this.selectedMonth - 1, day);
    return ['S', 'M', 'T', 'W', 'T', 'F', 'S'][dt.getDay()];
  }

  isSunday(day: number): boolean {
    const dt = new Date(this.selectedYear, this.selectedMonth - 1, day);
    return dt.getDay() === 0;
  }

  isHoliday(day: number): boolean {
    return this.holidayDays.has(day);
  }

  isToday(day: number): boolean {
    return (
      this.selectedYear === this.today.getFullYear() &&
      this.selectedMonth === this.today.getMonth() + 1 &&
      day === this.today.getDate()
    );
  }

  getDisplayCode(status: string): string {
    if (!status) return '';
    if (status === 'WH' || status === 'WFH') return 'W';
    return status;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'P':
        return 'cell-present';
      case 'A':
        return 'cell-absent';
      case 'WFH':
        return 'cell-wfh';
      case 'WH':
        return 'cell-wh';
      case 'H':
        return 'cell-holiday';
      case 'L':
        return 'cell-late';
      case 'HD':
        return 'cell-halfday';
      case 'EL':
        return 'cell-early';
      default:
        return 'cell-empty';
    }
  }

  exportCSV(): void {
    if (!this.employees.length) return;
    const header = ['Emp ID', 'Name', 'Department', ...this.days.map((d) => String(d))];
    const rows = this.employees.map((emp) => [
      emp.emp_id,
      `"${(emp.name || '').replace(/"/g, '""')}"`,
      `"${(emp.department || '').replace(/"/g, '""')}"`,
      ...this.days.map((d) => emp.row?.[String(d)] || ''),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-matrix-${this.selectedYear}-${String(this.selectedMonth).padStart(2, '0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  printMatrix(): void {
    window.print();
  }
}
