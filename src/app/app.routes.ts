import { Routes } from '@angular/router';
import { AuthGuard } from './services/auth.guard';
import { DesktopOnlyGuard } from './services/desktop-only.guard';

export const routes: Routes = [
  // Default → redirect to login
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  // Desktop-only warning page (redirect inside dashboard shell so side menu remains accessible)
  {
    path: 'desktop-only',
    redirectTo: 'dashboard/desktop-only',
    pathMatch: 'full',
  },
  // Login (public)
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.LoginComponent),
  },
  // Protected Dashboard Shell
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
    loadComponent: () =>
      import('./features/dashboard/layout/dashboard-layout').then(
        (m) => m.DashboardLayoutComponent
      ),
    children: [
      {
        path: '',
        redirectTo: 'hr-dashboard',
        pathMatch: 'full',
      },
      {
        path: 'desktop-only',
        loadComponent: () =>
          import('./features/desktop-only/desktop-only').then((m) => m.DesktopOnlyComponent),
      },
      {
        path: 'hr-dashboard',
        canActivate: [DesktopOnlyGuard],
        loadComponent: () =>
          import('./features/dashboard/hr-dashboard/hr-dashboard').then(
            (m) => m.HrDashboardComponent
          ),
      },
      {
        path: 'hr-attendance',
        loadComponent: () =>
          import('./features/dashboard/hr-attendance/hr-attendance').then(
            (m) => m.HrAttendanceComponent
          ),
      },
      {
        path: 'hr-checkinout',
        loadComponent: () =>
          import('./features/dashboard/hr-checkinout/hr-checkinout').then(
            (m) => m.HrCheckinoutComponent
          ),
      },
      {
        path: 'hr-holidays',
        loadComponent: () =>
          import('./features/dashboard/hr-holidays/hr-holidays').then(
            (m) => m.HrHolidaysComponent
          ),
      },
      {
        path: 'hr-admin',
        loadComponent: () =>
          import('./features/dashboard/hr-admin/hr-admin').then(
            (m) => m.HrAdminComponent
          ),
      },
      {
        path: 'hr-monitoring',
        loadComponent: () =>
          import('./features/dashboard/hr-monitoring/hr-monitoring').then(
            (m) => m.HrMonitoringComponent
          ),
      },
      {
        path: 'hr-break-monitoring',
        loadComponent: () =>
          import('./features/dashboard/hr-break-monitoring/hr-break-monitoring').then(
            (m) => m.HrBreakMonitoringComponent
          ),
      },
      {
        path: 'lead-upload',
        loadComponent: () =>
          import('./features/leads/lead-upload/lead-upload').then(
            (m) => m.LeadUploadComponent
          ),
      },
      {
        path: 'lead-show',
        loadComponent: () =>
          import('./features/leads/lead-show/lead-show').then(
            (m) => m.LeadShowComponent
          ),
      },
      {
        path: 'call-history',
        loadComponent: () =>
          import('./features/leads/call-history/call-history').then(
            (m) => m.CallHistoryComponent
          ),
      },
      {
        path: 'lead-history',
        loadComponent: () =>
          import('./features/leads/lead-history/lead-history').then(
            (m) => m.LeadHistoryComponent
          ),
      },
      {
        path: 'leave-request',
        loadComponent: () =>
          import('./features/dashboard/leave-request/leave-request').then(
            (m) => m.LeaveRequestComponent
          ),
      },
      {
        path: 'wfh-request',
        loadComponent: () =>
          import('./features/dashboard/wfh-request/wfh-request').then(
            (m) => m.WfhRequestComponent
          ),
      },
      {
        path: 'approvals',
        loadComponent: () =>
          import('./features/dashboard/approvals/approvals').then(
            (m) => m.ApprovalsComponent
          ),
      },
      {
        path: 'tasks',
        loadComponent: () =>
          import('./features/tasks/task-workspace/task-workspace').then(
            (m) => m.TaskWorkspaceComponent
          ),
      },
      {
        path: 'hr-employee-create',
        loadComponent: () =>
          import('./features/dashboard/hr-employee-create/hr-employee-create').then(
            (m) => m.HrEmployeeCreateComponent
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/dashboard/profile/profile').then(
            (m) => m.ProfileComponent
          ),
      },
    ],
  },
  // Fallback
  { path: '**', redirectTo: 'login' },
];
