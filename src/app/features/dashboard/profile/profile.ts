import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmployeeHrService } from '../../../services/employee-hr.service';
import { AuthService } from '../../../services/auth.service';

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
  uploadingPhoto = false;
  avatarBroken = false;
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

  constructor(
    private hrService: EmployeeHrService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.cdr.markForCheck();
    this.hrService.getMyProfile().subscribe({
      next: (res) => {
        this.profile = res?.data || res || {};
        this.avatarBroken = false;
        this.authService.setProfilePictureUrl(this.profile.profile_picture_url || null);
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

  onPhotoSelected(event: any): void {
    const file: File | undefined = event?.target?.files?.[0];
    if (!file) return;

    this.bannerMessage = '';
    this.bannerError = '';

    if (!file.type.startsWith('image/')) {
      this.bannerError = 'Please select a valid image file (JPG, PNG, WEBP).';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.bannerError = 'Profile picture must be 5 MB or smaller.';
      return;
    }

    const fd = new FormData();
    fd.append('profile_picture', file);

    this.uploadingPhoto = true;
    this.cdr.markForCheck();

    this.hrService.updateMyProfile(fd).subscribe({
      next: (res) => {
        this.profile = res?.data || this.profile;
        this.avatarBroken = false;
        this.authService.setProfilePictureUrl(this.profile?.profile_picture_url || null);
        this.uploadingPhoto = false;
        this.bannerMessage = 'Profile photo updated successfully.';
        if (event?.target) event.target.value = '';
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.uploadingPhoto = false;
        this.bannerError = err?.error?.message || 'Failed to upload profile photo.';
        if (event?.target) event.target.value = '';
        this.cdr.markForCheck();
      },
    });
  }

  removePhoto(): void {
    this.bannerMessage = '';
    this.bannerError = '';
    this.uploadingPhoto = true;
    this.cdr.markForCheck();

    this.hrService.updateMyProfile({ remove_profile_picture: true }).subscribe({
      next: (res) => {
        this.profile = res?.data || this.profile;
        this.avatarBroken = false;
        this.authService.setProfilePictureUrl(null);
        this.uploadingPhoto = false;
        this.bannerMessage = 'Profile photo removed.';
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.uploadingPhoto = false;
        this.bannerError = err?.error?.message || 'Failed to remove profile photo.';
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
