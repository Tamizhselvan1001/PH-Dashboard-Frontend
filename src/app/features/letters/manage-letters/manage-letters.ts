import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { LettersService } from '../../../services/letters.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-manage-letters',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './manage-letters.html',
  styleUrls: ['../letters-shared.scss'],
})
export class ManageLettersComponent implements OnInit {
  loading = true;
  saving = false;
  activeTab: 'RECORDS' | 'TEMPLATES' = 'RECORDS';

  employees: any[] = [];
  templates: any[] = [];
  records: any[] = [];
  categories: { value: string; label: string }[] = [];
  summary = {
    total: 0,
    published: 0,
    draft: 0,
    pending_acknowledgement: 0,
    acknowledged: 0,
  };

  // Filters
  filterEmployeeId: string = 'all';
  filterCategory: string = 'all';
  filterStatus: string = 'all';
  filterAckStatus: string = 'all';
  searchQuery = '';

  // Drawer
  selectedDetail: any = null;

  // Issue / Edit Letter Modal
  showLetterModal = false;
  editingLetterId: number | null = null;
  selectedFile: File | null = null;
  customPreviewNotes = '';
  letterForm = {
    employee_id: '',
    template_id: '',
    category: 'OFFER_LETTER',
    title: '',
    issue_date: new Date().toISOString().slice(0, 10),
    effective_date: '',
    status: 'PUBLISHED',
    signatory_name: 'Management',
    signatory_designation: 'Authorized Signatory',
    requires_acknowledgement: false,
    body_content: '',
    internal_notes: '',
  };

  // Template Modal
  showTemplateModal = false;
  editingTemplateId: number | null = null;
  templateForm = {
    code: '',
    name: '',
    category: 'MEMO',
    subject_template: '',
    body_template: '',
    default_requires_acknowledgement: false,
    is_active: true,
  };

  readonly placeholderHints = [
    '{{employee_name}}',
    '{{emp_id}}',
    '{{designation}}',
    '{{department}}',
    '{{join_date}}',
    '{{issue_date}}',
    '{{effective_date}}',
    '{{company_name}}',
    '{{monthly_salary}}',
    '{{annual_ctc}}',
    '{{custom_notes}}',
  ];

  constructor(
    private lettersSvc: LettersService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadMetaAndRecords();
  }

  loadMetaAndRecords(): void {
    this.lettersSvc.getEmployees().subscribe({
      next: (emps) => {
        this.employees = emps || [];
        this.cdr.detectChanges();
      },
    });
    this.loadTemplates();
    this.loadRecords();
  }

  loadTemplates(): void {
    this.lettersSvc.getTemplates().subscribe({
      next: (res) => {
        this.templates = res || [];
        this.cdr.detectChanges();
      },
    });
  }

  loadRecords(): void {
    this.loading = true;
    this.lettersSvc
      .getRecords({
        employee_id: this.filterEmployeeId,
        category: this.filterCategory,
        status: this.filterStatus,
        ack_status: this.filterAckStatus,
        q: this.searchQuery.trim(),
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.summary = res?.summary || this.summary;
          this.categories = res?.categories || [];
          this.records = res?.results || [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.toast.error(err?.error?.detail || 'Failed to load letters.');
          this.cdr.detectChanges();
        },
      });
  }

  openNewLetterModal(): void {
    this.editingLetterId = null;
    this.selectedFile = null;
    this.customPreviewNotes = '';
    this.letterForm = {
      employee_id: this.employees[0]?.id ? String(this.employees[0].id) : '',
      template_id: '',
      category: 'OFFER_LETTER',
      title: '',
      issue_date: new Date().toISOString().slice(0, 10),
      effective_date: new Date().toISOString().slice(0, 10),
      status: 'PUBLISHED',
      signatory_name: 'Management',
      signatory_designation: 'Authorized Signatory',
      requires_acknowledgement: false,
      body_content: '',
      internal_notes: '',
    };
    this.showLetterModal = true;
  }

  openEditLetterModal(row: any): void {
    this.lettersSvc.getRecordDetail(row.id).subscribe({
      next: (res) => {
        const l = res?.letter || row;
        this.editingLetterId = l.id;
        this.selectedFile = null;
        this.customPreviewNotes = '';
        this.letterForm = {
          employee_id: String(l.employee),
          template_id: l.template ? String(l.template) : '',
          category: l.category,
          title: l.title || '',
          issue_date: l.issue_date || new Date().toISOString().slice(0, 10),
          effective_date: l.effective_date || '',
          status: l.status || 'PUBLISHED',
          signatory_name: l.signatory_name || 'Management',
          signatory_designation: l.signatory_designation || 'Authorized Signatory',
          requires_acknowledgement: Boolean(l.requires_acknowledgement),
          body_content: l.body_content || '',
          internal_notes: l.internal_notes || '',
        };
        this.showLetterModal = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Could not load letter for editing.');
      },
    });
  }

  autoFillFromTemplate(): void {
    const tplId = Number(this.letterForm.template_id);
    const empId = Number(this.letterForm.employee_id);
    if (!tplId || !empId) {
      this.toast.error('Select both an employee and a template first.');
      return;
    }
    this.lettersSvc
      .previewTemplate(tplId, {
        employee_id: empId,
        issue_date: this.letterForm.issue_date || null,
        effective_date: this.letterForm.effective_date || null,
        custom_notes: this.customPreviewNotes,
      })
      .subscribe({
        next: (res) => {
          this.letterForm.category = res.category || this.letterForm.category;
          this.letterForm.title = res.title || '';
          this.letterForm.body_content = res.body_content || '';
          this.letterForm.requires_acknowledgement = Boolean(res.requires_acknowledgement);
          this.toast.success('Template populated with employee details. Review & customize as needed.');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.toast.error(err?.error?.detail || 'Failed to populate template.');
        },
      });
  }

  onFileSelected(event: any): void {
    const file: File | undefined = event?.target?.files?.[0];
    this.selectedFile = file || null;
  }

  saveLetter(): void {
    if (!this.letterForm.employee_id || !this.letterForm.title.trim()) {
      this.toast.error('Employee and Letter Title are required.');
      return;
    }
    if (!this.editingLetterId && !this.letterForm.body_content.trim() && !this.selectedFile) {
      this.toast.error('Provide letter content or upload a file (or both).');
      return;
    }

    const fd = new FormData();
    if (!this.editingLetterId) {
      fd.append('employee', this.letterForm.employee_id);
    }
    if (this.letterForm.template_id) fd.append('template', this.letterForm.template_id);
    fd.append('category', this.letterForm.category);
    fd.append('title', this.letterForm.title.trim());
    if (this.letterForm.issue_date) fd.append('issue_date', this.letterForm.issue_date);
    fd.append('effective_date', this.letterForm.effective_date || '');
    fd.append('status', this.letterForm.status);
    fd.append('signatory_name', this.letterForm.signatory_name || 'Management');
    fd.append('signatory_designation', this.letterForm.signatory_designation || 'Authorized Signatory');
    fd.append('requires_acknowledgement', String(Boolean(this.letterForm.requires_acknowledgement)));
    fd.append('body_content', this.letterForm.body_content || '');
    fd.append('internal_notes', this.letterForm.internal_notes || '');
    if (this.selectedFile) {
      fd.append('uploaded_file', this.selectedFile);
    }

    this.saving = true;
    const req$ = this.editingLetterId
      ? this.lettersSvc.updateLetter(this.editingLetterId, fd)
      : this.lettersSvc.createLetter(fd);

    req$.subscribe({
      next: (res) => {
        this.saving = false;
        this.showLetterModal = false;
        this.toast.success(res?.detail || 'Letter saved.');
        this.loadRecords();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to save letter.');
        this.cdr.detectChanges();
      },
    });
  }

  openDetail(row: any): void {
    this.lettersSvc.getRecordDetail(row.id).subscribe({
      next: (res) => {
        this.selectedDetail = res?.letter || row;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Failed to load letter details.');
      },
    });
  }

  publishDraft(row: any): void {
    this.lettersSvc.updateLetter(row.id, { status: 'PUBLISHED' }).subscribe({
      next: (res) => {
        this.toast.success(res?.detail || 'Letter published.');
        this.loadRecords();
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Failed to publish draft.');
      },
    });
  }

  deleteLetter(row: any): void {
    if (!confirm(`Delete letter ${row.reference_number} (${row.title})?`)) return;
    this.lettersSvc.deleteLetter(row.id).subscribe({
      next: (res) => {
        this.toast.success(res?.detail || 'Letter deleted.');
        if (this.selectedDetail?.id === row.id) this.selectedDetail = null;
        this.loadRecords();
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Failed to delete letter.');
      },
    });
  }

  download(letter: any, mode: 'pdf' | 'uploaded'): void {
    this.lettersSvc.downloadLetter(letter.id, mode).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download =
          mode === 'uploaded' && letter.uploaded_filename
            ? letter.uploaded_filename
            : `${letter.reference_number}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Download failed.');
      },
    });
  }

  openNewTemplateModal(): void {
    this.editingTemplateId = null;
    this.templateForm = {
      code: '',
      name: '',
      category: 'MEMO',
      subject_template: '',
      body_template: '',
      default_requires_acknowledgement: false,
      is_active: true,
    };
    this.showTemplateModal = true;
  }

  openEditTemplateModal(tpl: any): void {
    this.editingTemplateId = tpl.id;
    this.templateForm = {
      code: tpl.code,
      name: tpl.name,
      category: tpl.category,
      subject_template: tpl.subject_template,
      body_template: tpl.body_template,
      default_requires_acknowledgement: Boolean(tpl.default_requires_acknowledgement),
      is_active: Boolean(tpl.is_active),
    };
    this.showTemplateModal = true;
  }

  saveTemplate(): void {
    if (!this.templateForm.code.trim() || !this.templateForm.name.trim() || !this.templateForm.subject_template.trim() || !this.templateForm.body_template.trim()) {
      this.toast.error('Code, name, subject template, and body template are required.');
      return;
    }
    this.saving = true;
    const req$ = this.editingTemplateId
      ? this.lettersSvc.updateTemplate(this.editingTemplateId, this.templateForm)
      : this.lettersSvc.createTemplate(this.templateForm);

    req$.subscribe({
      next: (res) => {
        this.saving = false;
        this.showTemplateModal = false;
        this.toast.success(res?.detail || 'Template saved.');
        this.loadTemplates();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to save template.');
        this.cdr.detectChanges();
      },
    });
  }

  categoryBadgeClass(category: string): string {
    switch (category) {
      case 'WARNING_LETTER':
      case 'SHOW_CAUSE_NOTICE':
        return 'bg-danger-subtle text-danger border border-danger-subtle';
      case 'APPRAISAL_LETTER':
      case 'PROMOTION_LETTER':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'OFFER_LETTER':
      case 'CONFIRMATION_LETTER':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'MEMO':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      default:
        return 'bg-light text-dark border';
    }
  }
}
