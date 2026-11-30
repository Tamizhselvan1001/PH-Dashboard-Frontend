import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmployeeHrService } from '../../../services/employee-hr.service';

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
  bannerMessage = '';
  bannerError = '';

  // Filters
  filterSearch = '';
  filterDepartment = '';
  filterStatus = 'all'; // 'all' | 'true' | 'false'

  // Modal state
  showModal = false;
  editingEmployeeId: number | null = null;
  form: any = this.emptyForm();
  selectedRoleIds: number[] = [];
  selectedManagerIds: number[] = [];
  selectedFiles: File[] = [];
  existingDocuments: any[] = [];

  // Inline + Add New Office
  showAddOffice = false;
  officeForm = { name: '', address: '', latitude: 13.0827, longitude: 80.2707, radius_m: 200 };

  constructor(private hrService: EmployeeHrService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadMeta();
    this.loadEmployees();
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
      total_leaves: 0,
      wfh_eligible: false,
      is_active: true,
    };
  }

  loadMeta(): void {
    this.hrService.getOfficeLocations().subscribe({
      next: (res) => {
        this.offices = res?.data || res || [];
        this.cdr.markForCheck();
      },
    });
    this.hrService.getRoles().subscribe({
      next: (res) => {
        this.roles = res?.data || res || [];
        this.cdr.markForCheck();
      },
    });
    this.hrService.getDepartments().subscribe({
      next: (res) => {
        this.departments = res?.data || res || [];
        this.cdr.markForCheck();
      },
    });
  }

  loadEmployees(): void {
    this.loading = true;
    this.cdr.markForCheck();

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
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.cdr.markForCheck();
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
    this.showAddOffice = false;
    this.bannerError = '';
    this.showModal = true;
  }

  openEditModal(emp: any): void {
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
      total_leaves: emp.total_leaves ?? 0,
      wfh_eligible: Boolean(emp.wfh_eligible),
      is_active: Boolean(emp.is_active),
    };
    this.selectedRoleIds = (emp.roles || []).map((r: any) => r.id);
    this.selectedManagerIds = [...(emp.manager || [])];
    this.selectedFiles = [];
    this.existingDocuments = [...(emp.documents || [])];
    this.showAddOffice = false;
    this.bannerError = '';
    this.showModal = true;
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
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.bannerError = err?.error?.detail || 'Failed to add office location.';
        this.cdr.markForCheck();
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
    this.selectedFiles.forEach((f) => fd.append('documents', f));

    this.saving = true;
    this.cdr.markForCheck();
    const req$ = this.editingEmployeeId
      ? this.hrService.updateEmployee(this.editingEmployeeId, fd)
      : this.hrService.createEmployee(fd);

    req$.subscribe({
      next: (res) => {
        this.saving = false;
        this.showModal = false;
        this.bannerMessage = res?.message || 'Employee saved successfully.';
        this.loadMeta();
        this.loadEmployees();
      },
      error: (err) => {
        this.saving = false;
        const errs = err?.error?.errors;
        this.bannerError =
          err?.error?.message ||
          (errs ? JSON.stringify(errs) : 'Failed to save employee.');
        this.cdr.markForCheck();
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
