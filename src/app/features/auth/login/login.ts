import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.scss'],
})
export class LoginComponent {
  empId     = '';
  password  = '';
  showPass  = false;
  loading   = false;
  errorMsg  = '';
  currentYear = new Date().getFullYear();

  constructor(
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  togglePassword() {
    this.showPass = !this.showPass;
  }

  onSubmit() {
    this.errorMsg = '';

    if (!this.empId.trim() || !this.password.trim()) {
      this.errorMsg = 'Please enter Employee ID and Password.';
      return;
    }

    this.loading = true;
    this.cdr.detectChanges();

    this.auth.login(this.empId.trim(), this.password).subscribe({
      next: (res: any) => {
        this.loading = false;
        // Store token & user in localStorage
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res));
        localStorage.setItem('emp_id', res.emp_id ?? this.empId);
        localStorage.setItem('roles', JSON.stringify(res.roles ?? []));
        this.auth.setSessionExpiry();
        this.auth.setProfilePictureUrl(res.profile_picture_url || null);
        this.cdr.detectChanges();
        this.router.navigate(['/dashboard']);
      },
      error: (err: any) => {
        this.loading = false;
        const detail = err?.error?.non_field_errors?.[0]
          ?? err?.error?.detail
          ?? 'Invalid Employee ID or Password. Please try again.';
        this.errorMsg = detail;
        this.cdr.detectChanges();
      },
    });
  }
}
