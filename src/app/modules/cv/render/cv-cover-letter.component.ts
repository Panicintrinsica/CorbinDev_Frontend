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
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { MarkdownComponent } from 'ngx-markdown';
import { PAPERS, type CvData, type CvDocument } from '../../../models/cv.model';
import { CvPrintService } from './cv-print.service';
import { themeVars } from './themes';
import { resolveDocument, type ContactView } from './resolve';

/**
 * The cover letter for a version: one sheet in the same theme as its resume.
 *
 * `{company}`, `{position}` and `{name}` in the letter are replaced from the version's
 * target, so one letter can be reused across versions and still be addressed correctly.
 */
@Component({
  selector: 'cv-cover-letter',
  imports: [MarkdownComponent],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cvd-host', style: 'display: block' },
  template: `
    <div class="cvd-stage" [style]="vars()" [style.zoom]="zoom()">
      <section #sheet class="cvd-sheet cvd-letter is-resume">
        <div class="cvd-col cvd-main">
          <div class="cvd-block cvd-header is-centered">
            <h1 class="cvd-name">{{ basics().fullName }}</h1>
            @if (basics().headline) {
              <div class="cvd-headline">{{ basics().headline }}</div>
            }
            @if (contacts().length) {
              <div class="cvd-contact-line" [class.is-icons]="contacts()[0]?.iconOnly" [style.--cv-icon-scale]="contacts()[0]?.iconScale">
                @for (c of contacts(); track $index) {
                  @if (c.url) {
                    <a [href]="c.url" [attr.aria-label]="c.iconOnly ? c.label + ': ' + c.text : null" [attr.title]="c.iconOnly ? c.text : null">
                      @if (c.icon) {
                        <img class="cvd-contact-icon" [src]="'assets/contacts/' + c.icon + '.svg'" alt="" />
                      }
                      @if (c.showLabel) {
                        <span class="cvd-contact-label-inline">{{ c.label }}:</span>
                      }
                      @if (c.showValue) {
                        {{ c.text }}
                      }
                    </a>
                  } @else {
                    <span [attr.title]="c.iconOnly ? c.text : null">
                      @if (c.icon) {
                        <img class="cvd-contact-icon" [src]="'assets/contacts/' + c.icon + '.svg'" alt="" />
                      }
                      @if (c.showLabel) {
                        <span class="cvd-contact-label-inline">{{ c.label }}:</span>
                      }
                      @if (c.showValue) {
                        {{ c.text }}
                      }
                    </span>
                  }
                }
              </div>
            }
          </div>

          <div class="cvd-letter-body">
            @if (date()) {
              <div>{{ date() }}</div>
            }
            @if (recipient()) {
              <div class="cvd-letter-meta">{{ recipient() }}</div>
            }
            <div>{{ fill(cover().salutation) }}</div>
            <markdown class="cvd-md" [data]="body()" />
            <div>{{ cover().valediction }}</div>
            <div class="cvd-signature">{{ cover().signature || basics().fullName }}</div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class CvCoverLetterComponent {
  readonly doc = input.required<CvDocument>();
  readonly data = input.required<CvData>();
  readonly zoom = input(1);
  /** True when the letter is longer than its one page. */
  readonly overflow = output<boolean>();

  private platformId = inject(PLATFORM_ID);
  private printer = inject(CvPrintService);
  private destroyRef = inject(DestroyRef);
  private sheet = viewChild<ElementRef<HTMLElement>>('sheet');

  protected readonly basics = computed(() => this.data().basics);
  protected readonly cover = computed(() => this.doc().cover!);
  protected readonly contacts = computed<ContactView[]>(() => {
    const header = resolveDocument(
      { ...this.doc(), layout: 'resume', sections: [{ ...(this.doc().sections.find((x) => x.kind === 'header') ?? headerSection()), visible: true }] },
      this.data(),
    )[0];
    return header?.kind === 'header' ? header.contacts : [];
  });

  protected readonly vars = computed(() => {
    const doc = this.doc();
    const paper = PAPERS[doc.paper];
    return {
      ...themeVars(doc.theme, doc.accent, doc.scale, doc.profileBg ?? '', !!doc.darkMode),
      '--cv-paper-w': `${paper.width}mm`,
      '--cv-paper-h': `${paper.height}mm`,
      '--cv-pad-y': '14mm',
    };
  });

  protected readonly date = computed(
    () =>
      this.cover().date ||
      new Date().toLocaleDateString(this.doc().paper === 'a4' ? 'en-GB' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
  );

  protected readonly recipient = computed(() => {
    const c = this.cover();
    return [c.recipientName, c.recipientTitle, c.company, c.address].filter(Boolean).join('\n');
  });

  protected readonly body = computed(() => this.fill(this.cover().body));

  protected fill(value: string): string {
    const target = this.doc().target;
    const company = this.cover().company || target?.company || '';
    const position = target?.position || '';
    return value
      .replaceAll('{company}', company)
      .replaceAll('{position}', position)
      .replaceAll('{name}', this.basics().fullName);
  }

  constructor() {
    effect(() => this.printer.setPaper(this.doc().paper));
    this.destroyRef.onDestroy(() => this.printer.setPaper(null));

    if (!isPlatformBrowser(this.platformId)) return;

    const check = () => {
      const el = this.sheet()?.nativeElement.querySelector<HTMLElement>('.cvd-main');
      if (el) this.overflow.emit(el.scrollHeight > el.clientHeight + 1);
    };

    afterRenderEffect(() => {
      this.body();
      this.vars();
      untracked(() => requestAnimationFrame(check));
    });
    const observer = new ResizeObserver(() => requestAnimationFrame(check));
    effect(() => {
      observer.disconnect();
      const el = this.sheet()?.nativeElement.querySelector('.cvd-main');
      if (el) observer.observe(el);
    });
    this.destroyRef.onDestroy(() => observer.disconnect());
  }
}

function headerSection() {
  return {
    id: 'header',
    kind: 'header' as const,
    title: '',
    visible: true,
    column: 'main' as const,
    body: '',
    items: [],
    options: { skillStyle: 'tags' as const, groupSkills: false, maxItems: 0, showPhoto: false, showIcons: false, iconOnly: false },
  };
}
