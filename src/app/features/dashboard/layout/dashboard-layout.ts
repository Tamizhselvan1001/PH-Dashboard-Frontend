import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet],
  templateUrl: './dashboard-layout.html',
  styleUrls: ['./dashboard-layout.scss'],
})
export class DashboardLayoutComponent {
  sidebarOpen = false;
  userMenuOpen = false;
  userName = '';
  empId = '';
  private userRoles: string[] = [];
  private isPrivilegedUser = false;

  constructor(private auth: AuthService, private router: Router) {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      this.userName = user?.full_name || user?.name || 'Employee';
      this.empId = user?.emp_id || localStorage.getItem('emp_id') || '';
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
