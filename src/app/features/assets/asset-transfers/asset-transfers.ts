import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AssetService } from '../../../services/asset.service';
import { EmployeeHrService } from '../../../services/employee-hr.service';

@Component({
  selector: 'app-asset-transfers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asset-transfers.html',
  styleUrls: ['../asset-dashboard/asset-dashboard.scss', '../asset-inventory/asset-inventory.scss'],
})
export class AssetTransfersComponent implements OnInit {
  transfers: any[] = [];
  assets: any[] = [];
  employees: any[] = [];
  locations: any[] = [];
  showModal = false;
  saving = false;

  form: any = {
    asset: '',
    transfer_type: 'EMPLOYEE_REASSIGNMENT',
    to_employee: '',
    to_location: '',
    to_department: '',
    transfer_date: new Date().toISOString().slice(0, 10),
    reason: '',
  };

  constructor(
    private assetService: AssetService,
    private hrService: EmployeeHrService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    forkJoin({
      transfers: this.assetService.getTransfers().pipe(catchError(() => of([]))),
      inventory: this.assetService.getInventory().pipe(catchError(() => of({ data: [] }))),
      employees: this.hrService
        .getEmployees({ is_active: 'true' })
        .pipe(catchError(() => of({ data: [] }))),
      locations: this.assetService.getLocations(true).pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ transfers, inventory, employees, locations }) => {
        this.transfers = transfers || [];
        this.assets = (inventory?.data || []).filter((a: any) => a.status !== 'DISPOSED');
        this.employees = employees?.data || employees || [];
        this.locations = locations || [];
        this.cdr.detectChanges();
      },
    });
  }

  submitTransfer(): void {
    if (!this.form.asset || !this.form.reason?.trim()) return;
    this.saving = true;
    this.assetService.createTransfer(this.form).subscribe({
      next: () => {
        this.saving = false;
        this.showModal = false;
        this.loadAll();
      },
      error: () => { this.saving = false; this.cdr.detectChanges(); },
    });
  }

  complete(t: any): void {
    this.assetService.completeTransfer(t.id).subscribe({
      next: () => this.loadAll(),
    });
  }
}
