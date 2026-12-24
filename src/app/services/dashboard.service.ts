import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrDashboardService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  getDashboard(): Observable<any> {
    return this.http.get(this.endpoints.hrDashboard);
  }

  refreshDashboard(): Observable<any> {
    return this.http.get(this.endpoints.hrDashboard + '?t=' + Date.now());
  }

  getManagementDashboard(): Observable<any> {
    return this.http.get(this.endpoints.managementDashboard + '?t=' + Date.now());
  }
}
