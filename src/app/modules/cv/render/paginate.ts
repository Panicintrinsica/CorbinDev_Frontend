import type { CvColumn } from '../../../models/cv.model';

export interface PackedColumn {
  /** Block keys, per page. */
  pages: string[][];
}

export interface Pagination {
  main: PackedColumn;
  side: PackedColumn;
  /** Sheets needed: the longer of the two columns, and never fewer than one. */
  pageCount: number;
  /** More sheets are needed than the version allows. */
  overflow: boolean;
}

/**
 * Greedy packing: blocks go onto the current page in order until the next one would
 * not fit, then onto a fresh page. A block taller than a whole page still gets a page
 * to itself (and spills over it), rather than looping or vanishing.
 */
export function packColumn(keys: string[], heights: ReadonlyMap<string, number>, capacity: number): PackedColumn {
  const pages: string[][] = [[]];
  let used = 0;

  for (const key of keys) {
    const height = heights.get(key) ?? 0;
    const page = pages[pages.length - 1];
    if (page.length > 0 && used + height > capacity) {
      pages.push([key]);
      used = height;
    } else {
      page.push(key);
      used += height;
    }
  }

  return { pages };
}

export function paginate(
  blocks: ReadonlyArray<{ key: string; column: CvColumn }>,
  heights: ReadonlyMap<string, number>,
  capacity: number,
  maxPages: number,
): Pagination {
  const keysOf = (column: CvColumn) => blocks.filter((b) => b.column === column).map((b) => b.key);
  const main = packColumn(keysOf('main'), heights, capacity);
  const side = packColumn(keysOf('side'), heights, capacity);
  const pageCount = Math.max(main.pages.length, side.pages.length);
  return { main, side, pageCount, overflow: pageCount > maxPages };
}
