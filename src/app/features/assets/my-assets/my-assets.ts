import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-my-assets',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './my-assets.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class MyAssetsComponent implements OnInit {
  allocations: any[] = [];
  myRequests: any[] = [];
  categories: any[] = [];
  loading = true;
  saving = false;

  showRequestModal = false;
  reqForm: any = {
    category: '',
    request_type: 'NEW',
    item_specification: '',
    justification: '',
    urgency: 'MEDIUM',
    needed_by: '',
  };

  showDamageModal = false;
  damageForm: any = {
    asset: '',
    maintenance_type: 'DAMAGE_REPORT',
    priority: 'HIGH',
    issue_description: '',
  };

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading = true;
    forkJoin({
      myAssets: this.assetService.getMyAssets(),
      requests: this.assetService.getRequests({ mine: 'true' }),
      categories: this.assetService.getCategories(true),
    }).subscribe({
      next: ({ myAssets, requests, categories }) => {
        this.allocations = myAssets?.allocations || [];
        this.myRequests = requests || [];
        this.categories = categories || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.loading = false; this.cdr.detectChanges(); },
    });
  }

  acknowledge(alloc: any): void {
    this.assetService.acknowledgeAllocation(alloc.id).subscribe({
      next: () => this.loadAll(),
    });
  }

  submitRequest(): void {
    if (!this.reqForm.category || !this.reqForm.item_specification?.trim() || !this.reqForm.justification?.trim()) return;
    this.saving = true;
    this.assetService.createRequest(this.reqForm).subscribe({
      next: () => {
        this.saving = false;
        this.showRequestModal = false;
        this.reqForm = { category: '', request_type: 'NEW', item_specification: '', justification: '', urgency: 'MEDIUM', needed_by: '' };
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }

  openDamage(alloc: any): void {
    this.damageForm = {
      asset: alloc.asset,
      maintenance_type: 'DAMAGE_REPORT',
      priority: 'HIGH',
      issue_description: '',
    };
    this.showDamageModal = true;
    this.cdr.detectChanges();
  }

  submitDamage(): void {
    if (!this.damageForm.asset || !this.damageForm.issue_description?.trim()) return;
    this.saving = true;
    this.assetService.createMaintenance(this.damageForm).subscribe({
      next: () => {
        this.saving = false;
        this.showDamageModal = false;
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }
}
