import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import type { CvPublic } from '../../models/cv.model';

@Injectable({ providedIn: 'root' })
export class CvService {
  private http = inject(HttpClient);
  private API = environment.API;

  /** The version marked as the website's CV, with the data it shows. 404 when none is. */
  publicCv() {
    return this.http.get<CvPublic>(`${this.API}/cv/public`);
  }
}
