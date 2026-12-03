import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-asset-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-history.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class AssetHistoryComponent implements OnInit {
  logs: any[] = [];
  search = '';
  eventType = '';

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.assetService.getHistory({ search: this.search, event_type: this.eventType }).subscribe({
      next: (res) => {
        this.logs = res || [];
        this.cdr.detectChanges();
      },
    });
  }
}
