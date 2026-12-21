import type {
  CvBasics,
  CvColumn,
  CvContact,
  CvContactDisplay,
  CvData,
  CvDocument,
  CvSection,
  CvSectionKind,
  CvSkillStyle,
} from '../../../models/cv.model';
import { bulletMarkdown, formatDate, formatRange } from './format';

export interface ContactView {
  /** The contact's type, which names its icon (`assets/contacts/<type>.svg`); empty when icons are off. */
  icon: string;
  /** Show the icon alone; `label` and `text` then only name it. */
  iconOnly: boolean;
  /** Show the label ("Email") ahead of the value. */
  showLabel: boolean;
  /** Show the value ("me@example.com"). False only in icon-only mode. */
  showValue: boolean;
  /** Icon size multiplier, applied in icon-only mode. */
  iconScale: number;
  label: string;
  text: string;
  url: string;
}

export interface SkillView {
  name: string;
  /** 0–100. */
  level: number;
}

interface BlockBase {
  /** Stable across edits that don't touch the block, so the paginator can match heights to it. */
  key: string;
  column: CvColumn;
  /** The section heading; carried by a section's first block only, so a heading can never be stranded. */
  heading: string | null;
}

export type Block = BlockBase &
  (
    | {
        kind: 'header';
        name: string;
        headline: string;
        pronouns: string;
        location: string;
        /** Single column layout: contacts sit in the header. */
        contacts: ContactView[];
        photo: string | null;
      }
    | { kind: 'contacts'; contacts: ContactView[]; photo: string | null; iconOnly: boolean }
    | { kind: 'text'; markdown: string }
    | {
        kind: 'job';
        title: string;
        org: string;
        place: string;
        dates: string;
        link: string;
        summary: string;
        bullets: string;
        skills: string[];
      }
    | {
        kind: 'project';
        title: string;
        sub: string;
        dates: string;
        link: string;
        summary: string;
        skills: string[];
      }
    | {
        kind: 'education';
        title: string;
        school: string;
        place: string;
        dates: string;
        gpa: string;
        notes: string;
      }
    | { kind: 'cert'; title: string; issuer: string; date: string; link: string }
    | { kind: 'languages'; rows: Array<{ name: string; level: string }> }
    | { kind: 'skills'; group: string | null; skills: SkillView[]; style: CvSkillStyle }
  );

export interface ResolveOptions {
  /** URL of the picture a header may show. */
  photoUrl?: string | null;
}

/** One selectable thing a section can include, as the editor's picker lists it. */
export interface PickerRow {
  id: string;
  label: string;
  sub: string;
  /** Employment only: the bullet points the entry has of its own. */
  highlights?: string[];
  /** Hidden from "include all" because it is a draft. */
  draft?: boolean;
}

/** What a section of this kind can pick from, in the order "include all" would show it. */
export function pickerRows(kind: CvSectionKind, data: CvData): PickerRow[] {
  switch (kind) {
    case 'experience':
      return data.employment.map((job) => ({
        id: job._id!,
        label: `${job.position} · ${job.company}`,
        sub: formatRange(job.startDate, job.endDate, job.isCurrent),
        highlights: job.highlights,
      }));
    case 'projects':
      return data.projects.map((p) => ({
        id: p._id,
        label: p.name,
        sub: [p.role, p.category].filter(Boolean).join(' · '),
        draft: p.isPublished === false,
      }));
    case 'skills':
      return data.skills.map((s) => ({
        id: s._id,
        label: s.name,
        sub: s.group ?? '',
        draft: s.isPublished === false,
      }));
    case 'header':
      return data.basics.contacts.map((c) => ({ id: c.id, label: contactLabel(c), sub: c.value }));
    case 'education':
      return data.basics.education.map((e) => ({
        id: e.id,
        label: [e.degree, e.field].filter(Boolean).join(', ') || e.school,
        sub: e.school,
      }));
    case 'certifications':
      return data.basics.certifications.map((c) => ({ id: c.id, label: c.name, sub: c.issuer }));
    case 'languages':
      return data.basics.languages.map((l) => ({ id: l.id, label: l.name, sub: l.level }));
    default:
      return [];
  }
}

/**
 * The rows a section shows: its explicit selection in its order, or everything
 * available when it has none. Drafts are left out of "everything" but can be chosen by hand.
 */
function select<T>(
  section: CvSection,
  rows: T[],
  idOf: (row: T) => string,
  isDraft: (row: T) => boolean = () => false,
): Array<{ row: T; highlights?: string[] }> {
  let picked: Array<{ row: T; highlights?: string[] }>;

  if (section.items.length === 0) {
    picked = rows.filter((row) => !isDraft(row)).map((row) => ({ row }));
  } else {
    const byId = new Map(rows.map((row) => [idOf(row), row]));
    picked = section.items
      .filter((ref) => ref.visible && byId.has(ref.refId))
      .map((ref) => ({ row: byId.get(ref.refId)!, highlights: ref.highlights }));
  }

  return section.options.maxItems > 0 ? picked.slice(0, section.options.maxItems) : picked;
}

function contactLabel(c: CvContact): string {
  return c.label || c.type.charAt(0).toUpperCase() + c.type.slice(1);
}

/**
 * full = icon + label + value, simple = label + value, modern = icon + value,
 * digital = icon only. Versions saved before `contactDisplay` existed map from the
 * old flags, keeping their look: the sidebar always showed labels, the header never did.
 */
function contactDisplay(section: CvSection, sidebar: boolean): CvContactDisplay {
  const chosen = section.options.contactDisplay;
  if (chosen) return chosen;
  if (section.options.iconOnly === true) return 'digital';
  if (section.options.showIcons === true) return sidebar ? 'full' : 'modern';
  return 'simple';
}

function contactViews(section: CvSection, basics: CvBasics, sidebar: boolean): ContactView[] {
  const mode = contactDisplay(section, sidebar);
  const icons = mode !== 'simple';
  const scale = Number(section.options.iconScale);
  return select(section, basics.contacts, (c) => c.id).map(({ row: c }) => ({
    icon: icons ? c.type : '',
    iconOnly: mode === 'digital',
    showLabel: mode === 'full' || mode === 'simple',
    showValue: mode !== 'digital',
    iconScale: Number.isFinite(scale) && scale > 0 ? Math.min(3, Math.max(0.5, scale)) : 1,
    label: contactLabel(c),
    text: c.value,
    url: c.url || (c.type === 'email' ? `mailto:${c.value}` : c.type === 'phone' ? `tel:${c.value.replace(/[^\d+]/g, '')}` : ''),
  }));
}

/**
 * Turns a version and the data it draws on into the flat, ordered list of blocks
 * both layouts render. A block is the smallest thing the paginator may move to the
 * next page, so one job or one project is never split.
 */
export function resolveDocument(doc: CvDocument, data: CvData, options: ResolveOptions = {}): Block[] {
  const blocks: Block[] = [];
  const single = doc.layout === 'resume';
  const columnOf = (section: CvSection): CvColumn => (single ? 'main' : section.column);
  const photo = options.photoUrl ?? null;

  for (const section of doc.sections) {
    if (!section.visible) continue;

    const column = columnOf(section);
    // The summary is the opening block, so it never takes a heading of its own.
    const showHeading = section.kind !== 'summary' && section.options.showHeading !== false;
    const title = showHeading ? section.title.trim() : '';
    // Only a section's first block carries its heading.
    let first = true;
    const push = (block: Omit<Block, 'key' | 'column' | 'heading'> & Record<string, unknown>, id: string) => {
      blocks.push({
        ...(block as object),
        key: `${section.id}:${id}`,
        column,
        heading: first && title ? title : null,
      } as Block);
      first = false;
    };

    switch (section.kind) {
      case 'header': {
        const contacts = contactViews(section, data.basics, !single);
        const showPhoto = section.options.showPhoto ? photo : null;
        if (single) {
          blocks.push({
            kind: 'header',
            key: `${section.id}:header`,
            column: 'main',
            heading: null,
            name: data.basics.fullName,
            headline: data.basics.headline,
            pronouns: data.basics.pronouns,
            location: data.basics.location,
            contacts,
            photo: showPhoto,
          });
        } else {
          // Two-column CV layout: profile colorblock (photo, name, headline) sits at the
          // top of the sidebar, followed by the contacts section underneath it.
          blocks.push({
            kind: 'header',
            key: `${section.id}:header`,
            column: 'side',
            heading: null,
            name: data.basics.fullName,
            headline: data.basics.headline,
            pronouns: data.basics.pronouns,
            location: data.basics.location,
            contacts: [],
            photo: showPhoto,
          });
          if (contacts.length) {
            blocks.push({
              kind: 'contacts',
              key: `${section.id}:contacts`,
              column: 'side',
              heading: showHeading ? section.title.trim() || 'Contacts' : null,
              contacts,
              photo: null,
              iconOnly: contacts[0].iconOnly,
            });
          }
        }
        break;
      }

      case 'summary':
      case 'custom': {
        const markdown = section.body.trim() || (section.kind === 'summary' ? data.basics.summary.trim() : '');
        if (markdown) push({ kind: 'text', markdown }, 'text');
        break;
      }

      case 'experience':
        for (const { row: job, highlights } of select(section, data.employment, (j) => j._id!)) {
          push(
            {
              kind: 'job',
              title: job.position,
              org: job.company,
              place: job.location,
              dates: formatRange(job.startDate, job.endDate, job.isCurrent),
              link: job.url,
              summary: job.summary,
              bullets: bulletMarkdown(highlights ?? job.highlights),
              skills: job.skills.map((s) => s.name),
            },
            job._id!,
          );
        }
        break;

      case 'projects':
        for (const { row: p } of select(section, data.projects, (x) => x._id, (x) => x.isPublished === false)) {
          push(
            {
              kind: 'project',
              title: p.name,
              sub: [p.role, p.client].filter(Boolean).join(' · '),
              dates: formatRange(p.startDate, p.endDate, p.isCurrent),
              link: p.link ?? '',
              summary: p.blurb ?? '',
              skills: p.skills.map((s) => s.name),
            },
            p._id,
          );
        }
        break;

      case 'education':
        for (const { row: e } of select(section, data.basics.education, (x) => x.id)) {
          push(
            {
              kind: 'education',
              title: [e.degree, e.field].filter(Boolean).join(', ') || e.school,
              school: [e.degree || e.field ? e.school : '', e.location].filter(Boolean).join(' · '),
              place: '',
              dates: formatRange(e.startDate, e.endDate),
              gpa: e.gpa ? `GPA ${e.gpa}` : '',
              notes: e.notes,
            },
            e.id,
          );
        }
        break;

      case 'certifications':
        for (const { row: c } of select(section, data.basics.certifications, (x) => x.id)) {
          push({ kind: 'cert', title: c.name, issuer: c.issuer, date: formatDate(c.date), link: c.url }, c.id);
        }
        break;

      case 'languages': {
        const rows = select(section, data.basics.languages, (x) => x.id).map(({ row }) => ({
          name: row.name,
          level: row.level,
        }));
        if (rows.length) push({ kind: 'languages', rows }, 'languages');
        break;
      }

      case 'skills': {
        const skills = select(section, data.skills, (x) => x._id, (x) => x.isPublished === false).map(
          ({ row }) => row,
        );
        const style = section.options.skillStyle;
        if (!section.options.groupSkills) {
          if (skills.length) {
            push(
              { kind: 'skills', group: null, skills: skills.map((s) => ({ name: s.name, level: s.level ?? 0 })), style },
              'all',
            );
          }
          break;
        }
        const groups = new Map<string, SkillView[]>();
        for (const s of skills) {
          const name = s.group || 'General';
          groups.set(name, [...(groups.get(name) ?? []), { name: s.name, level: s.level ?? 0 }]);
        }
        for (const [group, list] of groups) push({ kind: 'skills', group, skills: list, style }, group);
        break;
      }
    }
  }

  return blocks;
}
