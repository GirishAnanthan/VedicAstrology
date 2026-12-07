/**
 * Resolves historical timezone offset (in minutes) including India War Time (1942-1945),
 * pre-1906 Indian LMT, and modern IANA DST rules via Intl.DateTimeFormat.
 */
export function resolveHistoricalTimezoneMinutes(
  ianaZone: string | undefined,
  dateStr: string,
  timeStr: string,
  longitude: number,
  country?: string
): number {
  const isIndia =
    ianaZone === 'Asia/Kolkata' ||
    ianaZone === 'Asia/Calcutta' ||
    (country && country.toLowerCase().includes('india'));

  if (isIndia && dateStr) {
    // India War Time: 1942-09-01 to 1945-10-15 (+6:30 = +390 min)
    if (dateStr >= '1942-09-01' && dateStr <= '1945-10-15') {
      return 390;
    }
    // Pre-1906 IST adoption: Local Mean Time (4 min per degree East)
    if (dateStr < '1906-01-01') {
      return Math.round(longitude * 4);
    }
    return 330;
  }

  if (ianaZone && ianaZone !== 'UTC') {
    try {
      const [y, m, d] = dateStr.split('-').map(Number);
      const [hh = 12, mm = 0, ss = 0] = timeStr.split(':').map(Number);
      const approxUtc = new Date(Date.UTC(y || 2000, (m || 1) - 1, d || 1, hh, mm, ss));
      const dtf = new Intl.DateTimeFormat('en-US', {
        timeZone: ianaZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      const parts = Object.fromEntries(
        dtf.formatToParts(approxUtc).map((p) => [p.type, p.value])
      );
      const localAsUtc = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        Number(parts.hour === '24' ? '0' : parts.hour),
        Number(parts.minute),
        Number(parts.second)
      );
      return Math.round((localAsUtc - approxUtc.getTime()) / 60000);
    } catch {
      // fallback below
    }
  }

  return Math.round((longitude / 15) * 2) * 30;
}
