import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-asset-audit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-audit.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class AssetAuditComponent implements OnInit {
  audits: any[] = [];
  locations: any[] = [];
  categories: any[] = [];
  activeAudit: any = null;
  auditItems: any[] = [];
  showNewModal = false;
  saving = false;

  form: any = { title: '', scope_location: '', scope_category: '' };

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    forkJoin({
      audits: this.assetService.getAudits(),
      locations: this.assetService.getLocations(true),
      categories: this.assetService.getCategories(true),
    }).subscribe({
      next: ({ audits, locations, categories }) => {
        this.audits = audits || [];
        this.locations = locations || [];
        this.categories = categories || [];
        this.cdr.detectChanges();
      },
    });
  }

  createAudit(): void {
    if (!this.form.title?.trim()) return;
    this.saving = true;
    this.assetService.createAudit(this.form).subscribe({
      next: (res) => {
        this.saving = false;
        this.showNewModal = false;
        this.form = { title: '', scope_location: '', scope_category: '' };
        this.loadAll();
        if (res?.data?.id) this.openAudit(res.data);
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }

  openAudit(a: any): void {
    this.assetService.getAuditDetail(a.id).subscribe({
      next: (res) => {
        this.activeAudit = res.audit;
        this.auditItems = res.items || [];
        this.cdr.detectChanges();
      },
    });
  }

  markItem(item: any, verification_status: string): void {
    if (!this.activeAudit) return;
    this.assetService.verifyAuditItem(this.activeAudit.id, item.id, { verification_status }).subscribe({
      next: (res) => {
        item.verification_status = res?.data?.verification_status || verification_status;
        this.cdr.detectChanges();
      },
    });
  }

  completeAudit(): void {
    if (!this.activeAudit) return;
    this.assetService.completeAudit(this.activeAudit.id).subscribe({
      next: () => {
        this.activeAudit = null;
        this.loadAll();
      },
    });
  }
}
