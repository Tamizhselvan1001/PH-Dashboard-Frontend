import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterModule, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter, finalize } from 'rxjs/operators';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles?: string[];
  keywords?: string;
}

export interface NavModule {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  items: NavItem[];
}

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, RouterOutlet],
  templateUrl: './dashboard-layout.html',
  styleUrls: ['./dashboard-layout.scss'],
})
export class DashboardLayoutComponent implements OnInit, OnDestroy {
  sidebarOpen = false;
  desktopSubmenuOpen = true;
  userMenuOpen = false;
  navSearch = '';
  activeModuleId = 'home';

  userName = '';
  empId = '';
  profilePictureUrl: string | null = null;
  avatarBroken = false;
  currentTitle = 'Employee Dashboard';
  currentCategory = 'Overview';
  private subs = new Subscription();
  private dailyLogoutTimer: any = null;
  private scheduledLogoutAt = 0;

  readonly navModules: NavModule[] = [
    {
      id: 'home',
      label: 'Home',
      shortLabel: 'Home',
      icon: 'bi-house-door-fill',
      items: [
        {
          label: 'HR Dashboard',
          route: '/dashboard/hr-dashboard',
          icon: 'bi-speedometer2',
          roles: ['Admin', 'Management', 'HR', 'Digital Marketing', 'Team Lead', 'Telecaller', 'Employee', 'Finance', 'Appraisal Manager'],
          keywords: 'overview command center home excellence',
        },
        {
          label: 'My Profile',
          route: '/dashboard/profile',
          icon: 'bi-person-badge',
          roles: ['Admin', 'Management', 'HR', 'Digital Marketing', 'Team Lead', 'Telecaller', 'Employee', 'Finance', 'Appraisal Manager'],
          keywords: 'account photo password details',
        },
      ],
    },
    {
      id: 'me',
      label: 'My Space',
      shortLabel: 'Me',
      icon: 'bi-person-workspace',
      items: [
        {
          label: 'Attendance Matrix',
          route: '/dashboard/hr-attendance',
          icon: 'bi-calendar3',
          roles: ['Admin', 'Management', 'HR', 'Digital Marketing', 'Team Lead', 'Telecaller', 'Employee'],
          keywords: 'checkin logs days present',
        },
        {
          label: 'Leave Request',
          route: '/dashboard/leave-request',
          icon: 'bi-calendar-plus',
          roles: ['Admin', 'Management', 'HR', 'Digital Marketing', 'Team Lead', 'Telecaller', 'Employee'],
          keywords: 'cl sl holiday time off apply',
        },
        {
          label: 'WFH Request',
          route: '/dashboard/wfh-request',
          icon: 'bi-house-check',
          roles: ['Admin', 'Management', 'HR', 'Digital Marketing', 'Team Lead', 'Telecaller', 'Employee'],
          keywords: 'work from home remote',
        },
        {
          label: 'Tasks Workspace',
          route: '/dashboard/tasks',
          icon: 'bi-kanban',
          roles: ['Admin', 'Management', 'HR', 'Digital Marketing', 'Team Lead', 'Telecaller', 'Employee', 'Finance'],
          keywords: 'todo work assignment approvals self request',
        },
        {
          label: 'My Payslips & Bank',
          route: '/dashboard/payroll/my-payslips',
          icon: 'bi-file-earmark-text',
          keywords: 'salary slip account',
        },
        {
          label: 'My Assets & Requests',
          route: '/dashboard/assets/my-assets',
          icon: 'bi-laptop',
          roles: ['Admin', 'Management', 'HR', 'Digital Marketing', 'Team Lead', 'Telecaller', 'Employee', 'Asset Manager', 'Appraisal Manager'],
          keywords: 'hardware laptop device handover',
        },
        {
          label: 'My Appraisal & Goals',
          route: '/dashboard/appraisal/my',
          icon: 'bi-stars',
          keywords: 'review performance kpi',
        },
        {
          label: 'My Letters',
          route: '/dashboard/letters/my',
          icon: 'bi-envelope-paper',
          keywords: 'offer memo experience',
        },
        {
          label: 'Policies & SOPs',
          route: '/dashboard/policies/library',
          icon: 'bi-book',
          keywords: 'circulars handbook rules acknowledge',
        },
        {
          label: 'My Resignation',
          route: '/dashboard/exit/my-resignation',
          icon: 'bi-box-arrow-right',
          keywords: 'exit notice period',
        },
      ],
    },
    {
      id: 'crm',
      label: 'Telecalling CRM',
      shortLabel: 'CRM',
      icon: 'bi-telephone-inbound-fill',
      items: [
        { label: 'Overview', route: '/dashboard/tele-crm/dashboard', icon: 'bi-graph-up-arrow', roles: ['Management'], keywords: 'analytics funnel roi' },
        { label: 'Pledges & Review', route: '/dashboard/tele-crm/pledges', icon: 'bi-cash-coin', roles: ['Management', 'Admin'], keywords: 'verify converted payment rejected' },
        { label: 'Telecaller Workspace', route: '/dashboard/tele-crm/workspace', icon: 'bi-headset', roles: ['Management', 'Telecaller'], keywords: 'dial call queue scripts pledged rejected' },
        { label: 'Leads & Contacts', route: '/dashboard/tele-crm/leads', icon: 'bi-people-fill', roles: ['Management'], keywords: 'allot capacity dnc duplicates' },
        { label: 'Upload & Sources', route: '/dashboard/tele-crm/imports', icon: 'bi-cloud-arrow-up', roles: ['Management', 'Digital Marketing'], keywords: 'import csv excel meta tawk webhook' },
        { label: 'Call History & Activity', route: '/dashboard/tele-crm/activity', icon: 'bi-telephone-fill', roles: ['Management'], keywords: 'logs telemetry spot check' },
        { label: 'CRM Setup', route: '/dashboard/tele-crm/settings', icon: 'bi-gear', roles: ['Management'], keywords: 'campaigns scripts callers audit exports' },
      ],
    },
    {
      id: 'hr',
      label: 'People & HR',
      shortLabel: 'HR',
      icon: 'bi-people-fill',
      items: [
        { label: 'Approvals', route: '/dashboard/approvals', icon: 'bi-check2-square', roles: ['Admin', 'Management', 'HR'], keywords: 'leave wfh pending queue' },
        { label: 'Employee Directory', route: '/dashboard/hr-employee-create', icon: 'bi-person-plus', roles: ['Admin', 'Management', 'HR'], keywords: 'onboarding staff create' },
        { label: 'Check In/Out List', route: '/dashboard/hr-checkinout', icon: 'bi-clock-history', roles: ['Admin', 'Management', 'HR'], keywords: 'attendance punches logs' },
        { label: 'Daily Monitoring', route: '/dashboard/hr-monitoring', icon: 'bi-display', roles: ['Admin', 'Management', 'HR'], keywords: 'live status presence' },
        { label: 'Break Monitoring', route: '/dashboard/hr-break-monitoring', icon: 'bi-cup-hot', roles: ['Admin', 'Management', 'HR'], keywords: 'overages lunch tea' },
        { label: 'Holidays Calendar', route: '/dashboard/hr-holidays', icon: 'bi-calendar-event', roles: ['Admin', 'Management', 'HR'], keywords: 'festival leave dates' },
        { label: 'Announcements', route: '/dashboard/hr-announcements', icon: 'bi-megaphone', roles: ['Admin', 'Management'], keywords: 'events notices broadcasts' },
        { label: 'Admin Actions', route: '/dashboard/hr-admin', icon: 'bi-shield-lock', roles: ['Admin', 'Management', 'HR'], keywords: 'manual override corrections' },
        { label: 'Team Reviews', route: '/dashboard/appraisal/reviews', icon: 'bi-clipboard2-check', roles: ['Admin', 'Management', 'HR', 'Appraisal Manager', 'Team Lead'], keywords: 'appraisal scoring' },
        { label: 'Cycles & Templates', route: '/dashboard/appraisal/setup', icon: 'bi-sliders2', roles: ['Admin', 'Management', 'HR'], keywords: 'appraisal goals setup' },
        { label: 'Exit Approvals', route: '/dashboard/exit/approvals', icon: 'bi-door-open', roles: ['Admin', 'Management', 'HR', 'Appraisal Manager', 'Team Lead'], keywords: 'resignation approval' },
        { label: 'Clearances & F&F', route: '/dashboard/exit/clearances', icon: 'bi-list-check', roles: ['Admin', 'Management', 'HR', 'Asset Manager', 'Finance', 'Appraisal Manager'], keywords: 'settlement exit clearance' },
      ],
    },
    {
      id: 'payroll',
      label: 'Payroll',
      shortLabel: 'Pay',
      icon: 'bi-cash-coin',
      items: [
        { label: 'Payroll Dashboard', route: '/dashboard/payroll/dashboard', icon: 'bi-speedometer2', roles: ['Management'] },
        { label: 'Salary Structures', route: '/dashboard/payroll/salaries', icon: 'bi-currency-rupee', roles: ['Management'] },
        { label: 'Run Payroll & Payslips', route: '/dashboard/payroll/runs', icon: 'bi-file-earmark-spreadsheet', roles: ['Management'] },
        { label: 'Loans & Advances', route: '/dashboard/payroll/loans', icon: 'bi-wallet2', roles: ['Management'] },
        { label: 'LOP Approvals', route: '/dashboard/payroll/lop-approvals', icon: 'bi-clock-history', roles: ['HR', 'Management'] },
        { label: 'Bank & Statutory', route: '/dashboard/payroll/bank-details', icon: 'bi-bank', roles: ['HR', 'Management'] },
        { label: 'Payroll Settings', route: '/dashboard/payroll/settings', icon: 'bi-gear', roles: ['Management'] },
      ],
    },
    {
      id: 'assets',
      label: 'Assets',
      shortLabel: 'Assets',
      icon: 'bi-pc-display-horizontal',
      items: [
        { label: 'Asset Dashboard', route: '/dashboard/assets/dashboard', icon: 'bi-speedometer2', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Asset Inventory', route: '/dashboard/assets/inventory', icon: 'bi-box-seam', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Asset Allocation', route: '/dashboard/assets/allocations', icon: 'bi-person-check', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Asset Transfers', route: '/dashboard/assets/transfers', icon: 'bi-arrow-left-right', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Asset Returns', route: '/dashboard/assets/returns', icon: 'bi-arrow-return-left', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Maintenance & Repairs', route: '/dashboard/assets/maintenance', icon: 'bi-tools', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Asset Audit', route: '/dashboard/assets/audit', icon: 'bi-clipboard-check', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Asset History', route: '/dashboard/assets/history', icon: 'bi-clock-history', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Asset Reports', route: '/dashboard/assets/reports', icon: 'bi-file-earmark-bar-graph', roles: ['Admin', 'Management', 'Asset Manager'] },
        { label: 'Asset Settings', route: '/dashboard/assets/settings', icon: 'bi-gear', roles: ['Admin', 'Management', 'Asset Manager'] },
      ],
    },
    {
      id: 'docs',
      label: 'Docs & Compliance',
      shortLabel: 'Docs',
      icon: 'bi-journal-bookmark-fill',
      items: [
        { label: 'Manage & Compliance', route: '/dashboard/policies/manage', icon: 'bi-shield-check', roles: ['Admin', 'Management', 'HR'], keywords: 'policies sop circular' },
        { label: 'Manage All Letters', route: '/dashboard/letters/manage', icon: 'bi-folder-check', roles: ['Management'], keywords: 'letters memo generate' },
      ],
    },
  ];

  private routeMetaMap: Record<string, { title: string; category: string }> = {
    'desktop-only': { title: 'Desktop Required', category: 'Access Notice' },
    'hr-dashboard': { title: 'Excellence Center', category: 'Dashboard' },
    'hr-attendance': { title: 'Attendance Intelligence', category: 'My Space' },
    'hr-checkinout': { title: 'Check-In Logs', category: 'People & HR' },
    'hr-break-monitoring': { title: 'Break Intelligence', category: 'People & HR' },
    'leave-request': { title: 'Leave Management', category: 'My Space' },
    'wfh-request': { title: 'Work From Home', category: 'My Space' },
    'approvals': { title: 'Approval Queue', category: 'People & HR' },
    'tasks': { title: 'Task & Workspace Studio', category: 'My Space' },
    'hr-holidays': { title: 'Holiday Calendar', category: 'People & HR' },
    'hr-announcements': { title: 'Announcements & Events', category: 'People & HR' },
    'hr-admin': { title: 'HR Administration', category: 'People & HR' },
    'hr-monitoring': { title: 'Daily Employee Monitoring', category: 'People & HR' },
    'hr-employee-create': { title: 'Employee Directory & Onboarding', category: 'People & HR' },
    'profile': { title: 'My Profile', category: 'Home' },
    'dashboard': { title: 'Asset Dashboard', category: 'Assets' },
    'inventory': { title: 'Asset Inventory', category: 'Assets' },
    'allocations': { title: 'Asset Allocation', category: 'Assets' },
    'transfers': { title: 'Asset Transfers', category: 'Assets' },
    'returns': { title: 'Asset Returns', category: 'Assets' },
    'maintenance': { title: 'Maintenance & Repairs', category: 'Assets' },
    'audit': { title: 'Asset Audit', category: 'Assets' },
    'history': { title: 'Asset History', category: 'Assets' },
    'reports': { title: 'Asset Reports', category: 'Assets' },
    'settings': { title: 'Asset Settings', category: 'Assets' },
    'my-assets': { title: 'My Assets & Requests', category: 'My Space' },
    'payroll/dashboard': { title: 'Payroll Dashboard', category: 'Payroll' },
    'payroll/salaries': { title: 'Salary Structures', category: 'Payroll' },
    'payroll/runs': { title: 'Run Payroll & Payslips', category: 'Payroll' },
    'payroll/loans': { title: 'Loans & Advances', category: 'Payroll' },
    'payroll/settings': { title: 'Payroll Settings', category: 'Payroll' },
    'payroll/lop-approvals': { title: 'LOP Approvals', category: 'Payroll' },
    'payroll/bank-details': { title: 'Bank & Statutory Details', category: 'Payroll' },
    'payroll/my-payslips': { title: 'My Payslips & Bank Details', category: 'My Space' },
    'exit/my-resignation': { title: 'My Resignation & Exit', category: 'My Space' },
    'exit/approvals': { title: 'Exit Approvals', category: 'People & HR' },
    'exit/clearances': { title: 'Clearances & F&F', category: 'People & HR' },
    'appraisal/my': { title: 'My Appraisal & Goals', category: 'My Space' },
    'appraisal/reviews': { title: 'Team Reviews & Final Approvals', category: 'People & HR' },
    'appraisal/setup': { title: 'Cycles & Goal Templates', category: 'People & HR' },
    'letters/my': { title: 'My Letters & Memos', category: 'My Space' },
    'letters/manage': { title: 'Manage All Letters', category: 'Docs & Compliance' },
    'policies/library': { title: 'Policies, SOPs & Circulars', category: 'My Space' },
    'policies/manage': { title: 'Manage Policies & Compliance', category: 'Docs & Compliance' },
    'tele-crm/dashboard': { title: 'Overview', category: 'Telecalling CRM' },
    'tele-crm/pledges': { title: 'Pledges & Review', category: 'Telecalling CRM' },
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
    public toastService: ToastService,
  ) {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      this.userName = user?.full_name || user?.name || 'Employee';
      this.empId = user?.emp_id || localStorage.getItem('emp_id') || '';
      this.profilePictureUrl = user?.profile_picture_url || null;
    } catch {
      this.userName = 'Employee';
    }
  }

  get visibleModules(): NavModule[] {
    return this.navModules
      .map((mod) => ({
        ...mod,
        items: mod.items.filter((item) => !item.roles || this.hasRole(item.roles)),
      }))
      .filter((mod) => mod.items.length > 0);
  }

  get activeModule(): NavModule | null {
    const mods = this.visibleModules;
    return mods.find((m) => m.id === this.activeModuleId) || mods[0] || null;
  }

  get searchResults(): Array<NavItem & { moduleLabel: string; moduleId: string }> {
    const q = this.navSearch.trim().toLowerCase();
    if (!q) return [];
    const results: Array<NavItem & { moduleLabel: string; moduleId: string }> = [];
    for (const mod of this.visibleModules) {
      for (const item of mod.items) {
        const hay = `${item.label} ${mod.label} ${item.keywords || ''}`.toLowerCase();
        if (hay.includes(q)) {
          results.push({ ...item, moduleLabel: mod.label, moduleId: mod.id });
        }
      }
    }
    return results;
  }

  ngOnInit(): void {
    this.updateRouteMeta(this.router.url);
    this.subs.add(
      this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe((event) => {
          this.updateRouteMeta(event.urlAfterRedirects || event.url);
          this.sidebarOpen = false;
          this.navSearch = '';
        }),
    );
    this.subs.add(
      this.auth.profilePictureUrl$.subscribe((url) => {
        this.profilePictureUrl = url;
        this.avatarBroken = false;
        this.cdr.detectChanges();
      }),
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
    this.auth
      .logout()
      .pipe(
        finalize(() => {
          this.auth.clearLocalSession();
          this.router.navigate(['/login']);
        }),
      )
      .subscribe({ next: () => {}, error: () => {} });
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
    const cleanUrl = url.split('?')[0];
    const segments = cleanUrl.split('/').filter(Boolean);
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

    // Auto-select matching rail module based on active route
    const foundMod = this.visibleModules.find((mod) =>
      mod.items.some((item) => cleanUrl === item.route || cleanUrl.startsWith(`${item.route}/`))
    );
    if (foundMod) {
      this.activeModuleId = foundMod.id;
    } else if (!this.visibleModules.some((m) => m.id === this.activeModuleId)) {
      this.activeModuleId = this.visibleModules[0]?.id || 'home';
    }
  }

  selectModule(modId: string): void {
    this.activeModuleId = modId;
    this.navSearch = '';
    if (window.innerWidth >= 992 && !this.desktopSubmenuOpen) {
      this.desktopSubmenuOpen = true;
    }
  }

  onNavItemClick(modId?: string): void {
    if (modId) {
      this.activeModuleId = modId;
    }
    this.navSearch = '';
    this.sidebarOpen = false;
  }

  hasRole(allowedRoles: string[]): boolean {
    return this.auth.hasRole(allowedRoles);
  }

  toggleSidebar(): void {
    if (window.innerWidth >= 992) {
      this.desktopSubmenuOpen = !this.desktopSubmenuOpen;
    } else {
      this.sidebarOpen = !this.sidebarOpen;
    }
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  logout(): void {
    this.auth
      .logout()
      .pipe(
        finalize(() => {
          this.auth.clearLocalSession();
          this.router.navigate(['/login']);
        }),
      )
      .subscribe({ next: () => {}, error: () => {} });
  }
}
