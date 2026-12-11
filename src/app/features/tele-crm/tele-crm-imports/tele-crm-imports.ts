import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-imports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-imports.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmImportsComponent implements OnInit {
  activeTab: 'upload' | 'webhooks' = 'upload';
  step = 1;
  selectedFile: File | null = null;
  uploadMode: 'previous_contributor' | 'web_chat' | 'website' | 'meta' | 'failed_payments' = 'previous_contributor';
  contactType: 'previous_contributor' | 'web_chat' | 'website' | 'meta' = 'previous_contributor';
  importPurpose = 'existing_records';
  mappingTemplateId = '';
  campaignId = '';

  campaigns: any[] = [];
  templates: any[] = [];
  canonicalFields: string[] = [];
  batches: any[] = [];

  currentBatch: any = null;
  columnMap: Record<string, string> = {};
  saveTemplateName = '';
  sampleRows: any[] = [];
  autoAllocate = true;
  busy = false;
  showSampleFormat = false;

  // Webhooks tab
  health: any = {};
  webhookEvents: any[] = [];
  needsInfoTasks: any[] = [];
  phoneFixMap: Record<number, string> = {};
  selectedPayload: any = null;

  readonly contactTypes = [
    { code: 'previous_contributor', label: 'Previous Contributors', desc: 'Name, Phone, Email, Special Dates & Occasions, Past Contributions' },
    { code: 'web_chat', label: 'Web Chat Leads', desc: 'Tawk.to / Chat leads (Name, Phone, Email, Campaign)' },
    { code: 'website', label: 'Website Leads', desc: 'Website enquiry forms (Name, Phone, Email, Sub-Source)' },
    { code: 'meta', label: 'Meta Leads', desc: 'Facebook / Instagram leads (Name, Phone, Email, Adset)' },
    { code: 'failed_payments', label: 'Failed / Incomplete Payments', desc: 'Daily morning failed/abandoned checkout export (auto-skips paid rows)' },
  ] as const;

  readonly sampleLeadsRows = [
    { name: 'Priya Nair', mobile: '9840011002', email: 'priya.nair@example.com', subSource: 'fb_food_adset_01', interest: 'Food Distribution' },
    { name: 'Sneha Deshmukh', mobile: '9840011004', email: 'sneha.d@example.com', subSource: 'tawk_homepage_widget', interest: 'Toy Gift Drive' },
  ];

  readonly sampleContributorRows = [
    { name: 'Arjun Subramanian', mobile: '9840011001', specialDate: '1988-12-18', occasion: 'Birthday', amount: '5000', campaign: 'Food Distribution' },
    { name: 'Arjun Subramanian', mobile: '9840011001', specialDate: '2024-01-10', occasion: 'Memorial Day', amount: '5000', campaign: 'School Kits' },
    { name: 'Vikram Malhotra', mobile: '9840011005', specialDate: '2025-10-12', occasion: 'Job Promotion', amount: '15000', campaign: 'School Kits' },
  ];

  readonly sampleFailedPaymentRows = [
    { name: 'Arjun Subramanian', mobile: '9840011001', amount: '5000', campaign: 'Food Distribution', reason: 'UPI Timeout', status: 'failed' },
    { name: 'Kavitha Ramesh', mobile: '9840099881', amount: '2500', campaign: 'Toy Gift Drive', reason: 'Dropped at Checkout', status: 'abandoned' },
    { name: 'Meenakshi Sundaram', mobile: '9840011006', amount: '4000', campaign: 'School Kits', reason: 'Completed on retry', status: 'paid' },
  ];

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.crm.getCampaigns().subscribe({ next: (r) => (this.campaigns = r || []) });
    this.loadTemplates();
    this.loadBatches();
    this.loadWebhooks();
  }

  onContactTypeChange(code: 'previous_contributor' | 'web_chat' | 'website' | 'meta' | 'failed_payments'): void {
    this.uploadMode = code;
    if (code === 'failed_payments') {
      this.contactType = 'website';
      this.importPurpose = 'failed_payments';
    } else {
      this.contactType = code;
      this.importPurpose = code === 'previous_contributor' ? 'existing_records' : 'new_leads';
    }
  }

  loadTemplates(): void {
    this.crm.getMappingTemplates().subscribe({
      next: (res) => {
        this.canonicalFields = res?.canonical_fields || [];
        this.templates = res?.templates || [];
        this.cdr.detectChanges();
      },
    });
  }

  loadBatches(): void {
    this.crm.getImportBatches().subscribe({
      next: (res) => {
        this.batches = res || [];
        this.cdr.detectChanges();
      },
    });
  }

  loadWebhooks(): void {
    this.crm.getWebhookHealth().subscribe({
      next: (res) => {
        this.health = res?.health || {};
        this.webhookEvents = res?.events || [];
        this.cdr.detectChanges();
      },
      error: () => {},
    });
    this.crm.getTasks({ needs_contact_info: 'true' }).subscribe({
      next: (res) => {
        this.needsInfoTasks = res?.results || [];
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  onFileSelected(event: any): void {
    this.selectedFile = event?.target?.files?.[0] || null;
  }

  uploadFile(): void {
    if (!this.selectedFile || this.busy) return;
    const fd = new FormData();
    fd.append('file', this.selectedFile);
    fd.append('contact_type', this.contactType);
    fd.append('import_purpose', this.importPurpose);
    if (this.uploadMode === 'failed_payments') fd.append('source_type', 'failed_payment');
    if (this.mappingTemplateId) fd.append('mapping_template_id', this.mappingTemplateId);
    if (this.campaignId) fd.append('default_campaign_id', this.campaignId);

    this.busy = true;
    this.crm.uploadImportBatch(fd).subscribe({
      next: (res) => {
        this.busy = false;
        this.currentBatch = res.batch;
        this.canonicalFields = res.canonical_fields || this.canonicalFields;
        this.columnMap = { ...(res.batch?.column_map || {}) };
        this.step = 2;
        this.loadBatches();
        this.cdr.detectChanges();
      },
      error: () => {
        this.busy = false;
        this.cdr.detectChanges();
      },
    });
  }

  runPreview(): void {
    if (!this.currentBatch || this.busy) return;
    this.busy = true;
    this.crm.previewImportBatch(this.currentBatch.id, this.columnMap, this.saveTemplateName).subscribe({
      next: (res) => {
        this.busy = false;
        this.currentBatch = res.batch;
        this.sampleRows = res.sample_rows || [];
        this.step = 3;
        this.loadTemplates();
        this.loadBatches();
        this.cdr.detectChanges();
      },
      error: () => {
        this.busy = false;
        this.cdr.detectChanges();
      },
    });
  }

  confirmCommit(): void {
    if (!this.currentBatch || this.busy) return;
    this.busy = true;
    this.crm.commitImportBatch(this.currentBatch.id, this.autoAllocate).subscribe({
      next: (res) => {
        this.busy = false;
        this.currentBatch = res.batch;
        this.step = 4;
        this.loadBatches();
        this.cdr.detectChanges();
      },
      error: () => {
        this.busy = false;
        this.cdr.detectChanges();
      },
    });
  }

  rollback(batch: any): void {
    if (!confirm(`Roll back import batch ${batch.batch_code}?`)) return;
    this.crm.rollbackImportBatch(batch.id).subscribe({ next: () => this.loadBatches() });
  }

  downloadErrors(batch: any): void {
    this.crm.downloadImportErrorCsv(batch.id).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${batch.batch_code}_errors.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  resetWizard(): void {
    this.step = 1;
    this.selectedFile = null;
    this.currentBatch = null;
    this.columnMap = {};
    this.sampleRows = [];
    this.saveTemplateName = '';
  }

  replayWebhook(evt: any): void {
    this.crm.replayWebhookEvent(evt.id).subscribe({ next: () => this.loadWebhooks() });
  }

  pullMeta(): void {
    this.crm.pullMetaSafetyNet().subscribe({ next: () => this.loadWebhooks() });
  }

  resolvePhone(task: any): void {
    const phone = this.phoneFixMap[task.id];
    if (!phone) return;
    this.crm.resolveContactInfo(task.id, phone).subscribe({ next: () => this.loadWebhooks() });
  }
}
