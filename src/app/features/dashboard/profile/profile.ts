import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmployeeHrService } from '../../../services/employee-hr.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrls: ['./profile.scss'],
})
export class ProfileComponent implements OnInit {
  profile: any = null;
  loading = true;
  saving = false;
  bannerMessage = '';
  bannerError = '';

  editForm = {
    name: '',
    phone: '',
    email: '',
  };

  passwordForm = {
    current_password: '',
    new_password: '',
    confirm_password: '',
  };

  constructor(private hrService: EmployeeHrService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.cdr.markForCheck();
    this.hrService.getMyProfile().subscribe({
      next: (res) => {
        this.profile = res?.data || res || {};
        this.editForm = {
          name: this.profile.name || '',
          phone: this.profile.phone || this.profile.user_phone || '',
          email: this.profile.user_email || '',
        };
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  saveProfileDetails(): void {
    this.bannerMessage = '';
    this.bannerError = '';
    this.saving = true;
    this.cdr.markForCheck();

    this.hrService.updateMyProfile(this.editForm).subscribe({
      next: (res) => {
        this.profile = res?.data || this.profile;
        this.saving = false;
        this.bannerMessage = res?.message || 'Profile updated successfully.';
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.saving = false;
        this.bannerError = err?.error?.message || 'Failed to update profile.';
        this.cdr.markForCheck();
      },
    });
  }

  changePassword(): void {
    this.bannerMessage = '';
    this.bannerError = '';
    if (!this.passwordForm.current_password || !this.passwordForm.new_password) {
      this.bannerError = 'Current and new password are required.';
      return;
    }
    if (this.passwordForm.new_password !== this.passwordForm.confirm_password) {
      this.bannerError = 'New password and confirm password do not match.';
      return;
    }

    this.saving = true;
    this.cdr.markForCheck();
    this.hrService
      .updateMyProfile({
        current_password: this.passwordForm.current_password,
        new_password: this.passwordForm.new_password,
      })
      .subscribe({
        next: (res) => {
          this.saving = false;
          this.passwordForm = { current_password: '', new_password: '', confirm_password: '' };
          this.bannerMessage = res?.message || 'Password updated successfully.';
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.saving = false;
          this.bannerError = err?.error?.message || 'Failed to change password.';
          this.cdr.markForCheck();
        },
      });
  }

  initials(name: string): string {
    return (name || 'U')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
}
