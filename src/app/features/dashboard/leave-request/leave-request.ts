import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { HrLeaveService } from '../../../services/leave.service';

@Component({
  selector: 'app-leave-request',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leave-request.html',
  styleUrls: ['./leave-request.scss'],
})
export class LeaveRequestComponent implements OnInit {
  loading = true;
  submitting = false;
  deletingId: number | null = null;

  errorMsg = '';
  successMsg = '';

  leaveTypes: any[] = [];
  leaves: any[] = [];

  // Form fields
  selectedLeaveType: number | null = null;
  startDate = '';
  endDate = '';
  days = 1;
  reason = '';
  selectedFile: File | null = null;

  constructor(
    private leaveService: HrLeaveService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    const empId = localStorage.getItem('emp_id') || '';

    forkJoin({
      types: this.leaveService.getLeaveTypes(),
      leaves: this.leaveService.getLeaves(empId),
    }).subscribe({
      next: ({ types, leaves }) => {
        this.leaveTypes = Array.isArray(types) ? types : types?.results || [];
        this.leaves = Array.isArray(leaves) ? leaves : leaves?.results || [];
        if (this.leaveTypes.length && !this.selectedLeaveType) {
          this.selectedLeaveType = this.leaveTypes[0].id;
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load leave requests.';
        this.cdr.detectChanges();
      },
    });
  }

  onDateChange(): void {
    // UX preview only — backend remains authoritative for leave day calculation
    if (this.startDate && this.endDate) {
      const start = new Date(this.startDate);
      const end = new Date(this.endDate);
      if (end >= start) {
        const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        this.days = diff;
      } else {
        this.days = 0;
      }
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] || null;
  }

  onSubmit(): void {
    this.errorMsg = '';
    this.successMsg = '';

    if (!this.selectedLeaveType || !this.startDate || !this.endDate || !this.reason.trim()) {
      this.errorMsg = 'Please fill in Leave Type, Start Date, End Date, and Reason.';
      this.cdr.detectChanges();
      return;
    }

    if (new Date(this.endDate) < new Date(this.startDate)) {
      this.errorMsg = 'End Date cannot be earlier than Start Date.';
      this.cdr.detectChanges();
      return;
    }

    const formData = new FormData();
    formData.append('leave_type', String(this.selectedLeaveType));
    formData.append('start_date', this.startDate);
    formData.append('end_date', this.endDate);
    formData.append('days', String(this.days));
    formData.append('reason', this.reason.trim());
    if (this.selectedFile) {
      formData.append('attachment', this.selectedFile);
    }

    this.submitting = true;
    this.cdr.detectChanges();

    this.leaveService.createLeave(formData).subscribe({
      next: () => {
        this.submitting = false;
        this.successMsg = 'Leave request submitted successfully!';
        this.startDate = '';
        this.endDate = '';
        this.days = 1;
        this.reason = '';
        this.selectedFile = null;
        this.cdr.detectChanges();
        this.loadData();
      },
      error: (err) => {
        this.submitting = false;
        this.errorMsg = this.extractError(err, 'Failed to submit leave request.');
        this.cdr.detectChanges();
      },
    });
  }

  onCancelLeave(id: number): void {
    this.deletingId = id;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.detectChanges();

    this.leaveService.deleteLeave(id).subscribe({
      next: () => {
        this.deletingId = null;
        this.successMsg = 'Leave request cancelled.';
        this.cdr.detectChanges();
        this.loadData();
      },
      error: (err) => {
        this.deletingId = null;
        this.errorMsg = this.extractError(err, 'Unable to cancel leave request.');
        this.cdr.detectChanges();
      },
    });
  }

  private extractError(err: any, fallback: string): string {
    const e = err?.error;
    if (!e) return fallback;
    if (typeof e === 'string') return e;
    if (e.detail) return e.detail;
    if (Array.isArray(e.non_field_errors)) return e.non_field_errors[0];
    const firstKey = Object.keys(e)[0];
    if (firstKey) {
      const val = e[firstKey];
      return Array.isArray(val) ? `${firstKey}: ${val[0]}` : String(val);
    }
    return fallback;
  }
}
