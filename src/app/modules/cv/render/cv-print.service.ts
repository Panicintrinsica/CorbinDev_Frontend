import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { PAPERS, type CvPaper } from '../../../models/cv.model';

/**
 * Printing is the browser's own: sheets are laid out at paper size with CSS, and
 * "Save as PDF" in the print dialog turns them into a vector PDF with selectable text
 * and working links. The only thing CSS can't do from a stylesheet is choose the
 * paper, so the `@page` rule is written here to match the version being shown.
 */
@Injectable({ providedIn: 'root' })
export class CvPrintService {
  private document = inject(DOCUMENT);
  private static readonly STYLE_ID = 'cv-page-style';

  /** Sets the paper for the next print; `null` removes the rule so other pages print normally. */
  setPaper(paper: CvPaper | null): void {
    const existing = this.document.getElementById(CvPrintService.STYLE_ID);
    if (!paper) {
      existing?.remove();
      return;
    }

    const style = existing ?? this.document.createElement('style');
    style.id = CvPrintService.STYLE_ID;
    // Zero margin: each sheet already is a full page, with its own padding.
    style.textContent = `@page { size: ${PAPERS[paper].css}; margin: 0; }`;
    if (!existing) this.document.head.appendChild(style);
  }

  print(): void {
    this.document.defaultView?.print();
  }
}
