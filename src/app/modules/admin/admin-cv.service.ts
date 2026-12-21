import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import type {
  CvBasics,
  CvData,
  CvDocument,
  CvDocumentSummary,
  CvLayout,
  Employment,
  EmploymentDraft,
} from '../../models/cv.model';

/** Everything the CV builder reads and writes. All of it needs `cv:write`. */
@Injectable({ providedIn: 'root' })
export class AdminCvService {
  private http = inject(HttpClient);
  private API = environment.API;

  // --- Versions -------------------------------------------------------------------
  list() {
    return this.http.get<CvDocumentSummary[]>(`${this.API}/cv/admin`);
  }

  get(id: string) {
    return this.http.get<CvDocument>(`${this.API}/cv/admin/${id}`);
  }

  create(body: { name: string; layout: CvLayout } & Partial<CvDocument>) {
    return this.http.post<CvDocument>(`${this.API}/cv/admin`, body);
  }

  /** Starts a new version from an existing one. */
  copy(from: string, name?: string) {
    return this.http.post<CvDocument>(`${this.API}/cv/admin`, { from, ...(name ? { name } : {}) });
  }

  update(id: string, patch: Partial<CvDocument>) {
    return this.http.put<CvDocument>(`${this.API}/cv/admin/${id}`, patch);
  }

  setPublic(id: string, isPublicCv: boolean) {
    return this.http.put<CvDocument>(`${this.API}/cv/admin/${id}`, { isPublicCv });
  }

  delete(id: string) {
    return this.http.delete<{ deleted: string }>(`${this.API}/cv/admin/${id}`);
  }

  // --- What a version draws on ----------------------------------------------------------
  data() {
    return this.http.get<CvData>(`${this.API}/cv/admin/data`);
  }

  basics() {
    return this.http.get<CvBasics>(`${this.API}/cv/admin/basics`);
  }

  saveBasics(basics: Partial<CvBasics>) {
    return this.http.put<CvBasics>(`${this.API}/cv/admin/basics`, basics);
  }

  // --- Employment ----------------------------------------------------------------------------
  employment() {
    return this.http.get<Employment[]>(`${this.API}/employment/admin`);
  }

  job(id: string) {
    return this.http.get<Employment>(`${this.API}/employment/admin/${id}`);
  }

  createJob(draft: EmploymentDraft) {
    return this.http.post<Employment>(`${this.API}/employment/admin`, draft);
  }

  updateJob(id: string, draft: Partial<EmploymentDraft>) {
    return this.http.put<Employment>(`${this.API}/employment/admin/${id}`, draft);
  }

  deleteJob(id: string) {
    return this.http.delete<{ deleted: string }>(`${this.API}/employment/admin/${id}`);
  }
}
