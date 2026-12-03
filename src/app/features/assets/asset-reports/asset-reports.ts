import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-asset-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-reports.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class AssetReportsComponent implements OnInit {
  reportType: 'utilization' | 'depreciation' | 'maintenance_cost' | 'warranty' = 'utilization';
  headers: string[] = [];
  rows: any[][] = [];
  loading = false;

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.assetService.getReport(this.reportType).subscribe({
      next: (res) => {
        this.headers = res?.headers || [];
        this.rows = res?.rows || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.loading = false; this.cdr.detectChanges(); },
    });
  }

  export(format: 'csv' | 'xlsx'): void {
    this.assetService.exportReport(this.reportType, format).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `asset_${this.reportType}_report.${format}`;
        a.click();
        URL.revokeObjectURL(url);
      },
    });
  }
}
