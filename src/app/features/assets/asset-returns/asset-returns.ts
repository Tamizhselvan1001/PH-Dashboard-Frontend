import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AssetService } from '../../../services/asset.service';

@Component({
  selector: 'app-asset-returns',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-returns.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class AssetReturnsComponent implements OnInit {
  returns: any[] = [];
  allocatedAssets: any[] = [];
  saving = false;

  showInitModal = false;
  initForm = { asset: '', return_reason: 'RESIGNATION', initiation_notes: '' };

  showStepperModal = false;
  activeReturn: any = null;
  stepForm: any = {
    physical_verified: false,
    physical_verification_notes: '',
    accessories_returned: '',
    missing_accessories: '',
    returned_condition: 'GOOD',
    has_damage: false,
    damage_description: '',
    estimated_recovery_cost: 0,
    post_return_action: 'MAKE_AVAILABLE',
  };
  ackDocFile: File | null = null;

  constructor(private assetService: AssetService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    forkJoin({
      returns: this.assetService.getReturns().pipe(catchError(() => of([]))),
      inventory: this.assetService
        .getInventory({ status: 'ALLOCATED' })
        .pipe(catchError(() => of({ data: [] }))),
    }).subscribe({
      next: ({ returns, inventory }) => {
        this.returns = returns || [];
        this.allocatedAssets = inventory?.data || [];
        this.cdr.detectChanges();
      },
    });
  }

  initiateReturn(): void {
    if (!this.initForm.asset) return;
    this.saving = true;
    this.assetService
      .initiateReturn({
        asset: Number(this.initForm.asset),
        return_reason: this.initForm.return_reason,
        initiation_notes: this.initForm.initiation_notes,
      })
      .subscribe({
        next: () => {
          this.saving = false;
          this.showInitModal = false;
          this.loadAll();
        },
        error: () => { this.saving = false; this.cdr.detectChanges(); },
      });
  }

  openStepper(ret: any): void {
    this.activeReturn = ret;
    this.stepForm = {
      physical_verified: Boolean(ret.physical_verified),
      physical_verification_notes: ret.physical_verification_notes || '',
      accessories_returned: (ret.accessories_returned || []).join(', '),
      missing_accessories: (ret.missing_accessories || []).join(', '),
      returned_condition: ret.returned_condition || 'GOOD',
      has_damage: Boolean(ret.has_damage),
      damage_description: ret.damage_description || '',
      estimated_recovery_cost: ret.estimated_recovery_cost || 0,
      post_return_action: ret.post_return_action || 'MAKE_AVAILABLE',
    };
    this.ackDocFile = null;
    this.showStepperModal = true;
    this.cdr.detectChanges();
  }

  onAckFile(ev: any): void {
    this.ackDocFile = ev?.target?.files?.[0] || null;
  }

  saveSteps(): void {
    if (!this.activeReturn) return;
    const fd = new FormData();
    fd.append('physical_verified', String(this.stepForm.physical_verified));
    fd.append('physical_verification_notes', this.stepForm.physical_verification_notes);
    fd.append('accessories_returned', this.stepForm.accessories_returned);
    fd.append('missing_accessories', this.stepForm.missing_accessories);
    fd.append('returned_condition', this.stepForm.returned_condition);
    fd.append('has_damage', String(this.stepForm.has_damage));
    fd.append('damage_description', this.stepForm.damage_description);
    fd.append('estimated_recovery_cost', String(this.stepForm.estimated_recovery_cost || 0));
    fd.append('post_return_action', this.stepForm.post_return_action);
    if (this.ackDocFile) fd.append('return_acknowledgement_doc', this.ackDocFile);

    this.saving = true;
    this.assetService.updateReturnStep(this.activeReturn.id, fd).subscribe({
      next: (res) => {
        this.saving = false;
        this.activeReturn = res?.data || this.activeReturn;
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }

  completeReturn(): void {
    if (!this.activeReturn) return;
    this.saving = true;
    this.assetService.completeReturn(this.activeReturn.id, this.stepForm.post_return_action).subscribe({
      next: () => {
        this.saving = false;
        this.showStepperModal = false;
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }
}
