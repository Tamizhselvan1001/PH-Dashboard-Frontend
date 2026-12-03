import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-asset-maintenance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-maintenance.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class AssetMaintenanceComponent implements OnInit {
  records: any[] = [];
  assets: any[] = [];
  vendors: any[] = [];
  showModal = false;
  editingId: number | null = null;
  saving = false;
  invoiceFile: File | null = null;

  form: any = {
    asset: '',
    maintenance_type: 'MAINTENANCE_REQUEST',
    priority: 'MEDIUM',
    issue_description: '',
    scheduled_date: '',
    next_maintenance_due: '',
    assigned_vendor: '',
    technician_name: '',
    repair_details: '',
    repair_cost: 0,
    is_warranty_claim: false,
    warranty_claim_number: '',
    warranty_claim_status: 'N/A',
    status: 'REQUESTED',
  };

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    forkJoin({
      records: this.assetService.getMaintenance(),
      inventory: this.assetService.getInventory(),
      vendors: this.assetService.getVendors(true),
    }).subscribe({
      next: ({ records, inventory, vendors }) => {
        this.records = records || [];
        this.assets = inventory?.data || [];
        this.vendors = vendors || [];
        this.cdr.detectChanges();
      },
    });
  }

  openNew(): void {
    this.editingId = null;
    this.form = {
      asset: '',
      maintenance_type: 'MAINTENANCE_REQUEST',
      priority: 'MEDIUM',
      issue_description: '',
      scheduled_date: '',
      next_maintenance_due: '',
      assigned_vendor: '',
      technician_name: '',
      repair_details: '',
      repair_cost: 0,
      is_warranty_claim: false,
      warranty_claim_number: '',
      warranty_claim_status: 'N/A',
      status: 'REQUESTED',
    };
    this.invoiceFile = null;
    this.showModal = true;
    this.cdr.detectChanges();
  }

  openEdit(m: any): void {
    this.editingId = m.id;
    this.form = { ...m };
    this.invoiceFile = null;
    this.showModal = true;
    this.cdr.detectChanges();
  }

  onInvoiceChange(ev: any): void {
    this.invoiceFile = ev?.target?.files?.[0] || null;
  }

  save(): void {
    if (!this.form.asset || !this.form.issue_description?.trim()) return;
    const fd = new FormData();
    const fields = [
      'asset', 'maintenance_type', 'priority', 'issue_description',
      'scheduled_date', 'next_maintenance_due', 'assigned_vendor',
      'technician_name', 'repair_details', 'repair_cost',
      'is_warranty_claim', 'warranty_claim_number', 'warranty_claim_status', 'status',
    ];
    for (const f of fields) {
      const val = this.form[f];
      if (val !== null && val !== undefined && val !== '') fd.append(f, String(val));
    }
    if (this.invoiceFile) fd.append('service_invoice', this.invoiceFile);

    this.saving = true;
    const req$ = this.editingId
      ? this.assetService.updateMaintenance(this.editingId, fd)
      : this.assetService.createMaintenance(fd);
    req$.subscribe({
      next: () => {
        this.saving = false;
        this.showModal = false;
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }
}
