import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-integrations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-integrations.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmIntegrationsComponent implements OnInit {
  health: any = {};
  events: any[] = [];
  needsInfoTasks: any[] = [];
  phoneFixMap: Record<number, string> = {};
  selectedPayload: any = null;

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.crm.getWebhookHealth().subscribe({
      next: (res) => {
        this.health = res?.health || {};
        this.events = res?.events || [];
        this.cdr.detectChanges();
      },
    });
    this.crm.getTasks({ needs_contact_info: 'true' }).subscribe({
      next: (res) => {
        this.needsInfoTasks = res?.results || [];
        this.cdr.detectChanges();
      },
    });
  }

  replay(evt: any): void {
    this.crm.replayWebhookEvent(evt.id).subscribe({ next: () => this.loadAll() });
  }

  pullMeta(): void {
    this.crm.pullMetaSafetyNet().subscribe({ next: () => this.loadAll() });
  }

  resolvePhone(task: any): void {
    const phone = this.phoneFixMap[task.id];
    if (!phone) return;
    this.crm.resolveContactInfo(task.id, phone).subscribe({
      next: () => this.loadAll(),
    });
  }
}
