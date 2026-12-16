import { HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class EndPoints {
  specialdaySourceList<T>(
    specialdaySourceList: any,
    arg1: { headers: HttpHeaders }
  ): import('rxjs').Observable<string[]> {
    throw new Error('Method not implemented.');
  }
  // signup: string;
  userProfile(userProfile: any, arg1: { headers: HttpHeaders }) {
    throw new Error('Method not implemented.');
  }
  private resolveServerUrl(): string {
    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const base = isLocalHost ? 'http://127.0.0.1:8000/' : environment.apiBaseUrl;
    return base.endsWith('/') ? base : `${base}/`;
  }

  // Base API URL: always uses local Django when running on localhost/127.0.0.1
  serverUrl = this.resolveServerUrl();

/** Login endpoint */
  get login() {
    return this.serverUrl + 'accounts/login/';
  }

  /** signup endpoint */
  get signup() {
    return this.serverUrl + 'accounts/create/';
  }

   /** Logout endpoint */
  get logout() {
    return this.serverUrl + 'accounts/logout/';
  }

  /** Me — current user profile */
  get me() {
    return this.serverUrl + 'accounts/me/';
  }

  /** Users list endpoint */
  get userList() {
    return this.serverUrl + 'accounts/create/';
  }

  /** User update endpoint */
  get userUpdate() {
    return this.serverUrl + 'accounts/me/';
  }

  /** Change password endpoint (requires current password) */
  get changePassword() {
    return this.serverUrl + 'accounts/me/change-password/';
  }

  /** Reset password endpoint (admin reset, no current password needed) */
  get resetPassword() {
    return this.serverUrl + 'accounts/reset-password/';
  }

  // Dashboard
  get hrDashboard() {
    return this.serverUrl + 'hr/dashboard/';
  }

  // Break Management
  get breakStart() {
    return this.serverUrl + 'hr/breaks/start/';
  }

  get breakEnd() {
    return this.serverUrl + 'hr/breaks/end/';
  }

  get breakToday() {
    return this.serverUrl + 'hr/breaks/today/';
  }

  get adminBreakMonitoring() {
    return this.serverUrl + 'hr/admin/breaks/monitoring/';
  }

  // Attendance
  get markAttendance() {
    return this.serverUrl + 'hr/attendance/mark/';
  }

  get checkinoutList() {
    return this.serverUrl + 'hr/attendance/checkin-out/';
  }

  get markExit() {
    return this.serverUrl + 'hr/attendance/mark-exit/';
  }

  get monthlyAttendanceMatrix() {
    return this.serverUrl + 'hr/attendance/monthly-matrix/';
  }

  // Leave Management
  get leaveTypes() {
    return this.serverUrl + 'hr/leaves/types/';
  }

  get leaves() {
    return this.serverUrl + 'hr/leaves/';
  }

  get leaveDetail() {
    return this.serverUrl + 'hr/leaves/'; // Base URL for detail
  }

  // WFH Management
  get wfhRequests() {
    return this.serverUrl + 'hr/wfh/';
  }

  // Approvals
  get pendingApprovals() {
    return this.serverUrl + 'hr/approvals/pending/';
  }

  get approvalHistory() {
    return this.serverUrl + 'hr/approvals/history/';
  }

  get approveRejectLeave() {
    return this.serverUrl + 'hr/leaves/'; // Base URL for approve/reject
  }

  get approveRejectWFH() {
    return this.serverUrl + 'hr/wfh/'; // Base URL for approve/reject
  }

  // Admin
  get adminAttendanceList() {
    return this.serverUrl + 'hr/admin/attendance/';
  }

  get adminAttendanceEdit() {
    return this.serverUrl + 'hr/admin/attendance/edit/';
  }

  get adminEmployees() {
    return this.serverUrl + 'hr/admin/employees/';
  }

  get employeeListCreate() {
    return this.serverUrl + 'hr/employee/';
  }

  get employeeDetail() {
    return this.serverUrl + 'hr/employee/';
  }

  get employeeDocumentDelete() {
    return this.serverUrl + 'hr/employee/documents/';
  }

  get officeLocations() {
    return this.serverUrl + 'hr/office-locations/';
  }

  get rolesList() {
    return this.serverUrl + 'hr/roles/';
  }

  // Reports
  get attendanceReport() {
    return this.serverUrl + 'hr/reports/attendance/';
  }

  // Holidays
  get holidays() {
    return this.serverUrl + 'hr/holidays/';
  }

  // Announcements
  get announcements() {
    return this.serverUrl + 'hr/announcements/';
  }

  get announcementsBulkImport() {
    return this.serverUrl + 'hr/announcements/bulk-import/';
  }

  get announcementsBulkTemplate() {
    return this.serverUrl + 'hr/announcements/bulk-template/';
  }

  get payrollBase() {
    return this.serverUrl + 'payroll/';
  }

  // HR Monitoring
  get hrMonitoring() {
    return this.serverUrl + 'hr/daily-monitoring/';
  }

  // HR Monitoring
  get salaryAttendanceSummary() {
    return this.serverUrl + 'hr/admin/salary/summary/';
  }

  get emergencyWFH() {
    return this.serverUrl + 'hr/wfh/emergency/';
  }

  get getDepartments () {
    return this.serverUrl + 'hr/departments/';
  }

  get timesheetMatrix() {
    return this.serverUrl + 'hr/timesheet/my/matrix/';
  }

  get hrTimesheetMatrix() {
    return this.serverUrl + 'hr/timesheet/hr/matrix/';
  }

  get hrTimesheetMatrixExport() {
    return this.serverUrl + 'hr/timesheet/hr/matrix/export/';
  }

  get teleCrmBase() {
    return this.serverUrl + 'tele-crm/';
  }

  get exitBase() {
    return this.serverUrl + 'exit/';
  }

  get appraisalBase() {
    return this.serverUrl + 'appraisal/';
  }

  get lettersBase() {
    return this.serverUrl + 'letters/';
  }

  get policiesBase() {
    return this.serverUrl + 'policies/';
  }
}