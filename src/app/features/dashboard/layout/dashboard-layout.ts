import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet],
  templateUrl: './dashboard-layout.html',
  styleUrls: ['./dashboard-layout.scss'],
})
export class DashboardLayoutComponent implements OnInit, OnDestroy {
  sidebarOpen = false;
  userMenuOpen = false;
  userName = '';
  empId = '';
  profilePictureUrl: string | null = null;
  avatarBroken = false;
  currentTitle = 'Employee Dashboard';
  currentCategory = 'Overview';
  private userRoles: string[] = [];
  private isPrivilegedUser = false;
  private subs = new Subscription();
  private dailyLogoutTimer: any = null;
  private scheduledLogoutAt = 0;

  private routeMetaMap: Record<string, { title: string; category: string }> = {
    'hr-dashboard': { title: 'Excellence Center', category: 'Dashboard' },
    'hr-attendance': { title: 'Attendance Intelligence', category: 'Attendance' },
    'hr-checkinout': { title: 'Check-In Logs', category: 'Attendance' },
    'hr-break-monitoring': { title: 'Break Intelligence', category: 'Breaks' },
    'leave-request': { title: 'Leave Management', category: 'Requests' },
    'wfh-request': { title: 'Work From Home', category: 'Requests' },
    'approvals': { title: 'Approval Queue', category: 'Management' },
    'tasks': { title: 'Task & Workspace Studio', category: 'Operations' },
    'lead-upload': { title: 'Lead Ingestion', category: 'CRM & Calling' },
    'lead-show': { title: 'Telecaller Workbench', category: 'CRM & Calling' },
    'call-history': { title: 'Call History Logs', category: 'CRM & Calling' },
    'lead-history': { title: 'Lead Lifecycle History', category: 'CRM & Calling' },
    'hr-holidays': { title: 'Holiday Calendar', category: 'Organization' },
    'hr-announcements': { title: 'Announcements & Events', category: 'Organization' },
    'hr-admin': { title: 'HR Administration', category: 'Administration' },
    'hr-monitoring': { title: 'Daily Employee Monitoring', category: 'Administration' },
    'hr-employee-create': { title: 'Employee Directory & Onboarding', category: 'HR Administration' },
    'profile': { title: 'My Profile', category: 'Account' },
    'dashboard': { title: 'Asset Dashboard', category: 'Asset Management' },
    'inventory': { title: 'Asset Inventory', category: 'Asset Management' },
    'allocations': { title: 'Asset Allocation', category: 'Asset Management' },
    'transfers': { title: 'Asset Transfers', category: 'Asset Management' },
    'returns': { title: 'Asset Returns', category: 'Asset Management' },
    'maintenance': { title: 'Maintenance & Repairs', category: 'Asset Management' },
    'audit': { title: 'Asset Audit', category: 'Asset Management' },
    'history': { title: 'Asset History', category: 'Asset Management' },
    'reports': { title: 'Asset Reports', category: 'Asset Management' },
    'settings': { title: 'Asset Settings', category: 'Asset Management' },
    'my-assets': { title: 'My Assets & Requests', category: 'Asset Management' },
    'payroll/dashboard': { title: 'Payroll Dashboard', category: 'Payroll & Payslips' },
    'payroll/salaries': { title: 'Salary Structures', category: 'Payroll & Payslips' },
    'payroll/runs': { title: 'Run Payroll & Payslips', category: 'Payroll & Payslips' },
    'payroll/loans': { title: 'Loans & Advances', category: 'Payroll & Payslips' },
    'payroll/settings': { title: 'Payroll Settings', category: 'Payroll & Payslips' },
    'payroll/lop-approvals': { title: 'LOP Approvals', category: 'Payroll & Payslips' },
    'payroll/bank-details': { title: 'Bank & Statutory Details', category: 'Payroll & Payslips' },
    'payroll/my-payslips': { title: 'My Payslips & Bank Details', category: 'Payroll & Payslips' },
    'exit/my-resignation': { title: 'My Resignation & Exit', category: 'Exit Management' },
    'exit/approvals': { title: 'Exit Approvals', category: 'Exit Management' },
    'exit/clearances': { title: 'Clearances & F&F', category: 'Exit Management' },
    'appraisal/my': { title: 'My Appraisal & Goals', category: 'Yearly Appraisal' },
    'appraisal/reviews': { title: 'Team Reviews & Final Approvals', category: 'Yearly Appraisal' },
    'appraisal/setup': { title: 'Cycles & Goal Templates', category: 'Yearly Appraisal' },
    'letters/my': { title: 'My Letters & Memos', category: 'Letters & Others' },
    'letters/manage': { title: 'Manage All Letters', category: 'Letters & Others' },
    'policies/library': { title: 'Policies, SOPs & Circulars', category: 'Policies & SOPs' },
    'policies/manage': { title: 'Manage Policies & Compliance', category: 'Policies & SOPs' },
    'tele-crm/dashboard': { title: 'Overview', category: 'Telecalling CRM' },
    'tele-crm/workspace': { title: 'Telecaller Workspace', category: 'Telecalling CRM' },
    'tele-crm/leads': { title: 'Leads & Contacts', category: 'Telecalling CRM' },
    'tele-crm/imports': { title: 'Upload & Sources', category: 'Telecalling CRM' },
    'tele-crm/activity': { title: 'Call History & Activity', category: 'Telecalling CRM' },
    'tele-crm/settings': { title: 'CRM Setup', category: 'Telecalling CRM' },
  };

  constructor(
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    public toastService: ToastService
  ) {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      this.userName = user?.full_name || user?.name || 'Employee';
      this.empId = user?.emp_id || localStorage.getItem('emp_id') || '';
      this.profilePictureUrl = user?.profile_picture_url || null;
      this.isPrivilegedUser = Boolean(user?.is_superuser || user?.is_staff);
      const roleTokens: string[] = [];
      for (const r of user?.roles || []) {
        if (typeof r === 'string') {
          roleTokens.push(r);
        } else if (r) {
          if (r.name) roleTokens.push(String(r.name));
          if (r.code) roleTokens.push(String(r.code));
        }
      }
      this.userRoles = roleTokens
        .map((r) => r.trim().toLowerCase().replace(/_/g, ' '))
        .filter(Boolean);
    } catch {
      this.userName = 'Employee';
    }
  }

  ngOnInit(): void {
    this.updateRouteMeta(this.router.url);
    this.subs.add(
      this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe((event) => {
          this.updateRouteMeta(event.urlAfterRedirects || event.url);
          this.sidebarOpen = false;
        })
    );
    this.subs.add(
      this.auth.profilePictureUrl$.subscribe((url) => {
        this.profilePictureUrl = url;
        this.avatarBroken = false;
        this.cdr.detectChanges();
      })
    );
    this.scheduleDailyLogout();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    if (this.dailyLogoutTimer) {
      clearTimeout(this.dailyLogoutTimer);
      this.dailyLogoutTimer = null;
    }
  }

  @HostListener('window:focus')
  onWindowFocus(): void {
    if (this.scheduledLogoutAt && Date.now() >= this.scheduledLogoutAt) {
      this.forceDailyLogout();
    }
  }

  private scheduleDailyLogout(): void {
    if (this.dailyLogoutTimer) {
      clearTimeout(this.dailyLogoutTimer);
    }
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 58, 0, 0);
    if (now.getTime() >= target.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    this.scheduledLogoutAt = target.getTime();
    const delayMs = Math.max(1000, this.scheduledLogoutAt - now.getTime());
    this.dailyLogoutTimer = setTimeout(() => this.forceDailyLogout(), delayMs);
  }

  private forceDailyLogout(): void {
    if (this.dailyLogoutTimer) {
      clearTimeout(this.dailyLogoutTimer);
      this.dailyLogoutTimer = null;
    }
    this.scheduledLogoutAt = 0;
    this.toastService.error('Daily session ended at 11:58 PM. Please log in again.');
    this.auth.logout().subscribe({ next: () => {}, error: () => {} });
    this.auth.clearLocalSession();
    this.router.navigate(['/login']);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.userMenuOpen) return;
    const target = event.target as HTMLElement | null;
    if (target && !target.closest('.user-menu-wrap')) {
      this.userMenuOpen = false;
      this.cdr.detectChanges();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.userMenuOpen || this.sidebarOpen) {
      this.userMenuOpen = false;
      this.sidebarOpen = false;
      this.cdr.detectChanges();
    }
  }

  get userInitials(): string {
    return (this.userName || 'E')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  private updateRouteMeta(url: string): void {
    const segments = url.split('?')[0].split('/').filter(Boolean);
    const fullSubRoute = segments.slice(1).join('/');
    const subRoute = segments[segments.length - 1] || 'hr-dashboard';
    const match = this.routeMetaMap[fullSubRoute] || this.routeMetaMap[subRoute];
    if (match) {
      this.currentTitle = match.title;
      this.currentCategory = match.category;
    } else {
      this.currentTitle = 'Enterprise Portal';
      this.currentCategory = 'Overview';
    }
  }

  hasRole(allowedRoles: string[]): boolean {
    if (!allowedRoles || allowedRoles.length === 0) {
      return true;
    }
    const normalizedAllowed = allowedRoles.map((r) =>
      r.trim().toLowerCase().replace(/_/g, ' ')
    );
    if (this.isPrivilegedUser && normalizedAllowed.includes('admin')) {
      return true;
    }
    return normalizedAllowed.some((role) => this.userRoles.includes(role));
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  logout(): void {
    this.auth.logout().subscribe({
      next: () => {
        this.auth.clearLocalSession();
        this.router.navigate(['/login']);
      },
      error: () => {
        this.auth.clearLocalSession();
        this.router.navigate(['/login']);
      },
    });
  }
}
