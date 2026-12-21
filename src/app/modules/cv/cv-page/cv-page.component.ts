import { isPlatformBrowser } from '@angular/common';
import { Component, computed, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Meta, Title } from '@angular/platform-browser';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { PAPERS, type CvPaper, type CvPublic } from '../../../models/cv.model';
import { fullSizeOf } from '../../../models/gallery.model';
import { ProfileService } from '../../../services/profile.service';
import { resolveMediaUrl } from '../../../services/media.service';
import { CvService } from '../cv.service';
import { CvDocumentComponent, type CvStatus } from '../render/cv-document.component';
import { CvPrintService } from '../render/cv-print.service';
import { fitZoom } from '../render/fit';

/**
 * The public CV: whichever version is marked as the website's. Anyone can print it
 * or save it as a PDF, on US Letter or A4.
 */
@Component({
  selector: 'app-cv-page',
  imports: [CvDocumentComponent, MatButton, MatIcon],
  templateUrl: './cv-page.component.html',
  styleUrl: './cv-page.component.scss',
})
export class CvPageComponent {
  private cvService = inject(CvService);
  private profileService = inject(ProfileService);
  private printer = inject(CvPrintService);
  private title = inject(Title);
  private meta = inject(Meta);
  private platformId = inject(PLATFORM_ID);

  readonly papers = Object.values(PAPERS);

  readonly cv = signal<CvPublic | null>(null);
  readonly state = signal<'loading' | 'ready' | 'missing' | 'error'>('loading');
  readonly photo = signal<string | null>(null);
  readonly status = signal<CvStatus>({ pages: 1, overflow: false });

  /** The reader's choice of paper; until they choose, the author's. */
  readonly chosenPaper = signal<CvPaper | null>(null);
  readonly paper = computed(() => this.chosenPaper() ?? this.cv()?.document.paper ?? 'letter');

  /** The reader's choice of digital (dark) vs printable (light); until they choose, the author's. */
  readonly chosenDarkMode = signal<boolean | null>(null);
  readonly darkMode = computed(() => this.chosenDarkMode() ?? !!this.cv()?.document.darkMode);

  readonly document = computed(() => {
    const cv = this.cv();
    return cv ? { ...cv.document, paper: this.paper(), darkMode: this.darkMode() } : null;
  });

  private readonly viewport = signal(1200);
  readonly zoom = computed(() => fitZoom(this.viewport() - 32, this.paper()));

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const update = () => this.viewport.set(window.innerWidth);
      update();
      window.addEventListener('resize', update);
    }

    this.cvService.publicCv().subscribe({
      next: (cv) => {
        this.cv.set(cv);
        this.state.set('ready');
        const name = cv.data.basics.fullName;
        this.title.setTitle(name ? `${name} — CV` : 'CV');
        this.meta.updateTag({
          name: 'description',
          content: cv.data.basics.headline || 'Curriculum vitae',
        });
      },
      error: (error: HttpErrorResponse) => this.state.set(error.status === 404 ? 'missing' : 'error'),
    });

    // The picture is optional; a header only shows it if the version asks for one.
    this.profileService.page().subscribe({
      next: (profile) => this.photo.set(profile?.avatar ? resolveMediaUrl(fullSizeOf(profile.avatar)) : null),
      error: () => {},
    });

    effect(() => {
      const paper = this.paper();
      if (this.state() === 'ready') this.printer.setPaper(paper);
    });
  }

  print(): void {
    this.printer.print();
  }
}
