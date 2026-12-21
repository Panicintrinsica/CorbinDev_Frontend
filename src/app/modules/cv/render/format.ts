const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2021-03` → `Mar 2021`; `2021` → `2021`. Parsed by hand so a time zone can never shift the month. */
export function formatDate(value: string | undefined | null): string {
  if (!value) return '';
  const [year, month] = value.split('-');
  const index = Number(month) - 1;
  return month && MONTHS[index] ? `${MONTHS[index]} ${year}` : year;
}

export function formatRange(start?: string, end?: string, current?: boolean): string {
  const from = formatDate(start);
  const to = current ? 'Present' : formatDate(end);
  if (!from && !to) return '';
  if (!to) return from;
  if (!from) return to;
  return from === to ? from : `${from} – ${to}`;
}

/** A markdown bullet list, so a block can render its bullets (with inline emphasis) in one go. */
export function bulletMarkdown(lines: string[]): string {
  return lines
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `- ${line}`)
    .join('\n');
}
