import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TeleCrmService } from '../../../services/tele-crm.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-tele-crm-workspace',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tele-crm-workspace.html',
  styleUrls: ['../tele-crm-shared.scss'],
})
export class TeleCrmWorkspaceComponent implements OnInit, OnDestroy {
  activeQueue = 'new';
  queueCounts: Record<string, number> = {
    new: 0,
    retries: 0,
    pledged: 0,
    payment_rejected: 0,
    due_today: 0,
    overdue: 0,
    interested_later: 0,
    recently_worked: 0,
  };
  queueItems: any[] = [];
  activeLock: any = null;

  currentTask: any = null;
  activeAttempt: any = null;
  isLockedActiveCall = false;
  revealedPhone: string | null = null;
  revealedAltPhone: string | null = null;

  loading = false;
  savingDisposition = false;
  startingCall = false;
  canDial = true;

  projects: any[] = [];
  elapsedSeconds = 0;
  private callTimer: any = null;

  // Silent telemetry timers
  private heartbeatTimer: any = null;
  private idleCheckTimer: any = null;
  private lastUserInteractionAt = Date.now();
  private isIdle = false;

  // Disposition form
  selectedDisposition = '';
  subReason = '';
  preferredLanguage = 'Hindi';
  notes = '';
  durationBucket = '';
  manualDurationSeconds: number | null = null;
  callbackScheduledFor = '';
  followUpDate = '';
  pledgeAmount: number | null = null;
  pledgeFrequency = 'one_time';
  pledgePaymentMode = 'upi';
  pledgeProjectId: number | null = null;
  pledgeDueDate = '';
  externalReference = '';

  // Return Call Modal state
  showReturnCallModal = false;
  returnLookupQuery = '';
  returnCandidates: any[] = [];
  returnSelectedTask: any = null;
  returnDisposition = 'connected_callback';
  returnNotes = '';
  returnSubReason = '';
  returnPreferredLanguage = 'Hindi';
  returnCallbackAt = '';
  returnFollowUpDate = '';
  returnDurationSeconds = 120;
  returnAmount: number | null = null;
  returnFrequency = 'one_time';
  returnPaymentMode = 'upi';
  returnDueDate = '';
  returnExternalRef = '';
  savingReturnCall = false;

  // Mark Pledged Entry Paid / Converted modal state
  markPaidPledge: any = null;
  markPaidAmount: number | null = null;
  markPaidMode = 'upi';
  markPaidRef = '';
  markPaidNotes = '';
  savingMarkPaid = false;

  readonly languageOptions = ['Tamil', 'Hindi', 'Telugu', 'Malayalam', 'Kannada', 'English', 'Other'];
  readonly scriptLanguages = ['English', 'Tamil', 'Hindi', 'Telugu', 'Malayalam'] as const;
  selectedScriptLang: 'English' | 'Tamil' | 'Hindi' | 'Telugu' | 'Malayalam' = 'English';

  // Minimal segregation filters for queue & next-call
  filterContactType = '';
  filterCampaignId = '';
  filterLanguage = '';
  filterSearch = '';
  filterOptions: { campaigns: any[]; has_unmatched_campaign: boolean; languages: string[] } = {
    campaigns: [],
    has_unmatched_campaign: false,
    languages: [],
  };
  readonly contactTypeOptions = [
    { code: 'previous_contributor', label: 'Previous Contributors' },
    { code: 'web_chat', label: 'Web Chat Leads' },
    { code: 'website', label: 'Website Leads' },
    { code: 'meta', label: 'Meta Leads' },
  ];

  // Right Reference Panel (keeps Script, Past History/Payments, and Chat Transcript side-by-side)
  refTab: 'script' | 'contributions' | 'context' = 'script';
  scriptFontSize = 14;

  readonly dispositions = [
    { code: 'connected_callback', label: 'Interested - Call Back Soon' },
    { code: 'connected_interested_later', label: 'Interested Later (1-2 Weeks)' },
    { code: 'other_language', label: 'Other Language' },
    { code: 'connected_pledged', label: 'Committed / Pledged' },
    { code: 'connected_paid', label: 'Paid / Converted' },
    { code: 'connected_already_contributed', label: 'Already Contributed' },
    { code: 'connected_not_interested', label: 'Not Interested' },
    { code: 'no_answer', label: 'No Answer' },
    { code: 'busy', label: 'Busy' },
    { code: 'switched_off', label: 'Switched Off / Not Reachable' },
    { code: 'wrong_number', label: 'Wrong Number' },
    { code: 'dnc_requested', label: 'Do Not Contact (DNC)' },
  ];

  constructor(
    private crm: TeleCrmService,
    private toast: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.crm.logTelemetryEvent('workspace_opened');
    this.loadProjects();
    this.loadNextCall();
    this.loadQueues(this.activeQueue);
    this.startSilentTelemetry();
  }

  ngOnDestroy(): void {
    this.stopCallTimer();
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    if (this.idleCheckTimer) clearInterval(this.idleCheckTimer);
  }

  @HostListener('document:mousemove')
  @HostListener('document:keydown')
  @HostListener('document:click')
  onUserActivity(): void {
    this.lastUserInteractionAt = Date.now();
    if (this.isIdle) {
      this.isIdle = false;
      this.crm.logTelemetryEvent('idle_resumed', this.currentTask?.id ?? null, this.activeAttempt?.id ?? null);
    }
  }

  @HostListener('document:visibilitychange')
  onVisibilityChange(): void {
    const evt = document.hidden ? 'tab_hidden' : 'tab_visible';
    this.crm.logTelemetryEvent(evt, this.currentTask?.id ?? null, this.activeAttempt?.id ?? null);
  }

  private startSilentTelemetry(): void {
    this.heartbeatTimer = setInterval(() => {
      if (!document.hidden && !this.isIdle) {
        this.crm.logTelemetryEvent('heartbeat', this.currentTask?.id ?? null, this.activeAttempt?.id ?? null);
      }
    }, 30000);

    this.idleCheckTimer = setInterval(() => {
      const idleMs = Date.now() - this.lastUserInteractionAt;
      if (!this.isIdle && idleMs >= 180000 && !this.isLockedActiveCall) {
        this.isIdle = true;
        this.crm.logTelemetryEvent('idle_detected', this.currentTask?.id ?? null);
      }
    }, 15000);
  }

  private loadProjects(): void {
    this.crm.getProjects(true).subscribe({
      next: (res) => {
        this.projects = res || [];
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  get activeWorkspaceFilters(): Record<string, any> {
    return {
      contact_type: this.filterContactType,
      campaign_id: this.filterCampaignId,
      language: this.filterLanguage,
      q: this.filterSearch,
    };
  }

  get hasActiveFilters(): boolean {
    return Boolean(
      this.filterContactType ||
        this.filterCampaignId ||
        this.filterLanguage ||
        this.filterSearch.trim()
    );
  }

  onWorkspaceFilterChange(): void {
    this.loadQueues(this.activeQueue);
    if (!this.isLockedActiveCall) {
      this.loadNextCall();
    }
  }

  clearWorkspaceFilters(): void {
    this.filterContactType = '';
    this.filterCampaignId = '';
    this.filterLanguage = '';
    this.filterSearch = '';
    this.onWorkspaceFilterChange();
  }

  adjustScriptFont(delta: number): void {
    this.scriptFontSize = Math.max(12, Math.min(20, this.scriptFontSize + delta));
  }

  loadNextCall(): void {
    this.loading = true;
    this.crm.getNextCall(this.activeWorkspaceFilters).subscribe({
      next: (res) => {
        this.loading = false;
        this.applyTaskPayload(res);
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadQueues(queueName: string): void {
    this.activeQueue = queueName;
    this.crm.logTelemetryEvent('queue_viewed', null, null, { queue: queueName });
    this.crm.getWorkspaceQueues(queueName, this.activeWorkspaceFilters).subscribe({
      next: (res) => {
        if (typeof res?.can_dial === 'boolean') this.canDial = res.can_dial;
        this.queueCounts = res?.counts || this.queueCounts;
        if (res?.filter_options) {
          this.filterOptions = res.filter_options;
        }
        this.queueItems = res?.items || [];
        this.activeLock = res?.active_lock || null;
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  openTaskFromQueue(item: any): void {
    const targetTaskId = item.task || item.id;
    if (this.isLockedActiveCall && this.currentTask && targetTaskId !== this.currentTask.id) {
      this.toast.error(
        `Finish mandatory disposition for ${this.currentTask.lead_code} before opening another lead.`
      );
      return;
    }
    this.loading = true;
    this.crm.getTaskDetail(targetTaskId).subscribe({
      next: (res) => {
        this.loading = false;
        this.applyTaskPayload(res);
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private applyTaskPayload(res: any): void {
    if (typeof res?.can_dial === 'boolean') this.canDial = res.can_dial;
    this.currentTask = res?.task || null;
    this.activeAttempt = res?.active_attempt || null;
    this.isLockedActiveCall = Boolean(res?.is_locked_active_call && this.activeAttempt);
    this.revealedPhone = res?.revealed_phone || null;
    this.revealedAltPhone = res?.revealed_alt_phone || null;
    this.resetDispositionForm();

    if (this.currentTask?.project) {
      this.pledgeProjectId = this.currentTask.project;
    }

    // Auto-select script matching contact language if available, else English, else first filled script
    const map = this.currentTask?.campaign_scripts_by_language || {};
    const contactLangLower = (this.currentTask?.language || '').trim().toLowerCase();
    const matchedLang = this.scriptLanguages.find((l) => l.toLowerCase() === contactLangLower);
    if (matchedLang && (map[matchedLang] || '').trim()) {
      this.selectedScriptLang = matchedLang;
    } else if ((map['English'] || this.currentTask?.campaign_script || '').trim()) {
      this.selectedScriptLang = 'English';
    } else {
      this.selectedScriptLang = this.scriptLanguages.find((l) => (map[l] || '').trim()) || 'English';
    }

    if (this.activeAttempt?.started_at) {
      this.startCallTimer(this.activeAttempt.started_at);
    } else {
      this.stopCallTimer();
    }

    const contribCount =
      (this.currentTask?.contact_detail?.past_contributions || []).length +
      (this.currentTask?.contact_detail?.payment_attempts || []).length;
    if (this.hasAnyCampaignScript()) {
      this.refTab = 'script';
    } else if (contribCount > 0) {
      this.refTab = 'contributions';
    } else if (this.currentTask?.contact_source_detail?.transcript) {
      this.refTab = 'context';
    } else {
      this.refTab = 'script';
    }
  }

  startCall(): void {
    if (!this.currentTask || this.startingCall || !this.canDial) return;
    this.startingCall = true;
    this.crm.startCall(this.currentTask.id).subscribe({
      next: (res) => {
        this.startingCall = false;
        this.revealedPhone = res.phone;
        this.revealedAltPhone = res.alt_phone || null;
        this.activeAttempt = {
          id: res.attempt_id,
          task: res.task_id,
          started_at: res.started_at,
        };
        this.isLockedActiveCall = true;
        this.startCallTimer(res.started_at);
        this.loadQueues(this.activeQueue);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.startingCall = false;
        if (err?.status === 409 && err?.error?.active_task_id) {
          this.loadNextCall();
        }
        this.cdr.detectChanges();
      },
    });
  }

  copyRevealedPhone(): void {
    if (!this.revealedPhone) return;
    navigator.clipboard?.writeText(this.revealedPhone);
    this.crm.logTelemetryEvent('number_copied', this.currentTask?.id ?? null, this.activeAttempt?.id ?? null);
    this.toast.success('Phone number copied to clipboard.');
  }

  onTelClick(): void {
    this.crm.logTelemetryEvent('tel_clicked', this.currentTask?.id ?? null, this.activeAttempt?.id ?? null);
  }

  setFollowUpDays(days: number, forReturnModal = false): void {
    const dt = new Date();
    dt.setDate(dt.getDate() + days);
    const iso = dt.toISOString().slice(0, 10);
    if (forReturnModal) this.returnFollowUpDate = iso;
    else this.followUpDate = iso;
  }

  setPledgeDueDays(days: number, forReturnModal = false): void {
    const dt = new Date();
    dt.setDate(dt.getDate() + days);
    const iso = dt.toISOString().slice(0, 10);
    if (forReturnModal) this.returnDueDate = iso;
    else this.pledgeDueDate = iso;
  }

  submitDisposition(): void {
    if (!this.currentTask || !this.activeAttempt || !this.selectedDisposition || this.savingDisposition) {
      return;
    }
    const payload: any = {
      disposition: this.selectedDisposition,
      sub_reason: this.subReason,
      notes: this.notes,
      duration_bucket: this.durationBucket,
      manual_duration_seconds: this.manualDurationSeconds,
    };

    if (this.selectedDisposition === 'other_language') {
      payload.preferred_language = this.preferredLanguage;
      payload.sub_reason = this.preferredLanguage;
    } else if (this.selectedDisposition === 'connected_interested_later') {
      if (!this.followUpDate) {
        this.toast.error('Please select a follow-up date.');
        return;
      }
      payload.follow_up_date = this.followUpDate;
    } else if (this.selectedDisposition === 'connected_pledged') {
      const amt = Number(this.pledgeAmount);
      if (!amt || amt <= 0) {
        this.toast.error('Please enter a valid Pledge Amount greater than 0.');
        return;
      }
      if (!this.pledgeDueDate) {
        this.toast.error('Please select a Follow-up / Due Date for this Pledged call.');
        return;
      }
      payload.pledge_amount = amt;
      payload.pledge_frequency = this.pledgeFrequency;
      payload.pledge_payment_mode = this.pledgePaymentMode;
      payload.pledge_project_id = this.pledgeProjectId;
      payload.pledge_due_date = this.pledgeDueDate;
      payload.external_reference = this.externalReference;
    } else if (this.selectedDisposition === 'connected_paid') {
      const amt = Number(this.pledgeAmount);
      if (!amt || amt <= 0) {
        this.toast.error('Please enter the Paid Amount greater than 0.');
        return;
      }
      payload.paid_amount = amt;
      payload.pledge_amount = amt;
      payload.pledge_payment_mode = this.pledgePaymentMode;
      payload.pledge_project_id = this.pledgeProjectId;
      payload.external_reference = this.externalReference;
    } else if (this.selectedDisposition === 'connected_already_contributed') {
      const amt = Number(this.pledgeAmount);
      if (amt && amt > 0) payload.pledge_amount = amt;
      payload.pledge_payment_mode = this.pledgePaymentMode;
      payload.external_reference = this.externalReference;
    } else if (
      ['connected_callback', 'connected_interested', 'connected_info_sent'].includes(
        this.selectedDisposition
      ) &&
      this.callbackScheduledFor
    ) {
      payload.callback_scheduled_for = this.callbackScheduledFor;
    }

    this.savingDisposition = true;
    this.crm.submitDisposition(this.currentTask.id, payload).subscribe({
      next: () => {
        this.savingDisposition = false;
        this.stopCallTimer();
        this.isLockedActiveCall = false;
        this.activeAttempt = null;
        this.revealedPhone = null;
        this.revealedAltPhone = null;
        this.resetDispositionForm();
        this.loadQueues(this.activeQueue);
        this.loadNextCall();
        this.cdr.detectChanges();
      },
      error: () => {
        this.savingDisposition = false;
        this.cdr.detectChanges();
      },
    });
  }

  // Return Call Modal flows
  openReturnCallModal(preselectedTask: any = null): void {
    if (this.isLockedActiveCall) {
      this.toast.error('Please save the active call disposition first.');
      return;
    }
    this.showReturnCallModal = true;
    this.returnSelectedTask = preselectedTask;
    this.returnDisposition = 'connected_callback';
    this.returnNotes = '';
    this.returnSubReason = '';
    this.returnCallbackAt = '';
    this.returnFollowUpDate = '';
    this.returnDurationSeconds = 120;
    this.returnAmount = null;
    this.returnFrequency = 'one_time';
    this.returnPaymentMode = 'upi';
    this.returnDueDate = '';
    this.returnExternalRef = '';
    if (!preselectedTask) {
      this.searchReturnCandidates();
    }
  }

  searchReturnCandidates(): void {
    this.crm.lookupRecentLeads(this.returnLookupQuery).subscribe({
      next: (res) => {
        this.returnCandidates = res || [];
        this.cdr.detectChanges();
      },
    });
  }

  submitReturnCall(): void {
    if (!this.returnSelectedTask || !this.returnDisposition || this.savingReturnCall) return;
    const payload: any = {
      disposition: this.returnDisposition,
      notes: this.returnNotes,
      sub_reason: this.returnSubReason,
      manual_duration_seconds: this.returnDurationSeconds,
    };
    if (this.returnDisposition === 'other_language') {
      payload.preferred_language = this.returnPreferredLanguage;
      payload.sub_reason = this.returnPreferredLanguage;
    } else if (this.returnDisposition === 'connected_interested_later') {
      if (!this.returnFollowUpDate) {
        this.toast.error('Please select a follow-up date.');
        return;
      }
      payload.follow_up_date = this.returnFollowUpDate;
    } else if (this.returnDisposition === 'connected_pledged') {
      const amt = Number(this.returnAmount);
      if (!amt || amt <= 0) {
        this.toast.error('Please enter a valid Pledge Amount greater than 0.');
        return;
      }
      if (!this.returnDueDate) {
        this.toast.error('Please select a Follow-up / Due Date for this Pledged call.');
        return;
      }
      payload.pledge_amount = amt;
      payload.pledge_frequency = this.returnFrequency;
      payload.pledge_payment_mode = this.returnPaymentMode;
      payload.pledge_due_date = this.returnDueDate;
      payload.external_reference = this.returnExternalRef;
    } else if (this.returnDisposition === 'connected_paid') {
      const amt = Number(this.returnAmount);
      if (!amt || amt <= 0) {
        this.toast.error('Please enter the Paid Amount greater than 0.');
        return;
      }
      payload.paid_amount = amt;
      payload.pledge_amount = amt;
      payload.pledge_payment_mode = this.returnPaymentMode;
      payload.external_reference = this.returnExternalRef;
    } else if (this.returnDisposition === 'connected_already_contributed') {
      const amt = Number(this.returnAmount);
      if (amt && amt > 0) payload.pledge_amount = amt;
      payload.pledge_payment_mode = this.returnPaymentMode;
      payload.external_reference = this.returnExternalRef;
    } else if (['connected_callback', 'connected_interested'].includes(this.returnDisposition)) {
      payload.callback_scheduled_for = this.returnCallbackAt;
    }

    this.savingReturnCall = true;
    this.crm.logReturnCall(this.returnSelectedTask.id, payload).subscribe({
      next: () => {
        this.savingReturnCall = false;
        this.showReturnCallModal = false;
        this.loadQueues(this.activeQueue);
        if (this.currentTask?.id === this.returnSelectedTask.id) {
          this.openTaskFromQueue(this.currentTask);
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.savingReturnCall = false;
        this.cdr.detectChanges();
      },
    });
  }

  private resetDispositionForm(): void {
    this.selectedDisposition = '';
    this.subReason = '';
    this.preferredLanguage = 'Hindi';
    this.notes = '';
    this.durationBucket = '';
    this.manualDurationSeconds = null;
    this.callbackScheduledFor = '';
    this.followUpDate = '';
    this.pledgeAmount = null;
    this.pledgeFrequency = 'one_time';
    this.pledgePaymentMode = 'upi';
    this.pledgeDueDate = '';
    this.externalReference = '';
  }

  private startCallTimer(startedAtIso: string): void {
    this.stopCallTimer();
    const startMs = new Date(startedAtIso).getTime();
    const update = () => {
      this.elapsedSeconds = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
    };
    update();
    this.callTimer = setInterval(() => {
      update();
      this.cdr.detectChanges();
    }, 1000);
  }

  private stopCallTimer(): void {
    if (this.callTimer) {
      clearInterval(this.callTimer);
      this.callTimer = null;
    }
    this.elapsedSeconds = 0;
  }

  formatDuration(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  openMarkPaidModal(pledge: any): void {
    this.markPaidPledge = pledge;
    this.markPaidAmount = Number(pledge.amount) > 0 ? Number(pledge.amount) : null;
    this.markPaidMode = pledge.payment_mode || 'upi';
    this.markPaidRef = pledge.external_reference || '';
    this.markPaidNotes = '';
  }

  submitMarkPaid(): void {
    if (!this.markPaidPledge || this.savingMarkPaid) return;
    const amt = Number(this.markPaidAmount);
    if (!amt || amt <= 0) {
      this.toast.error('Please enter a valid Paid Amount greater than 0.');
      return;
    }
    this.savingMarkPaid = true;
    this.crm
      .markPledgePaid(this.markPaidPledge.id, {
        paid_amount: amt,
        payment_mode: this.markPaidMode,
        external_reference: this.markPaidRef.trim(),
        notes: this.markPaidNotes.trim(),
      })
      .subscribe({
        next: () => {
          this.savingMarkPaid = false;
          const convertedTaskId = this.markPaidPledge.task;
          this.markPaidPledge = null;
          this.toast.success('Marked Paid / Converted and sent to Management & Admin review.');
          this.loadQueues(this.activeQueue);
          if (this.currentTask?.id === convertedTaskId) {
            this.openTaskFromQueue(this.currentTask);
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.savingMarkPaid = false;
          this.cdr.detectChanges();
        },
      });
  }

  get currentOpenPledge(): any {
    return (this.currentTask?.pledges || []).find((p: any) => p.status === 'pledged') || null;
  }

  get currentRejectedPledge(): any {
    return (this.currentTask?.pledges || []).find((p: any) => p.status === 'payment_rejected') || null;
  }

  get currentReportedPaidPledge(): any {
    return (this.currentTask?.pledges || []).find((p: any) => p.status === 'reported_paid') || null;
  }

  get currentVerifiedPledge(): any {
    return (this.currentTask?.pledges || []).find((p: any) => p.status === 'verified_paid') || null;
  }

  get needsCallbackInput(): boolean {
    return ['connected_callback', 'connected_interested'].includes(this.selectedDisposition);
  }

  get needsReasonInput(): boolean {
    return ['connected_not_interested', 'dnc_requested'].includes(this.selectedDisposition);
  }

  hasAnyCampaignScript(): boolean {
    const map = this.currentTask?.campaign_scripts_by_language || {};
    if ((this.currentTask?.campaign_script || '').trim()) return true;
    return this.scriptLanguages.some((l) => Boolean((map[l] || '').trim()));
  }

  activeCampaignScript(): string {
    const map = this.currentTask?.campaign_scripts_by_language || {};
    const selected = (map[this.selectedScriptLang] || '').trim();
    if (selected) return selected;
    if (this.selectedScriptLang === 'English') {
      return (this.currentTask?.campaign_script || '').trim();
    }
    return '';
  }
}
