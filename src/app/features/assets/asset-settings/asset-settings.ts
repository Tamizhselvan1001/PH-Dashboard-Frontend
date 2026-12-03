import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-asset-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-settings.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class AssetSettingsComponent implements OnInit {
  activeTab: 'categories' | 'vendors' | 'locations' = 'categories';
  categories: any[] = [];
  vendors: any[] = [];
  locations: any[] = [];
  saving = false;

  catForm: any = { name: '', code: '', description: '', default_depreciation_rate: 20, default_useful_life_years: 3, is_license_category: false };
  vendorForm: any = { name: '', vendor_type: 'BOTH', contact_person: '', phone: '', email: '', gst_number: '' };
  locForm: any = { name: '', code: '', floor_or_zone: '', address: '', is_storage: false };

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    forkJoin({
      categories: this.assetService.getCategories(),
      vendors: this.assetService.getVendors(),
      locations: this.assetService.getLocations(),
    }).subscribe({
      next: ({ categories, vendors, locations }) => {
        this.categories = categories || [];
        this.vendors = vendors || [];
        this.locations = locations || [];
        this.cdr.detectChanges();
      },
    });
  }

  addCategory(): void {
    if (!this.catForm.name || !this.catForm.code) return;
    this.saving = true;
    this.assetService.createCategory(this.catForm).subscribe({
      next: () => {
        this.saving = false;
        this.catForm = { name: '', code: '', description: '', default_depreciation_rate: 20, default_useful_life_years: 3, is_license_category: false };
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }

  addVendor(): void {
    if (!this.vendorForm.name) return;
    this.saving = true;
    this.assetService.createVendor(this.vendorForm).subscribe({
      next: () => {
        this.saving = false;
        this.vendorForm = { name: '', vendor_type: 'BOTH', contact_person: '', phone: '', email: '', gst_number: '' };
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }

  addLocation(): void {
    if (!this.locForm.name || !this.locForm.code) return;
    this.saving = true;
    this.assetService.createLocation(this.locForm).subscribe({
      next: () => {
        this.saving = false;
        this.locForm = { name: '', code: '', floor_or_zone: '', address: '', is_storage: false };
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }
}
