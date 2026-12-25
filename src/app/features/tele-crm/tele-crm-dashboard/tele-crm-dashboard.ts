import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './tele-crm-dashboard.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmDashboardComponent implements OnInit {
  dateFrom = '';
  dateTo = '';
  projectId = '';
  campaignId = '';
  sourceType = '';

  projects: any[] = [];
  campaigns: any[] = [];
  data: any = null;
  loading = false;

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {
    const now = new Date();
    this.dateFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    this.dateTo = now.toISOString().slice(0, 10);
  }

  ngOnInit(): void {
    this.crm.getProjects().subscribe({ next: (r) => (this.projects = r || []) });
    this.crm.getCampaigns().subscribe({ next: (r) => (this.campaigns = r || []) });
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.crm
      .getSupervisorDashboard({
        date_from: this.dateFrom,
        date_to: this.dateTo,
        project_id: this.projectId,
        campaign_id: this.campaignId,
        source_type: this.sourceType,
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.data = res;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }
}
