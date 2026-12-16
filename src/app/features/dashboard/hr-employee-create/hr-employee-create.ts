import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, timeout } from 'rxjs';
import { EmployeeHrService } from '../../../services/employee-hr.service';
import { AuthService } from '../../../services/auth.service';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-hr-employee-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hr-employee-create.html',
  styleUrls: ['./hr-employee-create.scss'],
})
export class HrEmployeeCreateComponent implements OnInit {
  employees: any[] = [];
  allEmployeesForManagers: any[] = [];
  offices: any[] = [];
  roles: any[] = [];
  departments: any[] = [];

  loading = false;
  saving = false;
  canEditEmployee = false;
  bannerMessage = '';
  bannerError = '';

  // Filters
  filterSearch = '';
  filterDepartment = '';
  filterStatus = 'all'; // 'all' | 'true' | 'false'

  // Modal state
  showModal = false;
  showViewModal = false;
  viewingEmployee: any = null;
  editingEmployeeId: number | null = null;
  form: any = this.emptyForm();
  selectedRoleIds: number[] = [];
  selectedManagerIds: number[] = [];
  selectedFiles: File[] = [];
  existingDocuments: any[] = [];

  // Profile Picture Upload State
  selectedProfilePhoto: File | null = null;
  profilePhotoPreview: string | null = null;
  removeProfilePhoto = false;
  brokenAvatars = new Set<string>();

  // Inline + Add New Office
  showAddOffice = false;
  officeForm = { name: '', address: '', latitude: 13.0827, longitude: 80.2707, radius_m: 200 };

  // Employee Assets Modal
  showAssetsModal = false;
  assetsModalEmp: any = null;
  employeeAssets: any[] = [];

  constructor(
    private hrService: EmployeeHrService,
    private authService: AuthService,
    private assetService: AssetService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.canEditEmployee = this.hasManagementRole();
    this.loadMeta();
    this.loadEmployees();
  }

  hasManagementRole(): boolean {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const storedRoles = JSON.parse(localStorage.getItem('roles') || '[]');
      const tokens: string[] = [];
      for (const r of [...(user?.roles || []), ...(Array.isArray(storedRoles) ? storedRoles : [])]) {
        if (typeof r === 'string') {
          tokens.push(r);
        } else if (r) {
          if (r.name) tokens.push(String(r.name));
          if (r.code) tokens.push(String(r.code));
        }
      }
      return tokens.some((t) => t.trim().toLowerCase().replace(/_/g, ' ') === 'management');
    } catch {
      return false;
    }
  }

  emptyForm() {
    return {
      emp_id: '',
      name: '',
      designation: '',
      department: '',
      phone: '',
      email: '',
      password: '',
      join_date: new Date().toISOString().slice(0, 10),
      office: '',
      appraisal_manager: '',
      total_leaves: 0,
      wfh_eligible: false,
      is_active: true,
    };
  }

  loadMeta(): void {
    this.hrService.getOfficeLocations().subscribe({
      next: (res) => {
        this.offices = res?.data || res || [];
        this.cdr.detectChanges();
      },
    });
    this.hrService.getRoles().subscribe({
      next: (res) => {
        this.roles = res?.data || res || [];
        this.cdr.detectChanges();
      },
    });
    this.hrService.getDepartments().subscribe({
      next: (res) => {
        this.departments = res?.data || res || [];
        this.cdr.detectChanges();
      },
    });
    this.hrService.getEmployees({ is_active: 'true' }).subscribe({
      next: (res) => {
        this.allEmployeesForManagers = res?.data || [];
        this.cdr.detectChanges();
      },
    });
  }

  get appraisalManagerOptions(): any[] {
    const eligible = (this.allEmployeesForManagers || []).filter((e) => {
      if (e.id === this.editingEmployeeId) return false;
      return (e.roles || []).some(
        (r: any) =>
          r?.code === 'APPRAISAL_MANAGER' ||
          String(r?.name || '').trim().toLowerCase() === 'appraisal manager'
      );
    });
    const currentId = this.form?.appraisal_manager ? Number(this.form.appraisal_manager) : null;
    if (currentId && !eligible.some((e) => e.id === currentId)) {
      const existing = (this.allEmployeesForManagers || []).find((e) => e.id === currentId);
      if (existing) return [existing, ...eligible];
    }
    return eligible;
  }

  loadEmployees(): void {
    this.loading = true;
    this.cdr.detectChanges();

    const params: Record<string, string> = {};
    if (this.filterSearch.trim()) params['search'] = this.filterSearch.trim();
    if (this.filterDepartment) params['department'] = this.filterDepartment;
    if (this.filterStatus !== 'all') params['is_active'] = this.filterStatus;

    this.hrService.getEmployees(params).subscribe({
      next: (res) => {
        const rows = res?.data || [];
        this.employees = rows;
        if (!this.filterSearch && !this.filterDepartment && this.filterStatus === 'all') {
          this.allEmployeesForManagers = rows;
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  get totalCount(): number {
    return this.employees.length;
  }

  get activeCount(): number {
    return this.employees.filter((e) => e.is_active).length;
  }

  get inactiveCount(): number {
    return this.employees.filter((e) => !e.is_active).length;
  }

  get wfhCount(): number {
    return this.employees.filter((e) => e.wfh_eligible).length;
  }

  resetFilters(): void {
    this.filterSearch = '';
    this.filterDepartment = '';
    this.filterStatus = 'all';
    this.loadEmployees();
  }

  openCreateModal(): void {
    this.editingEmployeeId = null;
    this.form = this.emptyForm();
    this.selectedRoleIds = [];
    this.selectedManagerIds = [];
    this.selectedFiles = [];
    this.existingDocuments = [];
    this.selectedProfilePhoto = null;
    this.profilePhotoPreview = null;
    this.removeProfilePhoto = false;
    this.showAddOffice = false;
    this.bannerError = '';
    this.showModal = true;
  }

  openEditModal(emp: any): void {
    if (!this.canEditEmployee) {
      this.bannerError = 'Only users with Management role can edit employee details.';
      this.cdr.detectChanges();
      return;
    }
    this.editingEmployeeId = emp.id;
    this.form = {
      emp_id: emp.emp_id || '',
      name: emp.name || '',
      designation: emp.designation || '',
      department: emp.department || '',
      phone: emp.phone || emp.user_phone || '',
      email: emp.user_email || '',
      password: '',
      join_date: emp.join_date || new Date().toISOString().slice(0, 10),
      office: emp.office || '',
      appraisal_manager: emp.appraisal_manager ? String(emp.appraisal_manager) : '',
      total_leaves: emp.total_leaves ?? 0,
      wfh_eligible: Boolean(emp.wfh_eligible),
      is_active: Boolean(emp.is_active),
    };
    this.selectedRoleIds = (emp.roles || []).map((r: any) => r.id);
    this.selectedManagerIds = [...(emp.manager || [])];
    this.selectedFiles = [];
    this.existingDocuments = [...(emp.documents || [])];
    this.selectedProfilePhoto = null;
    this.profilePhotoPreview = emp.profile_picture_url || null;
    this.removeProfilePhoto = false;
    this.showAddOffice = false;
    this.bannerError = '';
    this.showModal = true;
  }

  openViewModal(emp: any): void {
    this.viewingEmployee = emp;
    this.showViewModal = true;
    this.cdr.detectChanges();
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.viewingEmployee = null;
    this.cdr.detectChanges();
  }

  switchToEditFromView(): void {
    if (!this.canEditEmployee) {
      this.bannerError = 'Only users with Management role can edit employee details.';
      this.cdr.detectChanges();
      return;
    }
    const emp = this.viewingEmployee;
    this.showViewModal = false;
    this.viewingEmployee = null;
    if (emp) {
      this.openEditModal(emp);
    }
    this.cdr.detectChanges();
  }

  onProfilePhotoSelected(event: any): void {
    const file: File | undefined = event?.target?.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.bannerError = 'Please select a valid image file (JPG, PNG, WEBP).';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.bannerError = 'Profile picture must be 5 MB or smaller.';
      return;
    }
    this.bannerError = '';
    this.selectedProfilePhoto = file;
    this.removeProfilePhoto = false;
    const reader = new FileReader();
    reader.onload = () => {
      this.profilePhotoPreview = reader.result as string;
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  clearProfilePhoto(): void {
    this.selectedProfilePhoto = null;
    this.profilePhotoPreview = null;
    this.removeProfilePhoto = true;
  }

  markAvatarBroken(key: string): void {
    this.brokenAvatars.add(key);
    this.cdr.detectChanges();
  }

  openEmployeeAssets(emp: any): void {
    this.assetsModalEmp = emp;
    this.employeeAssets = [];
    this.showAssetsModal = true;
    this.cdr.detectChanges();
    this.assetService.getEmployeeAssets(emp.emp_id).subscribe({
      next: (res) => {
        this.employeeAssets = res?.allocations || [];
        this.cdr.detectChanges();
      },
    });
  }

  toggleRole(roleId: number): void {
    const idx = this.selectedRoleIds.indexOf(roleId);
    if (idx >= 0) this.selectedRoleIds.splice(idx, 1);
    else this.selectedRoleIds.push(roleId);
  }

  toggleManager(empId: number): void {
    const idx = this.selectedManagerIds.indexOf(empId);
    if (idx >= 0) this.selectedManagerIds.splice(idx, 1);
    else this.selectedManagerIds.push(empId);
  }

  onFilesSelected(event: any): void {
    const files = event?.target?.files;
    if (files) this.selectedFiles = Array.from(files);
  }

  saveNewOffice(): void {
    if (!this.officeForm.name.trim()) return;
    this.hrService.createOfficeLocation(this.officeForm).subscribe({
      next: (res) => {
        const created = res?.data || res;
        this.offices = [...this.offices, created];
        this.form.office = created.id;
        this.showAddOffice = false;
        this.officeForm = { name: '', address: '', latitude: 13.0827, longitude: 80.2707, radius_m: 200 };
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.bannerError = err?.error?.detail || 'Failed to add office location.';
        this.cdr.detectChanges();
      },
    });
  }

  deleteDoc(doc: any): void {
    this.hrService.deleteEmployeeDocument(doc.id).subscribe({
      next: () => {
        this.existingDocuments = this.existingDocuments.filter((d) => d.id !== doc.id);
        this.loadEmployees();
      },
    });
  }

  submitEmployee(): void {
    this.bannerMessage = '';
    this.bannerError = '';
    if (this.editingEmployeeId && !this.canEditEmployee) {
      this.bannerError = 'Only users with Management role can edit employee details.';
      this.cdr.detectChanges();
      return;
    }
    if (!this.form.emp_id?.trim() || !this.form.name?.trim() || !this.form.phone?.trim()) {
      this.bannerError = 'Employee ID, Full Name, and Phone Number are required.';
      return;
    }

    const fd = new FormData();
    fd.append('emp_id', this.form.emp_id.trim());
    fd.append('name', this.form.name.trim());
    fd.append('designation', this.form.designation || '');
    fd.append('department', this.form.department || '');
    fd.append('phone', this.form.phone.trim());
    if (this.form.email) fd.append('email', this.form.email.trim());
    if (this.form.password) fd.append('password', this.form.password);
    if (this.form.join_date) fd.append('join_date', this.form.join_date);
    if (this.form.office) fd.append('office', String(this.form.office));
    fd.append('total_leaves', String(this.form.total_leaves ?? 0));
    fd.append('wfh_eligible', String(Boolean(this.form.wfh_eligible)));
    fd.append('is_active', String(Boolean(this.form.is_active)));

    this.selectedRoleIds.forEach((id) => fd.append('role', String(id)));
    this.selectedManagerIds.forEach((id) => fd.append('manager', String(id)));
    fd.append(
      'appraisal_manager',
      this.form.appraisal_manager ? String(this.form.appraisal_manager) : ''
    );
    this.selectedFiles.forEach((f) => fd.append('documents', f));
    if (this.selectedProfilePhoto) {
      fd.append('profile_picture', this.selectedProfilePhoto);
    } else if (this.removeProfilePhoto) {
      fd.append('remove_profile_picture', 'true');
    }

    this.saving = true;
    this.cdr.detectChanges();
    const req$ = this.editingEmployeeId
      ? this.hrService.updateEmployee(this.editingEmployeeId, fd)
      : this.hrService.createEmployee(fd);

    req$
      .pipe(
        timeout(20000),
        finalize(() => {
          this.saving = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res) => {
          this.showModal = false;
          this.brokenAvatars.clear();
          const saved = res?.data;
          const loggedInEmpId = localStorage.getItem('emp_id');
          if (saved && loggedInEmpId && saved.emp_id === loggedInEmpId) {
            this.authService.setProfilePictureUrl(saved.profile_picture_url || null);
          }
          this.bannerMessage = res?.message || 'Employee saved successfully.';
          this.cdr.detectChanges();
          this.loadMeta();
          this.loadEmployees();
        },
        error: (err) => {
          const errs = err?.error?.errors;
          this.bannerError =
            err?.error?.message ||
            (errs ? JSON.stringify(errs) : 'Failed to save employee.');
          this.cdr.detectChanges();
        },
      });
  }

  initials(name: string): string {
    return (name || 'E')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
}
