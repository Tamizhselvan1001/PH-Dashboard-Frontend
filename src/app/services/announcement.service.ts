import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { EndPoints } from '../Http/endpoints';

export type AnnouncementCategory = 'HOLIDAY' | 'EVENT' | 'MEETING' | 'OCCURRENCE' | 'GENERAL';
export type AnnouncementPriority = 'NORMAL' | 'IMPORTANT' | 'URGENT';

export interface AnnouncementItem {
  id: number | string;
  title: string;
  category: AnnouncementCategory;
  category_display?: string;
  event_date: string;
  end_date?: string | null;
  event_time?: string | null;
  location_or_link?: string;
  description?: string;
  priority: AnnouncementPriority;
  priority_display?: string;
  office_location?: number | null;
  office_location_name?: string;
  is_active: boolean;
  created_by_name?: string;
  days_until?: number;
  is_today?: boolean;
  is_expired?: boolean;
  source?: 'ANNOUNCEMENT' | 'HOLIDAY';
}

export interface AnnouncementPayload {
  title: string;
  category: AnnouncementCategory;
  event_date: string;
  end_date?: string | null;
  event_time?: string | null;
  location_or_link?: string;
  description?: string;
  priority?: AnnouncementPriority;
  office_location?: number | null;
  is_active?: boolean;
}

export interface AnnouncementListResponse {
  count: number;
  can_manage: boolean;
  data: AnnouncementItem[];
}

export const ANNOUNCEMENT_CATEGORIES: Array<{
  code: AnnouncementCategory;
  label: string;
  shortLabel: string;
  icon: string;
  badgeClass: string;
}> = [
  {
    code: 'OCCURRENCE',
    label: 'Special Day / Observance',
    shortLabel: 'Practice',
    icon: 'bi-globe2',
    badgeClass: 'cat-occurrence',
  },
  {
    code: 'EVENT',
    label: 'Upcoming Event',
    shortLabel: 'Event',
    icon: 'bi-stars',
    badgeClass: 'cat-event',
  },
  {
    code: 'GENERAL',
    label: 'General Announcement',
    shortLabel: 'General',
    icon: 'bi-megaphone-fill',
    badgeClass: 'cat-general',
  },
  {
    code: 'MEETING',
    label: 'Upcoming Meeting',
    shortLabel: 'Meeting',
    icon: 'bi-camera-video-fill',
    badgeClass: 'cat-meeting',
  },
  // {
  //   code: 'HOLIDAY',
  //   label: 'Upcoming Holiday',
  //   shortLabel: 'Holiday',
  //   icon: 'bi-flag-fill',
  //   badgeClass: 'cat-holiday',
  // },
];

@Injectable({
  providedIn: 'root',
})
export class AnnouncementService {
  constructor(
    private http: HttpClient,
    private endpoints: EndPoints,
  ) {}

  getAnnouncements(paramsObj?: {
    category?: string;
    include_inactive?: boolean;
    status?: 'active' | 'inactive' | 'all';
    include_holidays?: boolean;
    search?: string;
    all_offices?: boolean;
  }): Observable<AnnouncementListResponse> {
    let params = new HttpParams();
    if (paramsObj) {
      if (paramsObj.category) params = params.set('category', paramsObj.category);
      if (paramsObj.include_inactive !== undefined) {
        params = params.set('include_inactive', String(paramsObj.include_inactive));
      }
      if (paramsObj.status) params = params.set('status', paramsObj.status);
      if (paramsObj.include_holidays !== undefined) {
        params = params.set('include_holidays', String(paramsObj.include_holidays));
      }
      if (paramsObj.search) params = params.set('search', paramsObj.search);
      if (paramsObj.all_offices !== undefined) {
        params = params.set('all_offices', String(paramsObj.all_offices));
      }
    }
    return this.http.get<AnnouncementListResponse>(this.endpoints.announcements, { params });
  }

  createAnnouncement(
    payload: AnnouncementPayload,
  ): Observable<{ detail: string; data: AnnouncementItem }> {
    return this.http.post<{ detail: string; data: AnnouncementItem }>(
      this.endpoints.announcements,
      payload,
    );
  }

  updateAnnouncement(
    id: number | string,
    payload: Partial<AnnouncementPayload>,
  ): Observable<{ detail: string; data: AnnouncementItem }> {
    return this.http.patch<{ detail: string; data: AnnouncementItem }>(
      `${this.endpoints.announcements}${id}/`,
      payload,
    );
  }

  deleteAnnouncement(id: number | string): Observable<{ detail: string }> {
    return this.http.delete<{ detail: string }>(`${this.endpoints.announcements}${id}/`);
  }

  bulkImportAnnouncements(file: File): Observable<{
    detail: string;
    created_count: number;
    skipped_count: number;
    errors: string[];
  }> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<{
      detail: string;
      created_count: number;
      skipped_count: number;
      errors: string[];
    }>(this.endpoints.announcementsBulkImport, fd);
  }

  downloadBulkTemplate(fileFormat: 'xlsx' | 'csv' = 'xlsx'): Observable<Blob> {
    const params = new HttpParams().set('file_format', fileFormat);
    return this.http.get(this.endpoints.announcementsBulkTemplate, {
      params,
      responseType: 'blob',
    });
  }

  getOfficeLocations(): Observable<any[]> {
    return this.http
      .get<any>(this.endpoints.officeLocations)
      .pipe(map((res) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [])));
  }
}
