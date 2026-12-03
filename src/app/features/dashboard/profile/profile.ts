import { ChangeDetectorRef, Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, timeout } from 'rxjs';
import { EmployeeHrService } from '../../../services/employee-hr.service';
import { AuthService } from '../../../services/auth.service';
import { AssetService } from '../../../services/asset.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrls: ['./profile.scss'],
})
export class ProfileComponent implements OnInit {
  private readonly _profile = signal<any>(null);
  private readonly _loading = signal(true);
  private readonly _isEditing = signal(false);
  private readonly _savingProfile = signal(false);
  private readonly _savingPassword = signal(false);
  private readonly _uploadingPhoto = signal(false);
  private readonly _uploadingDoc = signal(false);

  get profile(): any { return this._profile(); }
  set profile(v: any) { this._profile.set(v); }

  get loading(): boolean { return this._loading(); }
  set loading(v: boolean) { this._loading.set(v); }

  get isEditing(): boolean { return this._isEditing(); }
  set isEditing(v: boolean) { this._isEditing.set(v); }

  get savingProfile(): boolean { return this._savingProfile(); }
  set savingProfile(v: boolean) { this._savingProfile.set(v); }

  get savingPassword(): boolean { return this._savingPassword(); }
  set savingPassword(v: boolean) { this._savingPassword.set(v); }

  get uploadingPhoto(): boolean { return this._uploadingPhoto(); }
  set uploadingPhoto(v: boolean) { this._uploadingPhoto.set(v); }

  get uploadingDoc(): boolean { return this._uploadingDoc(); }
  set uploadingDoc(v: boolean) { this._uploadingDoc.set(v); }

  avatarBroken = false;
  bannerMessage = '';
  bannerError = '';

  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  readonly requiredDocChecklist = [
    '10th Marksheet',
    '12th Marksheet',
    'Degree Certificate',
    'Aadhaar Card',
    'PAN Card',
    'Prev. Company Experience',
    'Prev. Company Last Month Payslip',
  ];

  editForm = {
    name: '',
    phone: '',
    email: '',
    date_of_birth: '',
    gender: '',
    blood_group: '',
    personal_email: '',
    personal_mobile_number: '',
    marital_status: '',
    current_address: '',
    permanent_address: '',
    emergency_contact_name: '',
    emergency_contact_relationship: '',
    emergency_contact_number: '',
  };

  readonly genderOptions = ['Male', 'Female', 'Other', 'Prefer not to say'];
  readonly bloodGroupOptions = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  readonly maritalStatusOptions = ['Single', 'Married', 'Divorced', 'Widowed', 'Other'];
  readonly relationshipOptions = [
    'Father',
    'Mother',
    'Spouse',
    'Brother',
    'Sister',
    'Son',
    'Daughter',
    'Friend',
    'Other',
  ];

  passwordForm = {
    current_password: '',
    new_password: '',
    confirm_password: '',
  };

  constructor(
    private hrService: EmployeeHrService,
    private authService: AuthService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.cdr.detectChanges();
    this.hrService
      .getMyProfile()
      .pipe(
        timeout(20000),
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res) => {
          this.profile = res?.data || res || {};
          this.avatarBroken = false;
          this.authService.setProfilePictureUrl(this.profile.profile_picture_url || null);
          this.syncEditForm(this.profile);
        },
        error: () => {
          this.toast.error('Failed to load profile.');
        },
      });
  }

  onPhotoSelected(event: any): void {
    const file: File | undefined = event?.target?.files?.[0];
    if (!file) return;

    this.bannerMessage = '';
    this.bannerError = '';

    if (!file.type.startsWith('image/')) {
      this.toast.error('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('Profile picture must be 5 MB or smaller.');
      return;
    }

    const fd = new FormData();
    fd.append('profile_picture', file);

    this.uploadingPhoto = true;
    this.cdr.detectChanges();

    this.hrService
      .updateMyProfile(fd)
      .pipe(
        timeout(20000),
        finalize(() => {
          this.uploadingPhoto = false;
          if (event?.target) event.target.value = '';
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res) => {
          this.profile = res?.data || this.profile;
          this.avatarBroken = false;
          this.authService.setProfilePictureUrl(this.profile?.profile_picture_url || null);
        },
        error: () => {},
      });
  }

  removePhoto(): void {
    this.bannerMessage = '';
    this.bannerError = '';
    this.uploadingPhoto = true;
    this.cdr.detectChanges();

    this.hrService
      .updateMyProfile({ remove_profile_picture: true })
      .pipe(
        timeout(20000),
        finalize(() => {
          this.uploadingPhoto = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res) => {
          this.profile = res?.data || this.profile;
          this.avatarBroken = false;
          this.authService.setProfilePictureUrl(null);
        },
        error: () => {},
      });
  }

  startEditing(): void {
    this.bannerMessage = '';
    this.bannerError = '';
    this.isEditing = true;
    this.cdr.detectChanges();
  }

  cancelEditing(): void {
    this.syncEditForm(this.profile);
    this.isEditing = false;
    this.cdr.detectChanges();
  }

  saveAllProfileDetails(): void {
    this.bannerMessage = '';
    this.bannerError = '';
    this.savingProfile = true;
    this.cdr.detectChanges();

    this.hrService
      .updateMyProfile(this.editForm)
      .pipe(
        timeout(20000),
        finalize(() => {
          this.savingProfile = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res) => {
          this.profile = res?.data || this.profile;
          this.syncEditForm(this.profile);
          this.isEditing = false;
        },
        error: (err) => {
          if (err?.name === 'TimeoutError') {
            this.toast.error('Request timed out. Please try again.');
          }
        },
      });
  }

  private syncEditForm(p: any): void {
    this.editForm = {
      name: p?.name || '',
      phone: p?.phone || p?.user_phone || '',
      email: p?.user_email || '',
      date_of_birth: p?.date_of_birth || '',
      gender: p?.gender || '',
      blood_group: p?.blood_group || '',
      personal_email: p?.personal_email || '',
      personal_mobile_number: p?.personal_mobile_number || '',
      marital_status: p?.marital_status || '',
      current_address: p?.current_address || '',
      permanent_address: p?.permanent_address || '',
      emergency_contact_name: p?.emergency_contact_name || '',
      emergency_contact_relationship: p?.emergency_contact_relationship || '',
      emergency_contact_number: p?.emergency_contact_number || '',
    };
  }

  changePassword(): void {
    this.bannerMessage = '';
    this.bannerError = '';
    if (!this.passwordForm.current_password || !this.passwordForm.new_password) {
      this.toast.error('Current and new password are required.');
      return;
    }
    if (this.passwordForm.new_password !== this.passwordForm.confirm_password) {
      this.toast.error('New password and confirm password do not match.');
      return;
    }

    this.savingPassword = true;
    this.cdr.detectChanges();
    this.hrService
      .updateMyProfile({
        current_password: this.passwordForm.current_password,
        new_password: this.passwordForm.new_password,
      })
      .pipe(
        timeout(20000),
        finalize(() => {
          this.savingPassword = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          this.passwordForm = { current_password: '', new_password: '', confirm_password: '' };
        },
        error: (err) => {
          if (err?.name === 'TimeoutError') {
            this.toast.error('Request timed out. Please try again.');
          }
        },
      });
  }

  get samplePdfFileName(): string {
    const id = (this.profile?.emp_id || 'PH005').trim();
    const cleanName = String(this.profile?.name || 'Sivasankar')
      .trim()
      .replace(/\s+/g, '_');
    return `${id}_${cleanName}.pdf`;
  }

  onDocumentSelected(event: any, replaceDocId?: number): void {
    const file: File | undefined = event?.target?.files?.[0];
    if (!file) return;

    this.bannerMessage = '';
    this.bannerError = '';

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      this.toast.error('Please upload a single combined PDF (.pdf) file.');
      if (event?.target) event.target.value = '';
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      this.toast.error('Document PDF must be 15 MB or smaller.');
      if (event?.target) event.target.value = '';
      return;
    }

    const fd = new FormData();
    fd.append('document', file);
    if (replaceDocId) {
      fd.append('replace_document_id', String(replaceDocId));
    }

    this.uploadingDoc = true;
    this.cdr.detectChanges();

    this.hrService
      .updateMyProfile(fd)
      .pipe(
        timeout(20000),
        finalize(() => {
          this.uploadingDoc = false;
          if (event?.target) event.target.value = '';
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res) => {
          this.profile = res?.data || this.profile;
        },
        error: (err) => {
          if (err?.name === 'TimeoutError') {
            this.toast.error('Upload timed out. Please try again.');
          }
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
