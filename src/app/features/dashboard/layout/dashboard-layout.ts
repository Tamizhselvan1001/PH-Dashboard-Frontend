import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../services/auth.service';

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
    'hr-admin': { title: 'HR Administration', category: 'Administration' },
    'hr-monitoring': { title: 'Daily Employee Monitoring', category: 'Administration' },
    'hr-employee-create': { title: 'Employee Directory & Onboarding', category: 'HR Administration' },
    'profile': { title: 'My Profile', category: 'Account' },
  };

  constructor(
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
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
        this.cdr.markForCheck();
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.userMenuOpen) return;
    const target = event.target as HTMLElement | null;
    if (target && !target.closest('.user-menu-wrap')) {
      this.userMenuOpen = false;
      this.cdr.markForCheck();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.userMenuOpen || this.sidebarOpen) {
      this.userMenuOpen = false;
      this.sidebarOpen = false;
      this.cdr.markForCheck();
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
    const subRoute = segments[segments.length - 1] || 'hr-dashboard';
    const match = this.routeMetaMap[subRoute];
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
