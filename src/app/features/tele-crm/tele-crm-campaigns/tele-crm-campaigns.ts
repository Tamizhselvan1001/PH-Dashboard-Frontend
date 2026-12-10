import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-campaigns',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-campaigns.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmCampaignsComponent implements OnInit {
  projects: any[] = [];
  campaigns: any[] = [];

  newProject = { name: '', code: '', description: '' };
  newCampaign: any = {
    name: '',
    code: '',
    project: '',
    campaign_type: 'new_lead',
    script: '',
    max_retry_attempts: 4,
    retry_backoff_hours: 4,
    cool_off_days: 30,
    sla_first_contact_minutes: 15,
    cost_spent: 0,
  };

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.crm.getProjects().subscribe({
      next: (r) => {
        this.projects = r || [];
        this.cdr.detectChanges();
      },
    });
    this.crm.getCampaigns().subscribe({
      next: (r) => {
        this.campaigns = r || [];
        this.cdr.detectChanges();
      },
    });
  }

  createProject(): void {
    if (!this.newProject.name || !this.newProject.code) return;
    this.crm.createProject(this.newProject).subscribe({
      next: () => {
        this.newProject = { name: '', code: '', description: '' };
        this.loadAll();
      },
    });
  }

  createCampaign(): void {
    if (!this.newCampaign.name || !this.newCampaign.code || !this.newCampaign.project) return;
    this.crm.createCampaign(this.newCampaign).subscribe({
      next: () => {
        this.newCampaign = {
          name: '',
          code: '',
          project: '',
          campaign_type: 'new_lead',
          script: '',
          max_retry_attempts: 4,
          retry_backoff_hours: 4,
          cool_off_days: 30,
          sla_first_contact_minutes: 15,
          cost_spent: 0,
        };
        this.loadAll();
      },
    });
  }

  toggleCampaignActive(c: any): void {
    this.crm.updateCampaign(c.id, { is_active: !c.is_active }).subscribe({ next: () => this.loadAll() });
  }
}
