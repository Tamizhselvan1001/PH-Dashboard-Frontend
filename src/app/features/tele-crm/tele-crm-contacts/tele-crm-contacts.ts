import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';

@Component({
  selector: 'app-tele-crm-contacts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-contacts.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmContactsComponent implements OnInit {
  activeTab: 'contacts' | 'dnc' = 'contacts';
  searchQuery = '';
  contacts: any[] = [];
  dncEntries: any[] = [];
  selectedContact: any = null;

  showCreateModal = false;
  projects: any[] = [];
  campaigns: any[] = [];
  newLead: any = {
    full_name: '',
    phone: '',
    email: '',
    language: 'English',
    city: '',
    project_id: '',
    campaign_id: '',
  };

  dncPhone = '';
  dncReason = '';

  constructor(private crm: TeleCrmService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.crm.getProjects(true).subscribe({ next: (r) => (this.projects = r || []) });
    this.crm.getCampaigns(true).subscribe({ next: (r) => (this.campaigns = r || []) });
    this.loadContacts();
    this.loadDnc();
  }

  loadContacts(): void {
    this.crm.getContacts({ q: this.searchQuery }).subscribe({
      next: (res) => {
        this.contacts = res?.results || [];
        this.cdr.detectChanges();
      },
    });
  }

  loadDnc(): void {
    this.crm.getDncList(this.searchQuery).subscribe({
      next: (res) => {
        this.dncEntries = res?.results || [];
        this.cdr.detectChanges();
      },
    });
  }

  openContact(c: any): void {
    this.crm.getContactDetail(c.id).subscribe({
      next: (res) => {
        this.selectedContact = res;
        this.cdr.detectChanges();
      },
    });
  }

  createLead(): void {
    if (!this.newLead.full_name || !this.newLead.phone) return;
    this.crm.createManualLead(this.newLead).subscribe({
      next: () => {
        this.showCreateModal = false;
        this.newLead = { full_name: '', phone: '', email: '', language: 'English', city: '', project_id: '', campaign_id: '' };
        this.loadContacts();
      },
    });
  }

  addDnc(): void {
    if (!this.dncPhone) return;
    this.crm.addDnc(this.dncPhone, this.dncReason || 'Manual suppression').subscribe({
      next: () => {
        this.dncPhone = '';
        this.dncReason = '';
        this.loadDnc();
        this.loadContacts();
      },
    });
  }

  deactivateDnc(d: any): void {
    this.crm.deactivateDnc(d.id).subscribe({
      next: () => {
        this.loadDnc();
        this.loadContacts();
      },
    });
  }

  anonymize(c: any): void {
    if (!confirm(`Anonymize PII for ${c.full_name}? This cannot be undone.`)) return;
    this.crm.anonymizeContact(c.id, 'DPDP Erasure Request').subscribe({
      next: () => {
        this.selectedContact = null;
        this.loadContacts();
      },
    });
  }
}
