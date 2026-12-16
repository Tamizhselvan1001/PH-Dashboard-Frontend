import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PoliciesService } from '../../../services/policies.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-manage-policies',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './manage-policies.html',
  styleUrls: ['../policies-shared.scss'],
})
export class ManagePoliciesComponent implements OnInit {
  loading = true;
  saving = false;
  activeTab: 'LIBRARY' | 'COMPLIANCE' = 'LIBRARY';

  documents: any[] = [];
  categories: { value: string; label: string }[] = [];
  departments: string[] = [];
  roles: { code: string; name: string }[] = [];
  summary = {
    total: 0,
    published: 0,
    draft: 0,
    archived: 0,
  };

  filterCategory = 'all';
  filterStatus = 'all';
  searchQuery = '';

  // Create / Edit Modal
  showDocModal = false;
  editingDocId: number | null = null;
  selectedFile: File | null = null;
  docForm = {
    doc_code: '',
    title: '',
    category: 'POLICY',
    version_label: '1.0',
    effective_date: new Date().toISOString().slice(0, 10),
    ack_due_date: '',
    status: 'PUBLISHED',
    is_mandatory_ack: true,
    target_all_employees: true,
    target_departments: [] as string[],
    target_roles: [] as string[],
    summary: '',
    body_content: '',
  };

  // New Version Modal
  showVersionModal = false;
  versionTargetDoc: any = null;
  versionFile: File | null = null;
  versionForm = {
    version_label: '',
    change_notes: '',
    require_reack: true,
    summary: '',
    body_content: '',
    effective_date: new Date().toISOString().slice(0, 10),
    ack_due_date: '',
  };

  // Compliance Drill-Down Drawer
  complianceData: any = null;
  complianceLoading = false;

  constructor(
    private polSvc: PoliciesService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadDocuments();
  }

  loadDocuments(): void {
    this.loading = true;
    this.polSvc
      .getDocuments({
        category: this.filterCategory,
        status: this.filterStatus,
        q: this.searchQuery.trim(),
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.summary = res?.summary || this.summary;
          this.categories = res?.categories || [];
          this.departments = res?.departments || [];
          this.roles = res?.roles || [];
          this.documents = res?.results || [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.toast.error(err?.error?.detail || 'Failed to load policy documents.');
          this.cdr.detectChanges();
        },
      });
  }

  openNewDocModal(): void {
    this.editingDocId = null;
    this.selectedFile = null;
    this.docForm = {
      doc_code: '',
      title: '',
      category: 'POLICY',
      version_label: '1.0',
      effective_date: new Date().toISOString().slice(0, 10),
      ack_due_date: '',
      status: 'PUBLISHED',
      is_mandatory_ack: true,
      target_all_employees: true,
      target_departments: [],
      target_roles: [],
      summary: '',
      body_content: '',
    };
    this.showDocModal = true;
  }

  openEditDocModal(doc: any): void {
    this.editingDocId = doc.id;
    this.selectedFile = null;
    this.docForm = {
      doc_code: doc.doc_code || '',
      title: doc.title || '',
      category: doc.category || 'POLICY',
      version_label: doc.version_label || '1.0',
      effective_date: doc.effective_date || new Date().toISOString().slice(0, 10),
      ack_due_date: doc.ack_due_date || '',
      status: doc.status || 'PUBLISHED',
      is_mandatory_ack: Boolean(doc.is_mandatory_ack),
      target_all_employees: Boolean(doc.target_all_employees),
      target_departments: [...(doc.target_departments || [])],
      target_roles: [...(doc.target_roles || [])],
      summary: doc.summary || '',
      body_content: doc.body_content || '',
    };
    this.showDocModal = true;
  }

  toggleSelection(arr: string[], val: string): void {
    const idx = arr.indexOf(val);
    if (idx === -1) arr.push(val);
    else arr.splice(idx, 1);
  }

  onDocFileSelected(event: any): void {
    this.selectedFile = event?.target?.files?.[0] || null;
  }

  saveDocument(): void {
    if (!this.docForm.title.trim()) {
      this.toast.error('Document title is required.');
      return;
    }
    if (!this.editingDocId && !this.docForm.body_content.trim() && !this.selectedFile) {
      this.toast.error('Provide policy content or upload a file (or both).');
      return;
    }

    const fd = new FormData();
    if (!this.editingDocId && this.docForm.doc_code.trim()) {
      fd.append('doc_code', this.docForm.doc_code.trim());
    }
    fd.append('title', this.docForm.title.trim());
    fd.append('category', this.docForm.category);
    if (!this.editingDocId) {
      fd.append('version_label', this.docForm.version_label || '1.0');
    }
    fd.append('effective_date', this.docForm.effective_date || '');
    fd.append('ack_due_date', this.docForm.ack_due_date || '');
    fd.append('status', this.docForm.status);
    fd.append('is_mandatory_ack', String(Boolean(this.docForm.is_mandatory_ack)));
    fd.append('target_all_employees', String(Boolean(this.docForm.target_all_employees)));
    fd.append('target_departments', JSON.stringify(this.docForm.target_departments));
    fd.append('target_roles', JSON.stringify(this.docForm.target_roles));
    fd.append('summary', this.docForm.summary || '');
    fd.append('body_content', this.docForm.body_content || '');
    if (this.selectedFile) fd.append('uploaded_file', this.selectedFile);

    this.saving = true;
    const req$ = this.editingDocId
      ? this.polSvc.updateDocument(this.editingDocId, fd)
      : this.polSvc.createDocument(fd);

    req$.subscribe({
      next: (res) => {
        this.saving = false;
        this.showDocModal = false;
        this.toast.success(res?.detail || 'Policy saved.');
        this.loadDocuments();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to save policy document.');
        this.cdr.detectChanges();
      },
    });
  }

  openNewVersionModal(doc: any): void {
    this.versionTargetDoc = doc;
    this.versionFile = null;
    const numeric = parseFloat(doc.version_label);
    const suggested = !isNaN(numeric) ? (numeric + 1).toFixed(1) : `${doc.version_label}.1`;
    this.versionForm = {
      version_label: suggested,
      change_notes: '',
      require_reack: true,
      summary: doc.summary || '',
      body_content: doc.body_content || '',
      effective_date: new Date().toISOString().slice(0, 10),
      ack_due_date: doc.ack_due_date || '',
    };
    this.showVersionModal = true;
  }

  onVersionFileSelected(event: any): void {
    this.versionFile = event?.target?.files?.[0] || null;
  }

  publishNewVersion(): void {
    if (!this.versionTargetDoc || !this.versionForm.version_label.trim()) {
      this.toast.error('Enter a new version label.');
      return;
    }
    const fd = new FormData();
    fd.append('version_label', this.versionForm.version_label.trim());
    fd.append('change_notes', this.versionForm.change_notes || '');
    fd.append('require_reack', String(Boolean(this.versionForm.require_reack)));
    fd.append('summary', this.versionForm.summary || '');
    fd.append('body_content', this.versionForm.body_content || '');
    if (this.versionForm.effective_date) fd.append('effective_date', this.versionForm.effective_date);
    fd.append('ack_due_date', this.versionForm.ack_due_date || '');
    if (this.versionFile) fd.append('uploaded_file', this.versionFile);

    this.saving = true;
    this.polSvc.publishNewVersion(this.versionTargetDoc.id, fd).subscribe({
      next: (res) => {
        this.saving = false;
        this.showVersionModal = false;
        this.toast.success(res?.detail || 'New policy version published.');
        this.loadDocuments();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.detail || 'Failed to publish new version.');
        this.cdr.detectChanges();
      },
    });
  }

  deleteDoc(doc: any): void {
    if (!confirm(`Delete ${doc.doc_code} (${doc.title}) and all its acknowledgement logs?`)) return;
    this.polSvc.deleteDocument(doc.id).subscribe({
      next: (res) => {
        this.toast.success(res?.detail || 'Document deleted.');
        if (this.complianceData?.document?.id === doc.id) this.complianceData = null;
        this.loadDocuments();
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Failed to delete document.');
      },
    });
  }

  openComplianceDrawer(doc: any): void {
    this.complianceLoading = true;
    this.complianceData = { document: doc, employees: [] };
    this.polSvc.getDocumentCompliance(doc.id).subscribe({
      next: (res) => {
        this.complianceLoading = false;
        this.complianceData = res;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.complianceLoading = false;
        this.complianceData = null;
        this.toast.error(err?.error?.detail || 'Failed to load compliance details.');
        this.cdr.detectChanges();
      },
    });
  }

  exportReport(format: 'csv' | 'xlsx', documentId?: number): void {
    this.polSvc.exportComplianceReport(format, documentId).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `policy_compliance_report.${format}`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Export failed.');
      },
    });
  }

  download(doc: any, mode: 'pdf' | 'uploaded'): void {
    this.polSvc.downloadDocument(doc.id, mode).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download =
          mode === 'uploaded' && doc.uploaded_filename
            ? doc.uploaded_filename
            : `${doc.doc_code}_v${doc.version_label}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.toast.error(err?.error?.detail || 'Download failed.');
      },
    });
  }

  categoryBadgeClass(category: string): string {
    switch (category) {
      case 'POLICY':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'SOP':
        return 'bg-info-subtle text-info border border-info-subtle';
      case 'CIRCULAR':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      default:
        return 'bg-light text-dark border';
    }
  }
}
