import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HrBreakService } from '../../../services/break.service';

@Component({
  selector: 'app-hr-break-monitoring',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './hr-break-monitoring.html',
  styleUrls: ['./hr-break-monitoring.scss'],
})
export class HrBreakMonitoringComponent implements OnInit, OnDestroy {
  loading = true;
  errorMsg = '';

  selectedDate = '';
  searchQuery = '';
  statusFilter = '';

  stats: any = null;
  employees: any[] = [];

  // Break Logs Modal
  showLogsModal = false;
  selectedEmployee: any = null;

  private refreshTimer: any = null;

  constructor(
    private breakService: HrBreakService,
    private cdr: ChangeDetectorRef
  ) {
    const now = new Date();
    this.selectedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')}`;
  }

  ngOnInit(): void {
    this.loadMonitoring();
    this.refreshTimer = setInterval(() => this.loadMonitoring(true), 60000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
    }
  }

  loadMonitoring(silent = false): void {
    if (!silent) {
      this.loading = true;
    }
    this.errorMsg = '';
    this.cdr.detectChanges();

    const filters: any = { date: this.selectedDate };
    if (this.searchQuery.trim()) filters.search = this.searchQuery.trim();
    if (this.statusFilter) filters.status_filter = this.statusFilter;

    this.breakService.getAdminBreakMonitoring(filters).subscribe({
      next: (res) => {
        this.stats = res?.stats || null;
        this.employees = res?.employees || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load break monitoring data.';
        this.cdr.detectChanges();
      },
    });
  }

  brokenAvatars = new Set<string>();

  markAvatarBroken(key: string): void {
    this.brokenAvatars.add(key);
    this.cdr.detectChanges();
  }

  getInitial(name: string): string {
    return (name || 'E').trim().charAt(0).toUpperCase();
  }

  getNetHours(netMinutes: number): string {
    return ((netMinutes || 0) / 60).toFixed(1);
  }

  getNetPercent(netMinutes: number): number {
    return Math.min(100, Math.round(((netMinutes || 0) / 480) * 100));
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'WORKING':
        return 'Working';
      case 'ON_BREAK':
        return 'On Break';
      case 'CHECKED_OUT':
        return 'Checked Out';
      default:
        return 'Not Checked In';
    }
  }

  openLogsModal(emp: any): void {
    this.selectedEmployee = emp;
    this.showLogsModal = true;
    this.cdr.detectChanges();
  }

  closeLogsModal(): void {
    this.showLogsModal = false;
    this.selectedEmployee = null;
    this.cdr.detectChanges();
  }

  formatBreakType(type: string): string {
    switch (type) {
      case 'mrg_tea':
        return 'Morning Tea';
      case 'lunch':
        return 'Lunch Break';
      case 'eve_tea':
        return 'Evening Tea';
      default:
        return 'Other';
    }
  }
}
