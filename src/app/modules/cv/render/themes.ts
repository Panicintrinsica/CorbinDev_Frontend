import type { CvThemeId } from '../../../models/cv.model';

export interface CvTheme {
  id: CvThemeId;
  label: string;
  description: string;
  /** Default accent; a version may override it. */
  accent: string;
  /** Default accent in dark (digital) mode; falls back to `accent`. */
  darkAccent?: string;
  /** CSS custom properties consumed by `styles/cv-document.scss`. */
  vars: Record<string, string>;
  /** Overrides applied when `darkMode` is enabled for digital viewing/PDFs. */
  darkVars: Record<string, string>;
}

const SANS = `'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif`;

/**
 * A theme is only a set of variables: the markup never changes, so every theme works
 * in both layouts. Colours are deliberately printed as they are (the sheets set
 * `print-color-adjust: exact`), because the target is a PDF, not a laser printer.
 */
export const THEMES: CvTheme[] = [
  {
    id: 'classical',
    label: 'Classical',
    description: 'Serif, black on white, hairline rules.',
    accent: '#222222',
    darkAccent: '#e7e0d2',
    vars: {
      '--cv-font-body': `'Tienne', Georgia, 'Times New Roman', serif`,
      '--cv-font-head': `'Tienne', Georgia, 'Times New Roman', serif`,
      '--cv-ink': '#151515',
      '--cv-muted': '#555555',
      '--cv-paper': '#ffffff',
      '--cv-rule': 'rgba(0, 0, 0, 0.28)',
      '--cv-side-bg': '#f3f1ec',
      '--cv-side-ink': '#151515',
      '--cv-side-muted': '#555555',
      '--cv-profile-bg': '#e5e0d5',
      '--cv-profile-ink': '#151515',
      '--cv-profile-muted': '#4a4a4a',
      '--cv-photo-frame': '#ffffff',
      '--cv-banner-bg': 'rgba(0, 0, 0, 0.06)',
      '--cv-side-banner-bg': 'rgba(0, 0, 0, 0.08)',
      '--cv-head-transform': 'none',
      '--cv-head-spacing': '0',
      '--cv-name-weight': '700',
      '--cv-tag-bg': 'rgba(0, 0, 0, 0.06)',
    },
    darkVars: {
      '--cv-ink': '#f0ece3',
      '--cv-muted': '#aba396',
      '--cv-paper': '#1c1b18',
      '--cv-rule': 'rgba(240, 236, 227, 0.22)',
      '--cv-side-bg': '#141311',
      '--cv-side-ink': '#f0ece3',
      '--cv-side-muted': '#aba396',
      '--cv-side-accent': '#e7e0d2',
      '--cv-profile-bg': '#2a2823',
      '--cv-profile-ink': '#f0ece3',
      '--cv-profile-muted': '#b8b0a2',
      '--cv-photo-frame': '#3f3b34',
      '--cv-banner-bg': 'rgba(255, 255, 255, 0.06)',
      '--cv-side-banner-bg': 'rgba(0, 0, 0, 0.28)',
      '--cv-tag-bg': 'rgba(240, 236, 227, 0.1)',
    },
  },
  {
    id: 'modern',
    label: 'Modern',
    description: 'Clean sans-serif with a blue accent.',
    accent: '#2563eb',
    darkAccent: '#60a5fa',
    vars: {
      '--cv-font-body': SANS,
      '--cv-font-head': SANS,
      '--cv-ink': '#1f2937',
      '--cv-muted': '#6b7280',
      '--cv-paper': '#ffffff',
      '--cv-rule': '#d7dde6',
      '--cv-side-bg': '#f1f5f9',
      '--cv-side-ink': '#1f2937',
      '--cv-side-muted': '#64748b',
      '--cv-profile-bg': '#1e3a8a',
      '--cv-profile-ink': '#ffffff',
      '--cv-profile-muted': 'rgba(255, 255, 255, 0.8)',
      '--cv-photo-frame': 'rgba(255, 255, 255, 0.85)',
      '--cv-banner-bg': 'rgba(37, 99, 235, 0.08)',
      '--cv-side-banner-bg': 'rgba(15, 23, 42, 0.08)',
      '--cv-head-transform': 'uppercase',
      '--cv-head-spacing': '0.08em',
      '--cv-name-weight': '700',
      '--cv-tag-bg': '#e2e8f0',
    },
    darkVars: {
      '--cv-ink': '#f1f5f9',
      '--cv-muted': '#94a3b8',
      '--cv-paper': '#1e2430',
      '--cv-rule': 'rgba(148, 163, 184, 0.22)',
      '--cv-side-bg': '#151a23',
      '--cv-side-ink': '#f1f5f9',
      '--cv-side-muted': '#94a3b8',
      '--cv-side-accent': '#60a5fa',
      '--cv-profile-bg': '#1e3a8a',
      '--cv-profile-ink': '#ffffff',
      '--cv-profile-muted': 'rgba(255, 255, 255, 0.8)',
      '--cv-photo-frame': 'rgba(255, 255, 255, 0.85)',
      '--cv-banner-bg': 'rgba(0, 0, 0, 0.22)',
      '--cv-side-banner-bg': 'rgba(0, 0, 0, 0.28)',
      '--cv-tag-bg': 'rgba(148, 163, 184, 0.14)',
    },
  },
  {
    id: 'corbin',
    label: 'Corbin',
    description: "The site's own look: dark sidebar, cyan accent.",
    accent: '#0891b2',
    darkAccent: '#22d3ee',
    vars: {
      '--cv-font-body': SANS,
      '--cv-font-head': SANS,
      '--cv-ink': '#1b1f27',
      '--cv-muted': '#5c6573',
      '--cv-paper': '#ffffff',
      '--cv-rule': '#d5dae1',
      '--cv-side-bg': '#161a22',
      '--cv-side-ink': '#eef1f5',
      '--cv-side-muted': '#9aa5b5',
      '--cv-side-accent': '#22d3ee',
      '--cv-profile-bg': '#24313f',
      '--cv-profile-ink': '#eef6ff',
      '--cv-profile-muted': '#a6c1d9',
      '--cv-photo-frame': '#24313f',
      '--cv-banner-bg': 'rgba(8, 145, 178, 0.1)',
      '--cv-side-banner-bg': 'rgba(0, 0, 0, 0.28)',
      '--cv-head-transform': 'uppercase',
      '--cv-head-spacing': '0.1em',
      '--cv-name-weight': '800',
      '--cv-tag-bg': '#e6ebf0',
    },
    darkVars: {
      '--cv-ink': '#e6f2ff',
      '--cv-muted': '#9eb3c8',
      '--cv-paper': '#292933',
      '--cv-rule': 'rgba(255, 255, 255, 0.16)',
      '--cv-side-bg': '#1e2028',
      '--cv-side-ink': '#eef1f5',
      '--cv-side-muted': '#9aa5b5',
      '--cv-side-accent': '#22d3ee',
      '--cv-profile-bg': '#24313f',
      '--cv-profile-ink': '#e6f2ff',
      '--cv-profile-muted': '#a6c1d9',
      '--cv-photo-frame': '#24313f',
      '--cv-banner-bg': 'rgba(0, 0, 0, 0.22)',
      '--cv-side-banner-bg': 'rgba(0, 0, 0, 0.28)',
      '--cv-tag-bg': 'rgba(255, 255, 255, 0.09)',
    },
  },
  {
    id: 'terminal',
    label: 'Terminal',
    description: 'Monospace, green on near-black sidebar.',
    accent: '#15803d',
    darkAccent: '#34d399',
    vars: {
      '--cv-font-body': `ui-monospace, 'Cascadia Code', 'Fira Code', Consolas, monospace`,
      '--cv-font-head': `ui-monospace, 'Cascadia Code', 'Fira Code', Consolas, monospace`,
      '--cv-ink': '#0f172a',
      '--cv-muted': '#475569',
      '--cv-paper': '#fbfbf8',
      '--cv-rule': '#cbd5c9',
      '--cv-side-bg': '#0b1220',
      '--cv-side-ink': '#d1fae5',
      '--cv-side-muted': '#6ee7b7',
      '--cv-side-accent': '#34d399',
      '--cv-profile-bg': '#052e16',
      '--cv-profile-ink': '#d1fae5',
      '--cv-profile-muted': '#6ee7b7',
      '--cv-photo-frame': '#15803d',
      '--cv-banner-bg': 'rgba(21, 128, 61, 0.1)',
      '--cv-side-banner-bg': 'rgba(0, 0, 0, 0.35)',
      '--cv-head-transform': 'uppercase',
      '--cv-head-spacing': '0.05em',
      '--cv-name-weight': '700',
      '--cv-tag-bg': '#e4eadf',
    },
    darkVars: {
      '--cv-ink': '#bbf7d0',
      '--cv-muted': '#4ade80',
      '--cv-paper': '#050a07',
      '--cv-rule': 'rgba(74, 222, 128, 0.25)',
      '--cv-side-bg': '#020503',
      '--cv-side-ink': '#d1fae5',
      '--cv-side-muted': '#4ade80',
      '--cv-side-accent': '#34d399',
      '--cv-profile-bg': '#052e16',
      '--cv-profile-ink': '#d1fae5',
      '--cv-profile-muted': '#6ee7b7',
      '--cv-photo-frame': '#15803d',
      '--cv-banner-bg': 'rgba(21, 128, 61, 0.22)',
      '--cv-side-banner-bg': 'rgba(21, 128, 61, 0.25)',
      '--cv-tag-bg': 'rgba(52, 211, 153, 0.12)',
    },
  },
];

export const themeById = (id: string): CvTheme => THEMES.find((t) => t.id === id) ?? THEMES[0];

function isLightHex(hex: string): boolean {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return false;
  const [r, g, b] = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

/** The variables for a sheet: the theme's, plus dark mode, accent, profile colour and text scale. */
export function themeVars(
  id: string,
  accent: string,
  scale: number,
  profileBg = '',
  darkMode = false,
): Record<string, string> {
  const theme = themeById(id);
  const baseAccent = darkMode ? (theme.darkAccent ?? theme.accent) : theme.accent;
  const profileOverrides: Record<string, string> = profileBg
    ? {
        '--cv-profile-bg': profileBg,
        '--cv-profile-ink': isLightHex(profileBg) ? '#151515' : '#f8fafc',
        '--cv-profile-muted': isLightHex(profileBg) ? 'rgba(21, 21, 21, 0.72)' : 'rgba(248, 250, 252, 0.78)',
        '--cv-photo-frame': profileBg,
      }
    : {};
  return {
    ...theme.vars,
    ...(darkMode ? theme.darkVars : {}),
    '--cv-accent': accent || baseAccent,
    // A chosen accent applies in the sidebar too, instead of the theme's light-on-dark one.
    ...(accent ? { '--cv-side-accent': accent } : {}),
    ...profileOverrides,
    '--cv-scale': String(scale || 1),
  };
}
