import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HrWfhService } from '../../../services/wfh.service';

@Component({
  selector: 'app-wfh-request',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './wfh-request.html',
  styleUrls: ['./wfh-request.scss'],
})
export class WfhRequestComponent implements OnInit {
  loading = true;
  submitting = false;

  errorMsg = '';
  successMsg = '';

  wfhRequests: any[] = [];
  empId = '';
  wfhDate = '';
  reason = '';

  constructor(
    private wfhService: HrWfhService,
    private cdr: ChangeDetectorRef
  ) {
    this.empId = localStorage.getItem('emp_id') || '';
    if (!this.empId) {
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        this.empId = user?.emp_id || '';
      } catch {
        this.empId = '';
      }
    }
  }

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading = true;
    this.errorMsg = '';
    this.cdr.detectChanges();

    this.wfhService.getWFHRequests().subscribe({
      next: (res) => {
        this.wfhRequests = Array.isArray(res) ? res : res?.results || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.detail || 'Failed to load WFH requests.';
        this.cdr.detectChanges();
      },
    });
  }

  onSubmit(): void {
    this.errorMsg = '';
    this.successMsg = '';

    if (!this.wfhDate || !this.reason.trim()) {
      this.errorMsg = 'Please select a Date and enter a Reason.';
      this.cdr.detectChanges();
      return;
    }

    const payload = {
      emp_id: this.empId,
      date: this.wfhDate,
      reason: this.reason.trim(),
    };

    this.submitting = true;
    this.cdr.detectChanges();

    this.wfhService.createWFHRequest(payload).subscribe({
      next: () => {
        this.submitting = false;
        this.successMsg = 'Work From Home request submitted successfully!';
        this.wfhDate = '';
        this.reason = '';
        this.cdr.detectChanges();
        this.loadRequests();
      },
      error: (err) => {
        this.submitting = false;
        this.errorMsg = this.extractError(err, 'Failed to submit WFH request.');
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
