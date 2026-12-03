import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AssetService } from '../../../services/asset.service';
import { EmployeeHrService } from '../../../services/employee-hr.service';

@Component({
  selector: 'app-asset-allocations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-allocations.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class AssetAllocationsComponent implements OnInit {
  activeTab: 'allocations' | 'requests' = 'allocations';
  allocations: any[] = [];
  requests: any[] = [];
  availableAssets: any[] = [];
  employees: any[] = [];
  saving = false;
  showModal = false;
  handoverFile: File | null = null;

  form: any = {
    asset: '',
    employee: '',
    allocation_date: new Date().toISOString().slice(0, 10),
    condition_at_handover: 'GOOD',
    accessories_issued: '',
    expected_return_date: '',
    linked_request: '',
    notes: '',
  };

  constructor(
    private assetService: AssetService,
    private hrService: EmployeeHrService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    forkJoin({
      allocations: this.assetService.getAllocations(),
      requests: this.assetService.getRequests(),
      inventory: this.assetService.getInventory({ status: 'AVAILABLE' }),
      employees: this.hrService.getEmployees({ is_active: 'true' }),
    }).subscribe({
      next: ({ allocations, requests, inventory, employees }) => {
        this.allocations = allocations || [];
        this.requests = requests || [];
        this.availableAssets = inventory?.data || [];
        this.employees = employees?.data || employees || [];
        this.cdr.detectChanges();
      },
    });
  }

  openAllocate(req?: any): void {
    this.form = {
      asset: '',
      employee: req?.employee || '',
      allocation_date: new Date().toISOString().slice(0, 10),
      condition_at_handover: 'GOOD',
      accessories_issued: '',
      expected_return_date: req?.expected_return_date || '',
      linked_request: req?.id || '',
      notes: '',
    };
    this.handoverFile = null;
    this.showModal = true;
    this.cdr.detectChanges();
  }

  onFileChange(ev: any): void {
    this.handoverFile = ev?.target?.files?.[0] || null;
  }

  submitAllocation(): void {
    if (!this.form.asset || !this.form.employee) return;
    const fd = new FormData();
    fd.append('asset', String(this.form.asset));
    fd.append('employee', String(this.form.employee));
    fd.append('allocation_date', this.form.allocation_date);
    fd.append('condition_at_handover', this.form.condition_at_handover);
    fd.append('accessories_issued', this.form.accessories_issued || '');
    if (this.form.expected_return_date) fd.append('expected_return_date', this.form.expected_return_date);
    if (this.form.linked_request) fd.append('linked_request', String(this.form.linked_request));
    if (this.form.notes) fd.append('notes', this.form.notes);
    if (this.handoverFile) fd.append('handover_document', this.handoverFile);

    this.saving = true;
    this.assetService.createAllocation(fd).subscribe({
      next: () => {
        this.saving = false;
        this.showModal = false;
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }
}
