import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-asset-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-inventory.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', './asset-inventory.scss'],
})
export class AssetInventoryComponent implements OnInit {
  activeTab: 'inventory' | 'procurement' = 'inventory';
  loading = true;
  saving = false;

  assets: any[] = [];
  procurements: any[] = [];
  categories: any[] = [];
  vendors: any[] = [];
  locations: any[] = [];

  // Filters
  filterSearch = '';
  filterCategory = '';
  filterStatus = '';

  // Create / Edit Asset Modal
  showAssetModal = false;
  editingAssetId: number | null = null;
  assetForm: any = this.emptyAssetForm();
  assetPhotoFile: File | null = null;

  // Bulk Import Modal
  showImportModal = false;
  importFile: File | null = null;
  importResult: any = null;

  // 360 Asset Profile Modal
  showProfileModal = false;
  profileData: any = null;
  profileTab: 'overview' | 'maintenance' | 'allocations' | 'transfers' | 'history' = 'overview';

  // Procurement Modal
  showProcModal = false;
  procForm: any = {
    category: '',
    item_name: '',
    brand_model: '',
    quantity: 1,
    vendor: '',
    estimated_unit_cost: 0,
    po_number: '',
    expected_delivery_date: '',
    specifications: '',
  };

  // Receive Procurement Modal (captures pre-assigned asset_tag for each unit)
  showReceiveModal = false;
  receivingProc: any = null;
  receiveLocationId: any = '';
  receiveItems: Array<{ asset_tag: string; serial_number: string; name: string }> = [];

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  emptyAssetForm() {
    return {
      asset_tag: '',
      name: '',
      category: '',
      brand: '',
      model_number: '',
      serial_number: '',
      condition: 'NEW',
      current_location: '',
      vendor: '',
      purchase_date: '',
      purchase_cost: 0,
      invoice_number: '',
      depreciation_method: 'SLM',
      depreciation_rate: 20,
      useful_life_years: 3,
      salvage_value: 0,
      warranty_expiry: '',
      amc_expiry: '',
      license_key: '',
      subscription_seats: '',
      license_renewal_date: '',
      notes: '',
    };
  }

  loadAll(): void {
    this.loading = true;
    this.cdr.detectChanges();
    forkJoin({
      inventory: this.assetService.getInventory({
        search: this.filterSearch,
        category: this.filterCategory,
        status: this.filterStatus,
      }),
      procurements: this.assetService.getProcurements(),
      categories: this.assetService.getCategories(true),
      vendors: this.assetService.getVendors(true),
      locations: this.assetService.getLocations(true),
    }).subscribe({
      next: ({ inventory, procurements, categories, vendors, locations }) => {
        this.assets = inventory?.data || [];
        this.procurements = procurements || [];
        this.categories = categories || [];
        this.vendors = vendors || [];
        this.locations = locations || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  openCreateAsset(): void {
    this.editingAssetId = null;
    this.assetForm = this.emptyAssetForm();
    this.assetPhotoFile = null;
    this.showAssetModal = true;
    this.cdr.detectChanges();
  }

  openEditAsset(a: any): void {
    this.editingAssetId = a.id;
    this.assetForm = { ...a };
    this.assetPhotoFile = null;
    this.showAssetModal = true;
    this.cdr.detectChanges();
  }

  onPhotoChange(ev: any): void {
    this.assetPhotoFile = ev?.target?.files?.[0] || null;
  }

  saveAsset(): void {
    if (!this.assetForm.asset_tag?.trim() || !this.assetForm.name?.trim() || !this.assetForm.category) {
      return;
    }
    const fd = new FormData();
    const fields = [
      'asset_tag', 'name', 'category', 'brand', 'model_number', 'serial_number',
      'condition', 'current_location', 'vendor', 'purchase_date', 'purchase_cost',
      'invoice_number', 'depreciation_method', 'depreciation_rate', 'useful_life_years',
      'salvage_value', 'warranty_expiry', 'amc_expiry', 'license_key', 'subscription_seats',
      'license_renewal_date', 'notes',
    ];
    for (const f of fields) {
      const val = this.assetForm[f];
      if (val !== null && val !== undefined && val !== '') {
        fd.append(f, String(val));
      }
    }
    if (this.assetPhotoFile) {
      fd.append('photo', this.assetPhotoFile);
    }

    this.saving = true;
    this.cdr.detectChanges();
    const req$ = this.editingAssetId
      ? this.assetService.updateAsset(this.editingAssetId, fd)
      : this.assetService.createAsset(fd);
    req$.subscribe({
      next: () => {
        this.saving = false;
        this.showAssetModal = false;
        this.loadAll();
      },
      error: () => {
        this.saving = false;
        this.cdr.detectChanges();
      },
    });
  }

  openProfile(a: any): void {
    this.profileTab = 'overview';
    this.profileData = null;
    this.showProfileModal = true;
    this.cdr.detectChanges();
    this.assetService.getAssetProfile(a.id).subscribe({
      next: (res) => {
        this.profileData = res;
        this.cdr.detectChanges();
      },
    });
  }

  onImportFileSelected(ev: any): void {
    this.importFile = ev?.target?.files?.[0] || null;
  }

  runBulkImport(): void {
    if (!this.importFile) return;
    this.saving = true;
    this.assetService.bulkImportAssets(this.importFile).subscribe({
      next: (res) => {
        this.saving = false;
        this.importResult = res;
        this.loadAll();
      },
      error: () => {
        this.saving = false;
        this.cdr.detectChanges();
      },
    });
  }

  saveProcurement(): void {
    if (!this.procForm.category || !this.procForm.item_name) return;
    this.saving = true;
    this.assetService.createProcurement(this.procForm).subscribe({
      next: () => {
        this.saving = false;
        this.showProcModal = false;
        this.loadAll();
      },
      error: () => {
        this.saving = false;
        this.cdr.detectChanges();
      },
    });
  }

  openReceiveModal(proc: any): void {
    this.receivingProc = proc;
    this.receiveLocationId = '';
    const qty = Math.max(1, Number(proc.quantity || 1));
    this.receiveItems = Array.from({ length: qty }, () => ({
      asset_tag: '',
      serial_number: '',
      name: proc.item_name,
    }));
    this.showReceiveModal = true;
    this.cdr.detectChanges();
  }

  submitReceiveProcurement(): void {
    if (!this.receivingProc) return;
    if (this.receiveItems.some((i) => !i.asset_tag.trim())) return;
    this.saving = true;
    this.assetService
      .receiveProcurement(this.receivingProc.id, {
        location: this.receiveLocationId ? Number(this.receiveLocationId) : null,
        items: this.receiveItems,
      })
      .subscribe({
        next: () => {
          this.saving = false;
          this.showReceiveModal = false;
          this.loadAll();
        },
        error: () => {
          this.saving = false;
          this.cdr.detectChanges();
        },
      });
  }
}
