import * as Astronomy from 'astronomy-engine';
import type { KundaliChart } from './types';
import { SIGNS } from './constants';
import { getAyanamsha, norm360 } from './ephemeris';

export interface CalendarEvent {
  date: string;
  tithiName: string;
  paksha: 'Shukla' | 'Krishna';
  moonIlluminationPct: number;
  observances: string[];
  highlightType: 'Purnima' | 'Amavasya' | 'Ekadashi' | 'Pradosh' | 'Sankranti' | 'Regular';
}

export interface EclipseEvent {
  kind: 'Solar Eclipse' | 'Lunar Eclipse';
  classification: string;
  peakDate: string;
  signName: string;
  natalHouse: number;
  interpretation: string;
}

/**
 * Generates a 30-day Hindu Vrata, Sankranti & Moon Phase Calendar starting at startDate.
 */
export function computeHinduCalendar(
  chart: KundaliChart,
  startDate: Date = new Date(),
  days = 30
): CalendarEvent[] {
  const offset = chart.input.timezoneOffsetMinutes;
  const ayaType = chart.input.ayanamsha ?? 'lahiri';
  const events: CalendarEvent[] = [];

  let prevSunSign = -1;

  for (let d = 0; d < days; d++) {
    const dayUtc = new Date(startDate.getTime() + d * 86400 * 1000);
    const localMs = dayUtc.getTime() + offset * 60000;
    const ld = new Date(localMs);
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateStr = `${ld.getUTCFullYear()}-${pad(ld.getUTCMonth() + 1)}-${pad(ld.getUTCDate())}`;

    // Evaluate at 06:30 local (Sunrise Vrata rule)
    const srUtc = new Date(
      Date.UTC(ld.getUTCFullYear(), ld.getUTCMonth(), ld.getUTCDate(), 6, 30, 0) - offset * 60000
    );
    const t = Astronomy.MakeTime(srUtc);
    const aya = getAyanamsha(t, ayaType).value;
    const sunSid = norm360(Astronomy.SunPosition(t).elon - aya);
    const moonSid = norm360(Astronomy.EclipticGeoMoon(t).lon - aya);
    const sunSign = Math.floor(sunSid / 30);

    const diff = norm360(moonSid - sunSid);
    const tithiNum = Math.floor(diff / 12) + 1; // 1..30
    const paksha: 'Shukla' | 'Krishna' = tithiNum <= 15 ? 'Shukla' : 'Krishna';
    const mod15 = ((tithiNum - 1) % 15) + 1;

    // Illumination 0..100%
    const phaseRad = (diff * Math.PI) / 180;
    const moonIlluminationPct = Math.round(((1 - Math.cos(phaseRad)) / 2) * 100);

    const observances: string[] = [];
    let highlightType: CalendarEvent['highlightType'] = 'Regular';

    if (tithiNum === 15) {
      observances.push('Purnima (Full Moon)');
      highlightType = 'Purnima';
    } else if (tithiNum === 30) {
      observances.push('Amavasya (New Moon · Pitru Tarpan)');
      highlightType = 'Amavasya';
    } else if (mod15 === 11) {
      observances.push(`${paksha} Ekadashi`);
      highlightType = 'Ekadashi';
    } else if (mod15 === 13) {
      observances.push(`${paksha} Pradosh Vrat`);
      highlightType = 'Pradosh';
    } else if (tithiNum === 29) {
      observances.push('Masik Shivaratri');
    } else if (tithiNum === 19) {
      observances.push('Sankashti Chaturthi');
    }

    if (prevSunSign !== -1 && sunSign !== prevSunSign) {
      observances.push(`${SIGNS[sunSign].sanskrit} Sankranti (Sun enters ${SIGNS[sunSign].name})`);
      if (highlightType === 'Regular') highlightType = 'Sankranti';
    }
    prevSunSign = sunSign;

    const tithiNames = [
      'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
      'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
      'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
    ];
    const tithiName = tithiNum === 30 ? 'Amavasya' : tithiNames[mod15 - 1];

    events.push({
      date: dateStr,
      tithiName,
      paksha,
      moonIlluminationPct,
      observances,
      highlightType,
    });
  }

  return events;
}

/**
 * Finds the next 4 upcoming Solar & Lunar Eclipses and maps them to the user's natal houses.
 */
export function computeUpcomingEclipses(
  chart: KundaliChart,
  startDate: Date = new Date()
): EclipseEvent[] {
  const ayaType = chart.input.ayanamsha ?? 'lahiri';
  const list: Array<{ rawDate: Date; item: EclipseEvent }> = [];

  try {
    let sol = Astronomy.SearchGlobalSolarEclipse(startDate);
    for (let i = 0; i < 2 && sol; i++) {
      const peakT = sol.peak;
      const aya = getAyanamsha(peakT, ayaType).value;
      const sunSid = norm360(Astronomy.SunPosition(peakT).elon - aya);
      const signIdx = Math.floor(sunSid / 30);
      const natalHouse = ((signIdx - chart.ascendant.signIndex + 12) % 12) + 1;
      list.push({
        rawDate: peakT.date,
        item: {
          kind: 'Solar Eclipse',
          classification: String(sol.kind),
          peakDate: peakT.date.toISOString().slice(0, 10),
          signName: SIGNS[signIdx].name,
          natalHouse,
          interpretation: `Surya Grahan falls in ${SIGNS[signIdx].name} (your House ${natalHouse}), prompting fresh resets around leadership, clarity, and letting go of outdated plans.`,
        },
      });
      sol = Astronomy.NextGlobalSolarEclipse(peakT);
    }

    let lun = Astronomy.SearchLunarEclipse(startDate);
    for (let i = 0; i < 2 && lun; i++) {
      const peakT = lun.peak;
      const aya = getAyanamsha(peakT, ayaType).value;
      const moonSid = norm360(Astronomy.EclipticGeoMoon(peakT).lon - aya);
      const signIdx = Math.floor(moonSid / 30);
      const natalHouse = ((signIdx - chart.ascendant.signIndex + 12) % 12) + 1;
      list.push({
        rawDate: peakT.date,
        item: {
          kind: 'Lunar Eclipse',
          classification: String(lun.kind),
          peakDate: peakT.date.toISOString().slice(0, 10),
          signName: SIGNS[signIdx].name,
          natalHouse,
          interpretation: `Chandra Grahan falls in ${SIGNS[signIdx].name} (your House ${natalHouse}), spotlighting emotional truths and turning points in this area of life.`,
        },
      });
      lun = Astronomy.NextLunarEclipse(peakT);
    }
  } catch {
    // fallback empty on edge dates
  }

  return list.sort((a, b) => a.rawDate.getTime() - b.rawDate.getTime()).map((x) => x.item);
}
