// src/app/Http/Services/HR/wfh.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EndPoints } from '../Http/endpoints';
// import { EndPoints } from 'src/app/Http/endpoints';
// import { EndPoints } from '../../endpoints';

@Injectable({
  providedIn: 'root',
})
export class HrWfhService {
  constructor(private http: HttpClient, private endpoints: EndPoints) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token') || '';
    return new HttpHeaders({
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json'
    });
  }

  getWFHRequests(): Observable<any> {
    return this.http.get(this.endpoints.wfhRequests, {
      headers: this.getAuthHeaders(),
    });
  }

  createWFHRequest(data: any): Observable<any> {
    return this.http.post(this.endpoints.wfhRequests, data, {
      headers: this.getAuthHeaders(),
    });
  }

  approveRejectWFH(id: number, action: string, remarks?: string): Observable<any> {
    const data: any = { action };
    if (remarks) {
      data.remarks = remarks;
    }

    return this.http.post(`${this.endpoints.approveRejectWFH}${id}/approve-reject/`, data, {
      headers: this.getAuthHeaders(),
    });
  }
}
