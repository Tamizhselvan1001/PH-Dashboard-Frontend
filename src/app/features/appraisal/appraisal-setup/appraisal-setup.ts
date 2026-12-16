import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AppraisalService } from '../../../services/appraisal.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-appraisal-setup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './appraisal-setup.html',
  styleUrls: ['../appraisal-shared.scss'],
})
export class AppraisalSetupComponent implements OnInit {
  loading = true;
  saving = false;
  activeSection: 'CYCLES' | 'TEMPLATES' = 'CYCLES';

  cycles: any[] = [];
  templates: any[] = [];
  selectedTemplate: any = null;

  showNewCycleModal = false;
  showNewTemplateModal = false;

  cycleForm = {
    cycle_code: '',
    name: '',
    description: '',
    start_date: '2026-04-01',
    end_date: '2027-03-31',
    goal_deadline: '2026-05-15',
    review_start_date: '2027-03-01',
    review_end_date: '2027-03-25',
    min_goals_required: 10,
    status: 'GOAL_SETTING',
  };

  templateForm = {
    name: '',
    code: '',
    role_key: 'EMPLOYEE',
    description: '',
    items: [] as any[],
  };

  readonly roleKeyOptions = [
    'EMPLOYEE',
    'TELECALLER',
    'DIGITAL_MARKETING',
    'DEVELOPER',
    'TEAM_LEAD',
    'HR',
    'ASSET_MANAGER',
    'FINANCE',
    'MANAGEMENT',
    'APPRAISAL_MANAGER',
  ];

  readonly categoryOptions = [
    'Core KPI',
    'Quality',
    'Productivity',
    'Process',
    'Compliance',
    'Leadership',
    'People',
    'Reporting',
    'Discipline',
    'Teamwork',
    'Growth',
  ];

  constructor(
    private aprSvc: AppraisalService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading = true;
    this.aprSvc.getCycles().subscribe({
      next: (cycles) => {
        this.cycles = cycles || [];
        this.aprSvc.getTemplates().subscribe({
          next: (tpls) => {
            this.loading = false;
            this.templates = tpls || [];
            if (!this.selectedTemplate && this.templates.length > 0) {
              this.selectedTemplate = this.templates[0];
            } else if (this.selectedTemplate) {
              this.selectedTemplate =
                this.templates.find((t) => t.id === this.selectedTemplate.id) || this.templates[0] || null;
            }
            this.cdr.detectChanges();
          },
          error: () => {
            this.loading = false;
            this.cdr.detectChanges();
          },
        });
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.detail || 'Failed to load appraisal setup.');
        this.cdr.detectChanges();
      },
    });
  }

  openNewCycleModal(): void {
    const year = new Date().getFullYear();
    this.cycleForm = {
      cycle_code: `APR-${year}`,
      name: `FY ${year}-${String(year + 1).slice(-2)} Annual Appraisal`,
      description: 'Annual KPI & Competency Performance Review',
      start_date: `${year}-04-01`,
      end_date: `${year + 1}-03-31`,
      goal_deadline: `${year}-05-15`,
      review_start_date: `${year + 1}-03-01`,
      review_end_date: `${year + 1}-03-25`,
      min_goals_required: 10,
      status: 'GOAL_SETTING',
    };
    this.showNewCycleModal = true;
  }

  createCycle(): void {
    if (!this.cycleForm.cycle_code.trim() || !this.cycleForm.name.trim()) {
      this.toast.error('Cycle code and name are required.');
      return;
    }
    this.saving = true;
    this.aprSvc.createCycle(this.cycleForm).subscribe({
      next: (res) => {
        this.saving = false;
        this.showNewCycleModal = false;
        this.toast.success(res?.detail || 'Cycle created.');
        this.loadAll();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Could not create appraisal cycle.');
        this.cdr.detectChanges();
      },
    });
  }

  updateCycleStatus(cycle: any, nextStatus: string): void {
    this.aprSvc.updateCycle(cycle.id, { status: nextStatus }).subscribe({
      next: (res) => {
        this.toast.success(res?.detail || `Cycle updated to ${nextStatus}.`);
        this.loadAll();
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Failed to update cycle status.');
      },
    });
  }

  enrollAllEmployees(cycle: any): void {
    this.saving = true;
    this.aprSvc.enrollCycle(cycle.id).subscribe({
      next: (res) => {
        this.saving = false;
        this.toast.success(res?.detail || 'Employees enrolled.');
        this.loadAll();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Enrollment failed.');
        this.cdr.detectChanges();
      },
    });
  }

  downloadReport(cycle: any, format: 'csv' | 'xlsx'): void {
    this.aprSvc.exportCycleReport(cycle.id, format).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `appraisal_${cycle.cycle_code}.${format}`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || `Failed to export ${format.toUpperCase()} report.`);
      },
    });
  }

  openNewTemplateModal(): void {
    this.templateForm = {
      name: '',
      code: '',
      role_key: 'EMPLOYEE',
      description: '',
      items: Array.from({ length: 10 }, (_, idx) => ({
        category: this.categoryOptions[idx % this.categoryOptions.length],
        title: `Goal ${idx + 1}`,
        description: '',
        target_value: '100',
        unit: '%',
        weightage: 10,
      })),
    };
    this.showNewTemplateModal = true;
  }

  addTemplateItem(): void {
    this.templateForm.items.push({
      category: 'Core KPI',
      title: '',
      description: '',
      target_value: '',
      unit: '%',
      weightage: 0,
    });
  }

  removeTemplateItem(index: number): void {
    if (this.templateForm.items.length <= 10) {
      this.toast.error('Templates require at least 10 goals.');
      return;
    }
    this.templateForm.items.splice(index, 1);
  }

  get templateWeightageSum(): number {
    const sum = this.templateForm.items.reduce((acc, item) => acc + (Number(item.weightage) || 0), 0);
    return Math.round(sum * 100) / 100;
  }

  saveNewTemplate(): void {
    if (!this.templateForm.name.trim() || !this.templateForm.code.trim()) {
      this.toast.error('Template name and code are required.');
      return;
    }
    if (this.templateForm.items.length < 10) {
      this.toast.error('At least 10 goals are required in a template.');
      return;
    }
    if (Math.abs(this.templateWeightageSum - 100) > 0.01) {
      this.toast.error(`Template weightage must sum to 100% (currently ${this.templateWeightageSum}%).`);
      return;
    }
    this.saving = true;
    this.aprSvc.createTemplate(this.templateForm).subscribe({
      next: (res) => {
        this.saving = false;
        this.showNewTemplateModal = false;
        this.toast.success(res?.detail || 'Goal template created.');
        this.loadAll();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to create goal template.');
        this.cdr.detectChanges();
      },
    });
  }
}
