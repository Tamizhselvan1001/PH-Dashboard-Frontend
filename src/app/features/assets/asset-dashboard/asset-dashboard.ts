import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-asset-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './asset-dashboard.html',
  styleUrls: ['./asset-dashboard.scss'],
})
export class AssetDashboardComponent implements OnInit {
  loading = true;
  data: any = null;

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.cdr.detectChanges();
    this.assetService.getDashboard().subscribe({
      next: (res) => {
        this.data = res;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }
}
