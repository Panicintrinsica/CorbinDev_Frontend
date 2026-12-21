import type { SkillTag } from './skill.model';

/** `resume` is the traditional single column; `cv` is the two column Europass-style layout. */
export type CvLayout = 'resume' | 'cv';
export type CvThemeId = 'classical' | 'modern' | 'corbin' | 'terminal';
export type CvPaper = 'letter' | 'a4';
export type CvColumn = 'main' | 'side';
export type CvSectionKind =
  | 'header'
  | 'summary'
  | 'experience'
  | 'education'
  | 'projects'
  | 'skills'
  | 'certifications'
  | 'languages'
  | 'custom';
export type CvSkillStyle = 'tags' | 'bars' | 'dots' | 'text' | 'list';
export type CvHeaderStyle = 'banner' | 'underline' | 'plain';
export type CvHeaderPrefix = '' | '//' | '>' | '#';

export interface CvItemRef {
  refId: string;
  visible: boolean;
  /** Replaces the entry's own bullet points in this version only. */
  highlights?: string[];
}

export interface CvSection {
  id: string;
  kind: CvSectionKind;
  title: string;
  visible: boolean;
  column: CvColumn;
  body: string;
  /** Empty: everything available. Otherwise exactly these, in this order. */
  items: CvItemRef[];
  options: {
    skillStyle: CvSkillStyle;
    groupSkills: boolean;
    /** 0: no limit. */
    maxItems: number;
    showPhoto: boolean;
    showHeading?: boolean;
    /** Header only: a coloured icon beside each contact. */
    showIcons?: boolean;
    /** Legacy: superseded by `contactDisplay: 'digital'`. */
    iconOnly?: boolean;
    /** Header/contacts: which of icon, label and value to show. */
    contactDisplay?: CvContactDisplay;
    /** Icon size multiplier (0.5–3) in `digital` mode. Default 1. */
    iconScale?: number;
  };
}

/** full: icon + label + value; simple: label + value; modern: icon + value; digital: icon only. */
export type CvContactDisplay = 'full' | 'simple' | 'modern' | 'digital';

export interface CvCoverLetter {
  enabled: boolean;
  recipientName: string;
  recipientTitle: string;
  company: string;
  address: string;
  date: string;
  salutation: string;
  /** Markdown. */
  body: string;
  valediction: string;
  signature: string;
}

export interface CvTarget {
  company: string;
  position: string;
  url: string;
  notes: string;
}

export interface CvDocument {
  _id?: string;
  name: string;
  layout: CvLayout;
  theme: CvThemeId;
  darkMode?: boolean;
  paper: CvPaper;
  maxPages: 1 | 2;
  /** `#rrggbb`, or empty for the theme's own accent. */
  accent: string;
  /** `#rrggbb`, or empty for the theme's own profile block colour. */
  profileBg?: string;
  /** Whether the header renders inside a coloured profile block. */
  showProfileBlock?: boolean;
  headerStyle?: CvHeaderStyle;
  headerPrefix?: CvHeaderPrefix;
  scale: number;
  /** Absent on the public CV: it is the author's private notes. */
  target?: CvTarget;
  sections: CvSection[];
  /** Absent on the public CV. */
  cover?: CvCoverLetter;
  isPublicCv: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** What the list page shows. */
export type CvDocumentSummary = Pick<
  CvDocument,
  '_id' | 'name' | 'layout' | 'theme' | 'paper' | 'maxPages' | 'isPublicCv' | 'target' | 'updatedAt' | 'createdAt'
>;

// --- The data a version draws on ----------------------------------------------------

export interface CvContact {
  id: string;
  type: string;
  label: string;
  value: string;
  url: string;
  isPublic: boolean;
}

export interface CvLanguage {
  id: string;
  name: string;
  level: string;
}

export interface CvEducation {
  id: string;
  school: string;
  degree: string;
  field: string;
  location: string;
  startDate: string;
  endDate: string;
  gpa: string;
  notes: string;
  isPublic: boolean;
}

export interface CvCertification {
  id: string;
  name: string;
  issuer: string;
  date: string;
  url: string;
  isPublic: boolean;
}

export interface CvBasics {
  fullName: string;
  headline: string;
  pronouns: string;
  location: string;
  summary: string;
  contacts: CvContact[];
  languages: CvLanguage[];
  education: CvEducation[];
  certifications: CvCertification[];
}

export interface Employment {
  _id?: string;
  company: string;
  position: string;
  location: string;
  url: string;
  /** `YYYY`, `YYYY-MM` or `YYYY-MM-DD`. */
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  /** Markdown. */
  summary: string;
  highlights: string[];
  skills: SkillTag[];
  isPublic: boolean;
}

export interface EmploymentDraft extends Omit<Employment, '_id' | 'skills'> {
  skills: string[];
}

export interface CvProject {
  _id: string;
  uri: string;
  name: string;
  category?: string;
  platform?: string;
  link?: string;
  blurb?: string;
  role?: string;
  client?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  isPublished?: boolean;
  skills: SkillTag[];
}

export interface CvSkill {
  _id: string;
  name: string;
  group?: string;
  level?: number;
  proficiency?: string;
  isFeatured?: boolean;
  isPublished?: boolean;
}

export interface CvData {
  basics: CvBasics;
  employment: Employment[];
  projects: CvProject[];
  skills: CvSkill[];
}

export interface CvPublic {
  document: CvDocument;
  data: CvData;
}

// --- Paper & themes -------------------------------------------------------------------

export interface PaperSize {
  id: CvPaper;
  label: string;
  /** Millimetres. */
  width: number;
  height: number;
  /** The CSS `@page size` keyword. */
  css: string;
}

export const PAPERS: Record<CvPaper, PaperSize> = {
  letter: { id: 'letter', label: 'US Letter (8.5 × 11 in)', width: 215.9, height: 279.4, css: 'Letter' },
  a4: { id: 'a4', label: 'A4 (210 × 297 mm)', width: 210, height: 297, css: 'A4' },
};

export const PX_PER_MM = 96 / 25.4;

// --- Constructors ------------------------------------------------------------------------

export const newId = (): string => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const SECTION_LABELS: Record<CvSectionKind, string> = {
  header: 'Header & contacts',
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  projects: 'Projects',
  skills: 'Skills',
  certifications: 'Certifications',
  languages: 'Languages',
  custom: 'Custom text',
};

export function newSection(kind: CvSectionKind, column: CvColumn = 'main'): CvSection {
  return {
    id: kind === 'custom' ? `custom-${newId()}` : `${kind}-${newId()}`,
    kind,
    title: kind === 'header' ? '' : SECTION_LABELS[kind],
    visible: true,
    column,
    body: '',
    items: [],
    options: { skillStyle: 'tags', groupSkills: true, maxItems: 0, showPhoto: false, showHeading: true, showIcons: true },
  };
}

export function emptyCover(): CvCoverLetter {
  return {
    enabled: false,
    recipientName: '',
    recipientTitle: '',
    company: '',
    address: '',
    date: '',
    salutation: 'Greetings,',
    body: '',
    valediction: 'Thank you,',
    signature: '',
  };
}

export function emptyTarget(): CvTarget {
  return { company: '', position: '', url: '', notes: '' };
}

export function emptyEmployment(): EmploymentDraft {
  return {
    company: '',
    position: '',
    location: '',
    url: '',
    startDate: '',
    endDate: '',
    isCurrent: false,
    summary: '',
    highlights: [],
    skills: [],
    isPublic: true,
  };
}

export function emptyBasics(): CvBasics {
  return {
    fullName: '',
    headline: '',
    pronouns: '',
    location: '',
    summary: '',
    contacts: [],
    languages: [],
    education: [],
    certifications: [],
  };
}
