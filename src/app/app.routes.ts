import { Routes } from '@angular/router';
import { AuthGuard } from './services/auth.guard';
import { DesktopOnlyGuard } from './services/desktop-only.guard';
import { roleGuard, teleCrmRoleGuard } from './guards/tele-crm-role.guard';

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
        canActivate: [roleGuard(['Admin', 'Management', 'HR'])],
        loadComponent: () =>
          import('./features/dashboard/hr-checkinout/hr-checkinout').then(
            (m) => m.HrCheckinoutComponent
          ),
      },
      {
        path: 'hr-holidays',
        canActivate: [roleGuard(['Admin', 'Management', 'HR'])],
        loadComponent: () =>
          import('./features/dashboard/hr-holidays/hr-holidays').then(
            (m) => m.HrHolidaysComponent
          ),
      },
      {
        path: 'hr-announcements',
        canActivate: [roleGuard(['Admin', 'Management'])],
        loadComponent: () =>
          import('./features/dashboard/hr-announcements/hr-announcements').then(
            (m) => m.HrAnnouncementsComponent
          ),
      },
      {
        path: 'hr-admin',
        canActivate: [roleGuard(['Admin', 'Management', 'HR'])],
        loadComponent: () =>
          import('./features/dashboard/hr-admin/hr-admin').then(
            (m) => m.HrAdminComponent
          ),
      },
      {
        path: 'hr-monitoring',
        canActivate: [roleGuard(['Admin', 'Management', 'HR'])],
        loadComponent: () =>
          import('./features/dashboard/hr-monitoring/hr-monitoring').then(
            (m) => m.HrMonitoringComponent
          ),
      },
      {
        path: 'hr-break-monitoring',
        canActivate: [roleGuard(['Admin', 'Management', 'HR'])],
        loadComponent: () =>
          import('./features/dashboard/hr-break-monitoring/hr-break-monitoring').then(
            (m) => m.HrBreakMonitoringComponent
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
        canActivate: [roleGuard(['Admin', 'Management', 'HR'])],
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
        canActivate: [roleGuard(['Admin', 'Management', 'HR'])],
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
      // Asset Management
      {
        path: 'assets/dashboard',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-dashboard/asset-dashboard').then(
            (m) => m.AssetDashboardComponent
          ),
      },
      {
        path: 'assets/inventory',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-inventory/asset-inventory').then(
            (m) => m.AssetInventoryComponent
          ),
      },
      {
        path: 'assets/allocations',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-allocations/asset-allocations').then(
            (m) => m.AssetAllocationsComponent
          ),
      },
      {
        path: 'assets/transfers',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-transfers/asset-transfers').then(
            (m) => m.AssetTransfersComponent
          ),
      },
      {
        path: 'assets/returns',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-returns/asset-returns').then(
            (m) => m.AssetReturnsComponent
          ),
      },
      {
        path: 'assets/maintenance',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-maintenance/asset-maintenance').then(
            (m) => m.AssetMaintenanceComponent
          ),
      },
      {
        path: 'assets/audit',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-audit/asset-audit').then(
            (m) => m.AssetAuditComponent
          ),
      },
      {
        path: 'assets/history',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-history/asset-history').then(
            (m) => m.AssetHistoryComponent
          ),
      },
      {
        path: 'assets/reports',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-reports/asset-reports').then(
            (m) => m.AssetReportsComponent
          ),
      },
      {
        path: 'assets/settings',
        canActivate: [roleGuard(['Admin', 'Management', 'Asset Manager'])],
        loadComponent: () =>
          import('./features/assets/asset-settings/asset-settings').then(
            (m) => m.AssetSettingsComponent
          ),
      },
      {
        path: 'assets/my-assets',
        loadComponent: () =>
          import('./features/assets/my-assets/my-assets').then(
            (m) => m.MyAssetsComponent
          ),
      },
      // Payroll & Payslips
      {
        path: 'payroll/dashboard',
        canActivate: [roleGuard(['Management'])],
        loadComponent: () =>
          import('./features/payroll/payroll-dashboard/payroll-dashboard').then(
            (m) => m.PayrollDashboardComponent
          ),
      },
      {
        path: 'payroll/salaries',
        canActivate: [roleGuard(['Management'])],
        loadComponent: () =>
          import('./features/payroll/payroll-salaries/payroll-salaries').then(
            (m) => m.PayrollSalariesComponent
          ),
      },
      {
        path: 'payroll/runs',
        canActivate: [roleGuard(['Management'])],
        loadComponent: () =>
          import('./features/payroll/payroll-runs/payroll-runs').then(
            (m) => m.PayrollRunsComponent
          ),
      },
      {
        path: 'payroll/loans',
        canActivate: [roleGuard(['Management'])],
        loadComponent: () =>
          import('./features/payroll/payroll-loans/payroll-loans').then(
            (m) => m.PayrollLoansComponent
          ),
      },
      {
        path: 'payroll/settings',
        canActivate: [roleGuard(['Management'])],
        loadComponent: () =>
          import('./features/payroll/payroll-settings/payroll-settings').then(
            (m) => m.PayrollSettingsComponent
          ),
      },
      {
        path: 'payroll/lop-approvals',
        canActivate: [roleGuard(['HR', 'Management'])],
        loadComponent: () =>
          import('./features/payroll/payroll-lop-approvals/payroll-lop-approvals').then(
            (m) => m.PayrollLopApprovalsComponent
          ),
      },
      {
        path: 'payroll/bank-details',
        canActivate: [roleGuard(['HR', 'Management'])],
        loadComponent: () =>
          import('./features/payroll/payroll-bank-details/payroll-bank-details').then(
            (m) => m.PayrollBankDetailsComponent
          ),
      },
      {
        path: 'payroll/my-payslips',
        loadComponent: () =>
          import('./features/payroll/my-payslips/my-payslips').then(
            (m) => m.MyPayslipsComponent
          ),
      },
      // Exit Management
      {
        path: 'exit/my-resignation',
        loadComponent: () =>
          import('./features/exit-management/my-resignation/my-resignation').then(
            (m) => m.MyResignationComponent
          ),
      },
      {
        path: 'exit/approvals',
        canActivate: [roleGuard(['Admin', 'Management', 'HR', 'Appraisal Manager', 'Team Lead'])],
        loadComponent: () =>
          import('./features/exit-management/exit-approvals/exit-approvals').then(
            (m) => m.ExitApprovalsComponent
          ),
      },
      {
        path: 'exit/clearances',
        canActivate: [roleGuard(['Admin', 'Management', 'HR', 'Asset Manager', 'Finance', 'Appraisal Manager'])],
        loadComponent: () =>
          import('./features/exit-management/exit-clearances/exit-clearances').then(
            (m) => m.ExitClearancesComponent
          ),
      },
      // Yearly Appraisal
      {
        path: 'appraisal/my',
        loadComponent: () =>
          import('./features/appraisal/my-appraisal/my-appraisal').then(
            (m) => m.MyAppraisalComponent
          ),
      },
      {
        path: 'appraisal/reviews',
        canActivate: [roleGuard(['Admin', 'Management', 'HR', 'Appraisal Manager', 'Team Lead'])],
        loadComponent: () =>
          import('./features/appraisal/appraisal-reviews/appraisal-reviews').then(
            (m) => m.AppraisalReviewsComponent
          ),
      },
      {
        path: 'appraisal/setup',
        canActivate: [roleGuard(['Admin', 'Management', 'HR'])],
        loadComponent: () =>
          import('./features/appraisal/appraisal-setup/appraisal-setup').then(
            (m) => m.AppraisalSetupComponent
          ),
      },
      // Letters & Others
      {
        path: 'letters/my',
        loadComponent: () =>
          import('./features/letters/my-letters/my-letters').then(
            (m) => m.MyLettersComponent
          ),
      },
      {
        path: 'letters/manage',
        canActivate: [teleCrmRoleGuard(['Management'])],
        loadComponent: () =>
          import('./features/letters/manage-letters/manage-letters').then(
            (m) => m.ManageLettersComponent
          ),
      },
      // Policies, SOPs & Circulars
      {
        path: 'policies/library',
        loadComponent: () =>
          import('./features/policies/my-policies/my-policies').then(
            (m) => m.MyPoliciesComponent
          ),
      },
      {
        path: 'policies/manage',
        canActivate: [teleCrmRoleGuard(['Admin', 'Management', 'HR'])],
        loadComponent: () =>
          import('./features/policies/manage-policies/manage-policies').then(
            (m) => m.ManagePoliciesComponent
          ),
      },
      // Telecalling CRM (Strict 3-Role Access: Management, Telecaller, Digital Marketing)
      {
        path: 'tele-crm/dashboard',
        canActivate: [teleCrmRoleGuard(['Management'])],
        loadComponent: () =>
          import('./features/tele-crm/tele-crm-dashboard/tele-crm-dashboard').then(
            (m) => m.TeleCrmDashboardComponent
          ),
      },
      {
        path: 'tele-crm/workspace',
        canActivate: [teleCrmRoleGuard(['Management', 'Telecaller'])],
        loadComponent: () =>
          import('./features/tele-crm/tele-crm-workspace/tele-crm-workspace').then(
            (m) => m.TeleCrmWorkspaceComponent
          ),
      },
      {
        path: 'tele-crm/leads',
        canActivate: [teleCrmRoleGuard(['Management'])],
        loadComponent: () =>
          import('./features/tele-crm/tele-crm-leads/tele-crm-leads').then(
            (m) => m.TeleCrmLeadsComponent
          ),
      },
      {
        path: 'tele-crm/imports',
        canActivate: [teleCrmRoleGuard(['Management', 'Digital Marketing'])],
        loadComponent: () =>
          import('./features/tele-crm/tele-crm-imports/tele-crm-imports').then(
            (m) => m.TeleCrmImportsComponent
          ),
      },
      {
        path: 'tele-crm/activity',
        canActivate: [teleCrmRoleGuard(['Management'])],
        loadComponent: () =>
          import('./features/tele-crm/tele-crm-activity/tele-crm-activity').then(
            (m) => m.TeleCrmActivityComponent
          ),
      },
      {
        path: 'tele-crm/settings',
        canActivate: [teleCrmRoleGuard(['Management'])],
        loadComponent: () =>
          import('./features/tele-crm/tele-crm-settings/tele-crm-settings').then(
            (m) => m.TeleCrmSettingsComponent
          ),
      },
      // Friendly redirects from legacy sub-routes into consolidated 6 screens
      { path: 'tele-crm/allocation', redirectTo: 'tele-crm/leads', pathMatch: 'full' },
      { path: 'tele-crm/contacts', redirectTo: 'tele-crm/leads', pathMatch: 'full' },
      { path: 'tele-crm/duplicates', redirectTo: 'tele-crm/leads', pathMatch: 'full' },
      { path: 'tele-crm/integrations', redirectTo: 'tele-crm/imports', pathMatch: 'full' },
      { path: 'tele-crm/call-history', redirectTo: 'tele-crm/activity', pathMatch: 'full' },
      { path: 'tele-crm/integrity', redirectTo: 'tele-crm/activity', pathMatch: 'full' },
      { path: 'tele-crm/campaigns', redirectTo: 'tele-crm/settings', pathMatch: 'full' },
      {
        path: 'tele-crm/pledges',
        canActivate: [teleCrmRoleGuard(['Management', 'Admin'])],
        loadComponent: () =>
          import('./features/tele-crm/tele-crm-pledges/tele-crm-pledges').then(
            (m) => m.TeleCrmPledgesComponent
          ),
      },
    ],
  },
  // Fallback
  { path: '**', redirectTo: 'login' },
];
