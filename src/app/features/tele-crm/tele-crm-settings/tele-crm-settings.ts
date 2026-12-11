import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-settings.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmSettingsComponent implements OnInit {
  activeTab: 'campaigns' | 'callers' | 'audit' = 'campaigns';

  projects: any[] = [];
  campaigns: any[] = [];
  showAddInitiative = false;
  savingInitiative = false;
  newInitiative = { code: '', name: '', description: '' };
  newCampaign: any = {
    name: '',
    code: '',
    project: '',
    campaign_type: 'new_lead',
    script: '',
    max_retry_attempts: 4,
    sla_first_contact_minutes: 15,
    cost_spent: 0,
  };

  callers: any[] = [];
  langTextMap: Record<number, string> = {};

  auditLogs: any[] = [];
  auditActionFilter = '';

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadCampaigns();
    this.loadCallers();
    this.loadAuditLogs();
  }

  loadCampaigns(): void {
    this.crm.getProjects().subscribe({
      next: (r) => {
        this.projects = r || [];
        if (this.projects.length && !this.newCampaign.project) {
          this.newCampaign.project = this.projects[0].id;
        }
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

  createCampaign(): void {
    if (!this.newCampaign.name || !this.newCampaign.code || !this.newCampaign.project) return;
    this.crm.createCampaign(this.newCampaign).subscribe({
      next: () => {
        this.newCampaign = {
          name: '',
          code: '',
          project: this.projects[0]?.id || '',
          campaign_type: 'new_lead',
          script: '',
          max_retry_attempts: 4,
          sla_first_contact_minutes: 15,
          cost_spent: 0,
        };
        this.loadCampaigns();
      },
    });
  }

  createInitiative(): void {
    const code = (this.newInitiative.code || '').trim().toUpperCase();
    const name = (this.newInitiative.name || '').trim();
    if (!code || !name || this.savingInitiative) return;
    this.savingInitiative = true;
    this.crm
      .createProject({
        code,
        name,
        description: (this.newInitiative.description || '').trim(),
      })
      .subscribe({
        next: (res) => {
          this.savingInitiative = false;
          this.showAddInitiative = false;
          this.newInitiative = { code: '', name: '', description: '' };
          const createdId = res?.project?.id;
          if (createdId) {
            this.newCampaign.project = createdId;
          }
          this.loadCampaigns();
        },
        error: () => {
          this.savingInitiative = false;
          this.cdr.detectChanges();
        },
      });
  }

  toggleCampaignActive(c: any): void {
    this.crm.updateCampaign(c.id, { is_active: !c.is_active }).subscribe({ next: () => this.loadCampaigns() });
  }

  loadCallers(): void {
    this.crm.getCallers().subscribe({
      next: (res) => {
        this.callers = res || [];
        this.callers.forEach((c) => {
          this.langTextMap[c.user] = (c.languages || []).join(', ');
        });
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  saveCaller(c: any): void {
    const languages = (this.langTextMap[c.user] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    this.crm
      .updateCallerProfile(c.user, {
        languages,
        daily_capacity: c.daily_capacity,
        is_available: c.is_available,
      })
      .subscribe({ next: () => this.loadCallers() });
  }

  loadAuditLogs(): void {
    this.crm.getAuditLogs(this.auditActionFilter).subscribe({
      next: (res) => {
        this.auditLogs = res?.results || [];
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  downloadExport(type: 'pledges' | 'updated_contacts' | 'dnc_list'): void {
    this.crm.exportDailyBundle(type).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tele_crm_${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }
}
