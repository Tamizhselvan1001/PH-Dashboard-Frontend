import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrWfhService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  getWFHRequests(): Observable<any> {
    return this.http.get(this.endpoints.wfhRequests);
  }

  createWFHRequest(data: any): Observable<any> {
    return this.http.post(this.endpoints.wfhRequests, data);
  }

  approveRejectWFH(id: number, action: string, remarks?: string): Observable<any> {
    const data: any = { action };
    if (remarks) {
      data.remarks = remarks;
    }

    return this.http.post(`${this.endpoints.approveRejectWFH}${id}/approve-reject/`, data);
  }
}
