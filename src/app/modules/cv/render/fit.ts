import { PAPERS, PX_PER_MM, type CvPaper } from '../../../models/cv.model';

/** The zoom at which a sheet exactly fits `availablePx`, never enlarging past life size. */
export function fitZoom(availablePx: number, paper: CvPaper, max = 1): number {
  const sheetPx = PAPERS[paper].width * PX_PER_MM;
  if (availablePx <= 0) return max;
  return Math.max(0.3, Math.min(max, availablePx / sheetPx));
}
