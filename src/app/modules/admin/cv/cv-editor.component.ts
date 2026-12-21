import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { forkJoin } from 'rxjs';
import {
  emptyCover,
  emptyTarget,
  newSection,
  PAPERS,
  SECTION_LABELS,
  type CvColumn,
  type CvData,
  type CvDocument,
  type CvItemRef,
  type CvLayout,
  type CvSection,
  type CvContactDisplay,
  type CvSectionKind,
} from '../../../models/cv.model';
import { fullSizeOf } from '../../../models/gallery.model';
import { ProfileService } from '../../../services/profile.service';
import { resolveMediaUrl } from '../../../services/media.service';
import { CvCoverLetterComponent } from '../../cv/render/cv-cover-letter.component';
import { CvDocumentComponent, type CvStatus } from '../../cv/render/cv-document.component';
import { CvPrintService } from '../../cv/render/cv-print.service';
import { fitZoom } from '../../cv/render/fit';
import { pickerRows, type PickerRow } from '../../cv/render/resolve';
import { THEMES } from '../../cv/render/themes';
import { AdminCvService } from '../admin-cv.service';

type Tab = 'document' | 'sections' | 'cover';

/** The fields a save sends; the server owns everything else (ids, timestamps, the public flag). */
const SAVED_FIELDS = [
  'name',
  'layout',
  'theme',
  'darkMode',
  'paper',
  'maxPages',
  'accent',
  'profileBg',
  'showProfileBlock',
  'headerStyle',
  'headerPrefix',
  'scale',
  'target',
  'sections',
  'cover',
] as const;

/** Section kinds whose content comes from linked data and can be hand-picked. */
const LINKED: CvSectionKind[] = ['header', 'experience', 'projects', 'skills', 'education', 'certifications', 'languages'];
const SIDEBAR_KINDS: CvSectionKind[] = ['skills', 'languages', 'certifications'];

@Component({
  selector: 'app-admin-cv-editor',
  imports: [
    FormsModule,
    RouterLink,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    MatButton,
    MatIconButton,
    MatIcon,
    CvDocumentComponent,
    CvCoverLetterComponent,
  ],
  templateUrl: './cv-editor.component.html',
  styleUrl: './cv-editor.component.scss',
})
export class AdminCvEditorComponent {
  private cvs = inject(AdminCvService);
  private route = inject(ActivatedRoute);
  private profile = inject(ProfileService);
  private printer = inject(CvPrintService);
  private platformId = inject(PLATFORM_ID);
  private destroyRef = inject(DestroyRef);
  private pane = viewChild<ElementRef<HTMLElement>>('pane');

  readonly themes = THEMES;
  readonly papers = Object.values(PAPERS);
  readonly kinds = Object.entries(SECTION_LABELS) as Array<[CvSectionKind, string]>;

  readonly id = signal<string>('');
  readonly doc = signal<CvDocument | null>(null);
  readonly data = signal<CvData | null>(null);
  readonly photo = signal<string | null>(null);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly savedAt = signal<Date | null>(null);
  private readonly snapshot = signal('');

  readonly tab = signal<Tab>('sections');
  readonly view = signal<'document' | 'cover'>('document');
  readonly expanded = signal<string | null>(null);
  readonly addKind = signal<CvSectionKind>('custom');

  readonly status = signal<CvStatus>({ pages: 1, overflow: false });
  readonly coverOverflow = signal(false);

  readonly zoomSetting = signal<'fit' | number>('fit');
  private readonly paneWidth = signal(900);
  readonly zoom = computed(() => {
    const setting = this.zoomSetting();
    const paper = this.doc()?.paper ?? 'letter';
    return setting === 'fit' ? fitZoom(this.paneWidth() - 48, paper) : setting;
  });

  readonly dirty = computed(() => {
    const doc = this.doc();
    return !!doc && this.pick(doc) !== this.snapshot();
  });

  constructor() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.id.set(id);

    forkJoin({ doc: this.cvs.get(id), data: this.cvs.data() }).subscribe({
      next: ({ doc, data }) => {
        const loaded = this.withDefaults(doc);
        this.doc.set(loaded);
        this.data.set(data);
        this.snapshot.set(this.pick(loaded));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load that version.');
        this.loading.set(false);
      },
    });

    this.profile.page().subscribe({
      next: (p) => this.photo.set(p?.avatar ? resolveMediaUrl(fullSizeOf(p.avatar)) : null),
      error: () => {},
    });

    if (isPlatformBrowser(this.platformId)) {
      // The preview is as wide as its pane; keep "fit" honest as the window changes.
      const observer = new ResizeObserver((entries) => this.paneWidth.set(entries[0].contentRect.width));
      effect(() => {
        observer.disconnect();
        const el = this.pane()?.nativeElement;
        if (el) observer.observe(el);
      });
      this.destroyRef.onDestroy(() => observer.disconnect());

      const warn = (event: BeforeUnloadEvent) => {
        if (this.dirty()) event.preventDefault();
      };
      window.addEventListener('beforeunload', warn);
      this.destroyRef.onDestroy(() => window.removeEventListener('beforeunload', warn));
    }
  }

  // --- Loading & saving ---------------------------------------------------------------

  private withDefaults(doc: CvDocument): CvDocument {
    return {
      ...doc,
      darkMode: doc.darkMode ?? false,
      profileBg: doc.profileBg ?? '',
      showProfileBlock: doc.showProfileBlock ?? doc.layout === 'cv',
      headerStyle: doc.headerStyle ?? 'banner',
      headerPrefix: doc.headerPrefix ?? '//',
      target: { ...emptyTarget(), ...doc.target },
      cover: { ...emptyCover(), ...doc.cover },
    };
  }

  private pick(doc: CvDocument): string {
    return JSON.stringify(SAVED_FIELDS.map((field) => doc[field]));
  }

  save(): void {
    const doc = this.doc();
    if (!doc || this.saving()) return;

    this.saving.set(true);
    this.error.set(null);
    const body = Object.fromEntries(SAVED_FIELDS.map((field) => [field, doc[field]]));

    this.cvs.update(this.id(), body).subscribe({
      next: (saved) => {
        const next = this.withDefaults(saved);
        this.doc.set(next);
        this.snapshot.set(this.pick(next));
        this.savedAt.set(new Date());
        this.saving.set(false);
      },
      error: (e) => {
        this.error.set(e?.error?.error ?? 'Could not save.');
        this.saving.set(false);
      },
    });
  }

  togglePublic(): void {
    const doc = this.doc();
    if (!doc) return;
    this.cvs.setPublic(this.id(), !doc.isPublicCv).subscribe({
      next: (saved) => this.doc.update((d) => (d ? { ...d, isPublicCv: saved.isPublicCv } : d)),
      error: () => this.error.set('Could not change which version is public.'),
    });
  }

  print(): void {
    this.printer.print();
  }

  // --- Editing the document ----------------------------------------------------------------

  patch(changes: Partial<CvDocument>): void {
    this.doc.update((d) => (d ? { ...d, ...changes } : d));
  }

  patchTarget(changes: Partial<NonNullable<CvDocument['target']>>): void {
    this.doc.update((d) => (d ? { ...d, target: { ...emptyTarget(), ...d.target, ...changes } } : d));
  }

  patchCover(changes: Partial<NonNullable<CvDocument['cover']>>): void {
    this.doc.update((d) => (d ? { ...d, cover: { ...emptyCover(), ...d.cover, ...changes } } : d));
  }

  /** Turning the letter on shows it; turning it off returns to the resume. */
  setCoverEnabled(enabled: boolean): void {
    this.patchCover({ enabled });
    this.view.set(enabled ? 'cover' : 'document');
  }

  setLayout(layout: CvLayout): void {
    const doc = this.doc();
    if (!doc || doc.layout === layout) return;
    // Entering the two column layout: put the short, list-like sections in the sidebar
    // the first time, rather than leaving a sidebar with nothing in it.
    const untouched = doc.sections.every((s) => s.column === 'main');
    this.patch({
      layout,
      sections:
        layout === 'cv' && untouched
          ? doc.sections.map((s) => (SIDEBAR_KINDS.includes(s.kind) ? { ...s, column: 'side' as CvColumn } : s))
          : doc.sections,
    });
  }

  // --- Sections ------------------------------------------------------------------------------

  private mapSections(fn: (sections: CvSection[]) => CvSection[]): void {
    this.doc.update((d) => (d ? { ...d, sections: fn(d.sections) } : d));
  }

  patchSection(id: string, changes: Partial<CvSection>): void {
    this.mapSections((all) => all.map((s) => (s.id === id ? { ...s, ...changes } : s)));
  }

  /** The contact display for a section, mapping versions saved with the old checkboxes. */
  contactMode(s: CvSection): CvContactDisplay {
    const o = s.options;
    if (o.contactDisplay) return o.contactDisplay;
    if (o.iconOnly === true) return 'digital';
    if (o.showIcons === true) return this.doc()?.layout === 'cv' ? 'full' : 'modern';
    return 'simple';
  }

  patchOptions(id: string, changes: Partial<CvSection['options']>): void {
    this.mapSections((all) => all.map((s) => (s.id === id ? { ...s, options: { ...s.options, ...changes } } : s)));
  }

  dropSection(event: CdkDragDrop<CvSection[]>): void {
    this.mapSections((all) => {
      const next = [...all];
      moveItemInArray(next, event.previousIndex, event.currentIndex);
      return next;
    });
  }

  moveSection(index: number, by: -1 | 1): void {
    this.mapSections((all) => {
      const target = index + by;
      if (target < 0 || target >= all.length) return all;
      const next = [...all];
      moveItemInArray(next, index, target);
      return next;
    });
  }

  addSection(): void {
    const kind = this.addKind();
    const column: CvColumn = this.doc()?.layout === 'cv' && SIDEBAR_KINDS.includes(kind) ? 'side' : 'main';
    const fresh = newSection(kind, column);
    // A new skills section starts with every skill listed and unticked, so none show until chosen.
    const section: CvSection = kind === 'skills' ? { ...fresh, items: this.pickedItems(fresh) } : fresh;
    this.mapSections((all) => [...all, section]);
    this.expanded.set(section.id);
  }

  removeSection(id: string): void {
    this.mapSections((all) => all.filter((s) => s.id !== id));
    this.expanded.set(null);
  }

  toggleExpanded(id: string): void {
    this.expanded.update((current) => (current === id ? null : id));
  }

  // --- Picking items for a linked section --------------------------------------------------------

  isLinked(section: CvSection): boolean {
    return LINKED.includes(section.kind);
  }

  usesBody(section: CvSection): boolean {
    return section.kind === 'summary' || section.kind === 'custom';
  }

  private rowsOf(section: CvSection): PickerRow[] {
    const data = this.data();
    return data ? pickerRows(section.kind, data) : [];
  }

  /**
   * The starting picks when a linked section chooses its items. Skills start unticked: every
   * skill is listed, but none shows until it is ticked.
   */
  private pickedItems(section: CvSection): CvItemRef[] {
    const visible = section.kind !== 'skills';
    return this.rowsOf(section)
      .filter((row) => !row.draft)
      .map((row) => ({ refId: row.id, visible }));
  }

  /** Choosing items starts from the picks above; "all" clears them. */
  setItemMode(section: CvSection, mode: 'all' | 'choose'): void {
    this.patchSection(section.id, { items: mode === 'all' ? [] : this.pickedItems(section) });
  }

  /** The selection in its order, then anything not yet in it (unticked), so new data can be added. */
  itemRows(section: CvSection): Array<PickerRow & { visible: boolean; listed: boolean }> {
    const rows = new Map(this.rowsOf(section).map((row) => [row.id, row]));
    const listed = section.items
      .filter((ref) => rows.has(ref.refId))
      .map((ref) => ({ ...rows.get(ref.refId)!, visible: ref.visible, listed: true }));
    const taken = new Set(section.items.map((ref) => ref.refId));
    const rest = [...rows.values()]
      .filter((row) => !taken.has(row.id))
      .map((row) => ({ ...row, visible: false, listed: false }));
    return [...listed, ...rest];
  }

  private mapItems(section: CvSection, fn: (items: CvItemRef[]) => CvItemRef[]): void {
    this.patchSection(section.id, { items: fn(section.items) });
  }

  toggleItem(section: CvSection, id: string, visible: boolean): void {
    this.mapItems(section, (items) =>
      items.some((ref) => ref.refId === id)
        ? items.map((ref) => (ref.refId === id ? { ...ref, visible } : ref))
        : [...items, { refId: id, visible }],
    );
  }

  moveItem(section: CvSection, id: string, by: -1 | 1): void {
    this.mapItems(section, (items) => {
      const index = items.findIndex((ref) => ref.refId === id);
      const target = index + by;
      if (index < 0 || target < 0 || target >= items.length) return items;
      const next = [...items];
      moveItemInArray(next, index, target);
      return next;
    });
  }

  setHighlights(section: CvSection, id: string, text: string): void {
    // Kept as typed (blank lines included) so a newline can be entered; the resolver and
    // the server both drop blank bullets.
    const lines = text.trim() ? text.split('\n') : [];
    this.mapItems(section, (items) =>
      items.map((ref) => {
        if (ref.refId !== id) return ref;
        const { highlights: _dropped, ...rest } = ref;
        return lines.length ? { ...rest, highlights: lines } : rest;
      }),
    );
  }

  customText(section: CvSection, id: string): string {
    return (section.items.find((ref) => ref.refId === id)?.highlights ?? []).join('\n');
  }
}
