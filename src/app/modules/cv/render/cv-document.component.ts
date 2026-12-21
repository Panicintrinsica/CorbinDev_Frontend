import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { MarkdownComponent } from 'ngx-markdown';
import { PAPERS, PX_PER_MM, type CvData, type CvDocument } from '../../../models/cv.model';
import { CvPrintService } from './cv-print.service';
import { paginate } from './paginate';
import { resolveDocument, type Block } from './resolve';
import { themeVars } from './themes';

/** Top and bottom padding of every column, in mm. Mirrored by `--cv-pad-y`. */
const PAD_Y_MM = 12;

export interface CvStatus {
  pages: number;
  overflow: boolean;
}

interface Sheet {
  main: Block[];
  side: Block[];
}

/**
 * Renders a resume or CV as paper-sized sheets.
 *
 * Content is laid out twice. An invisible copy with no fixed height is measured,
 * each block's height is fed to the paginator, and the real sheets are then filled
 * page by page. What is on screen is therefore what prints, and a version that needs
 * more pages than it allows is reported through `status` rather than silently cut.
 */
@Component({
  selector: 'cv-document',
  imports: [NgTemplateOutlet, MarkdownComponent],
  templateUrl: './cv-document.component.html',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cvd-host', style: 'display: block' },
})
export class CvDocumentComponent {
  readonly doc = input.required<CvDocument>();
  readonly data = input.required<CvData>();
  readonly photoUrl = input<string | null>(null);
  /** Preview scale only; printing always uses 1. */
  readonly zoom = input(1);
  readonly status = output<CvStatus>();

  private platformId = inject(PLATFORM_ID);
  private printer = inject(CvPrintService);
  private destroyRef = inject(DestroyRef);
  private measureEl = viewChild<ElementRef<HTMLElement>>('measure');

  protected readonly paper = computed(() => PAPERS[this.doc().paper]);
  protected readonly isCv = computed(() => this.doc().layout === 'cv');
  protected readonly headerStyle = computed(() => this.doc().headerStyle ?? 'banner');
  protected readonly headerPrefix = computed(() => this.doc().headerPrefix ?? '//');
  protected readonly showProfileBlock = computed(() => this.doc().showProfileBlock ?? this.isCv());
  protected readonly blocks = computed(() =>
    resolveDocument(this.doc(), this.data(), { photoUrl: this.photoUrl() }),
  );

  protected readonly vars = computed(() => {
    const doc = this.doc();
    const paper = this.paper();
    return {
      ...themeVars(doc.theme, doc.accent, doc.scale, doc.profileBg ?? '', !!doc.darkMode),
      '--cv-paper-w': `${paper.width}mm`,
      '--cv-paper-h': `${paper.height}mm`,
      '--cv-pad-y': `${PAD_Y_MM}mm`,
    };
  });

  private readonly heights = signal<ReadonlyMap<string, number>>(new Map());
  private readonly capacity = computed(() => Math.floor((this.paper().height - 2 * PAD_Y_MM) * PX_PER_MM) - 1);

  readonly pagination = computed(() =>
    paginate(this.blocks(), this.heights(), this.capacity(), this.doc().maxPages),
  );

  protected readonly sheets = computed<Sheet[]>(() => {
    const pagination = this.pagination();
    const byKey = new Map(this.blocks().map((block) => [block.key, block]));
    const pick = (keys: string[] | undefined) => (keys ?? []).map((key) => byKey.get(key)!).filter(Boolean);

    return Array.from({ length: pagination.pageCount }, (_, index) => ({
      main: pick(pagination.main.pages[index]),
      side: pick(pagination.side.pages[index]),
    }));
  });

  /** Everything, in one sheet of natural height: what gets measured. */
  protected readonly measured = computed<Sheet>(() => ({
    main: this.blocks().filter((b) => b.column === 'main'),
    side: this.blocks().filter((b) => b.column === 'side'),
  }));

  private frame = 0;

  constructor() {
    effect(() => this.printer.setPaper(this.doc().paper));
    this.destroyRef.onDestroy(() => this.printer.setPaper(null));

    effect(() => {
      const { pageCount, overflow } = this.pagination();
      this.status.emit({ pages: pageCount, overflow });
    });

    if (!isPlatformBrowser(this.platformId)) return;

    // Re-measure whenever what is measured could have changed: the blocks, the
    // theme and scale (fonts and sizes), and the paper (column widths).
    afterRenderEffect(() => {
      this.blocks();
      this.vars();
      untracked(() => this.scheduleMeasure());
    });

    // Markdown renders a moment after its block appears, and web fonts arrive later
    // still; both change heights without any signal changing, so watch the size.
    const observer = new ResizeObserver(() => this.scheduleMeasure());
    effect(() => {
      const el = this.measureEl()?.nativeElement;
      observer.disconnect();
      if (el) observer.observe(el);
    });
    this.destroyRef.onDestroy(() => {
      observer.disconnect();
      cancelAnimationFrame(this.frame);
    });
    document.fonts?.ready.then(() => this.scheduleMeasure());
  }

  private scheduleMeasure(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.measure());
  }

  private measure(): void {
    const root = this.measureEl()?.nativeElement;
    if (!root) return;

    const next = new Map<string, number>();
    root.querySelectorAll<HTMLElement>('[data-key]').forEach((el) => {
      next.set(el.dataset['key']!, Math.ceil(el.getBoundingClientRect().height));
    });

    const prev = this.heights();
    let same = prev.size === next.size;
    if (same) for (const [key, height] of next) if (prev.get(key) !== height) same = false;
    if (!same) this.heights.set(next);
  }

  protected dots(level: number): boolean[] {
    const on = Math.round(Math.max(0, Math.min(100, level)) / 20);
    return Array.from({ length: 5 }, (_, i) => i < on);
  }
}
