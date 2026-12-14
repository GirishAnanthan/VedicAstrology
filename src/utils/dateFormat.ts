/**
 * Shared DD-MM-YYYY date formatting & text normalization utilities.
 * Internal calculations and <input type="date"> values remain ISO YYYY-MM-DD,
 * while all user-facing labels, ranges, prose, and PDF exports display DD-MM-YYYY.
 */

const ISO_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/;
const DMY_RE = /^(\d{2})-(\d{2})-(\d{4})$/;
const INLINE_ISO_RE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;

export function formatDateDMY(input: string | Date): string {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return '';
    const dd = String(input.getUTCDate()).padStart(2, '0');
    const mm = String(input.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = input.getUTCFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }

  const trimmed = input.trim();
  const isoMatch = ISO_PREFIX_RE.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }
  if (DMY_RE.test(trimmed)) {
    return trimmed;
  }
  return trimmed;
}

export function formatTimeDMY(isoOrDate: string | Date): string {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return typeof isoOrDate === 'string' ? isoOrDate : '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
}

export function formatDatesInText(text: string): string {
  if (!text) return text;
  return text.replace(INLINE_ISO_RE, '$3-$2-$1');
}
