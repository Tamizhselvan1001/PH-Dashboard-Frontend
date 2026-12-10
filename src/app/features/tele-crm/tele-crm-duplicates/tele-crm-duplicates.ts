import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-duplicates',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-duplicates.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmDuplicatesComponent implements OnInit {
  statusFilter = 'pending';
  items: any[] = [];
  notesMap: Record<number, string> = {};

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadItems();
  }

  loadItems(): void {
    this.crm.getDuplicateReviews(this.statusFilter).subscribe({
      next: (res) => {
        this.items = res || [];
        this.cdr.detectChanges();
      },
    });
  }

  resolve(item: any, action: 'merge' | 'create_new' | 'skip'): void {
    this.crm.resolveDuplicate(item.id, action, this.notesMap[item.id] || '').subscribe({
      next: () => this.loadItems(),
    });
  }
}
