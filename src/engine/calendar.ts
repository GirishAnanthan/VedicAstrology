import * as Astronomy from 'astronomy-engine';
import type { AyanamshaType, KundaliChart } from './types';
import { SIGNS } from './constants';
import { formatLocalTime, getAyanamsha, norm360 } from './ephemeris';

export interface CalendarEvent {
  date: string;
  tithiName: string;
  paksha: 'Shukla' | 'Krishna';
  lunarMasa: string;
  moonIlluminationPct: number;
  observances: string[];
  festivals: string[];
  punyaKala?: string;
  highlightType: 'Purnima' | 'Amavasya' | 'Ekadashi' | 'Pradosh' | 'Sankranti' | 'Festival' | 'Regular';
}

export interface EclipseEvent {
  kind: 'Solar Eclipse' | 'Lunar Eclipse';
  classification: string;
  peakDate: string;
  signName: string;
  natalHouse: number;
  interpretation: string;
}

const AMANTA_MASAS = [
  'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
] as const;

type AmantaMasa = (typeof AMANTA_MASAS)[number];

const NAMED_FESTIVALS: Partial<Record<AmantaMasa, Record<number, string>>> = {
  Chaitra: {
    1: 'Ugadi / Gudi Padwa (Lunar New Year)',
    9: 'Sri Rama Navami',
    15: 'Hanuman Jayanti',
  },
  Vaishakha: {
    3: 'Akshaya Tritiya',
    14: 'Narasimha Jayanti',
    15: 'Buddha Purnima',
  },
  Jyeshtha: {
    10: 'Ganga Dussehra',
    11: 'Nirjala Ekadashi',
    15: 'Vat Purnima',
  },
  Ashadha: {
    2: 'Puri Rath Yatra',
    11: 'Devshayani Ekadashi',
    15: 'Guru Purnima',
  },
  Shravana: {
    5: 'Nag Panchami',
    15: 'Raksha Bandhan',
    23: 'Krishna Janmashtami',
  },
  Bhadrapada: {
    3: 'Hartalika Teej',
    4: 'Ganesh Chaturthi',
    14: 'Anant Chaturdashi',
  },
  Ashwin: {
    1: 'Sharad Navaratri Begins (Ghatasthapana)',
    8: 'Durga Ashtami',
    9: 'Maha Navami',
    10: 'Vijayadashami / Dussehra',
    15: 'Sharad Purnima',
    19: 'Karwa Chauth',
  },
  Kartika: {
    1: 'Govardhan Puja',
    2: 'Bhai Dooj',
    11: 'Devutthana Ekadashi',
    15: 'Kartik Purnima / Dev Deepavali',
    28: 'Dhanteras',
    29: 'Naraka Chaturdashi',
    30: 'Diwali / Lakshmi Puja',
  },
  Margashirsha: {
    11: 'Gita Jayanti / Vaikuntha Ekadashi',
    15: 'Dattatreya Jayanti',
  },
  Pausha: {
    11: 'Pausha Putrada Ekadashi',
    15: 'Pausha Purnima',
  },
  Magha: {
    5: 'Vasant Panchami (Saraswati Puja)',
    7: 'Ratha Saptami',
    15: 'Magha Purnima',
    29: 'Maha Shivaratri',
  },
  Phalguna: {
    11: 'Amalaki Ekadashi',
    15: 'Holika Dahan / Holi',
  },
};

function getAmantaLunarMasa(utcMs: number, ayaType: AyanamshaType): AmantaMasa {
  const t = Astronomy.MakeTime(new Date(utcMs));
  const diff = norm360(Astronomy.EclipticGeoMoon(t).lon - Astronomy.SunPosition(t).elon);
  // Estimate prior New Moon (Amavasya) timestamp and refine once
  let nmMs = utcMs - (diff / 12.19075) * 86400000;
  const tNm1 = Astronomy.MakeTime(new Date(nmMs));
  let diffNm = norm360(Astronomy.EclipticGeoMoon(tNm1).lon - Astronomy.SunPosition(tNm1).elon);
  if (diffNm > 180) diffNm -= 360;
  nmMs -= (diffNm / 12.19075) * 86400000;

  const tNm = Astronomy.MakeTime(new Date(nmMs));
  const sunSidNm = norm360(Astronomy.SunPosition(tNm).elon - getAyanamsha(tNm, ayaType).value);
  const sunSignNm = Math.floor(sunSidNm / 30);
  // Pisces New Moon starts Chaitra (index 0); Aries starts Vaishakha (index 1)...
  return AMANTA_MASAS[(sunSignNm + 1) % 12];
}

function findSankrantiMoment(dayStartUtcMs: number, targetSign: number, ayaType: AyanamshaType): Date {
  let lo = dayStartUtcMs - 24 * 3600000;
  let hi = dayStartUtcMs + 6 * 3600000;
  const getSign = (ms: number) => {
    const t = Astronomy.MakeTime(new Date(ms));
    const lon = norm360(Astronomy.SunPosition(t).elon - getAyanamsha(t, ayaType).value);
    return Math.floor(lon / 30);
  };
  if (getSign(lo) === targetSign) lo -= 24 * 3600000;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (getSign(mid) === targetSign) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return new Date(Math.round((lo + hi) / 2));
}

/**
 * Generates a Hindu Vrata, Sankranti Punya Kala, Named Festivals & Moon Phase Calendar starting at startDate.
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

    // Evaluate at 06:30 local (Sunrise Udaya Tithi rule)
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
    const lunarMasa = getAmantaLunarMasa(srUtc.getTime(), ayaType);

    // Illumination 0..100%
    const phaseRad = (diff * Math.PI) / 180;
    const moonIlluminationPct = Math.round(((1 - Math.cos(phaseRad)) / 2) * 100);

    const observances: string[] = [];
    const festivals: string[] = [];
    let punyaKala: string | undefined;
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

    const festName = NAMED_FESTIVALS[lunarMasa]?.[tithiNum];
    if (festName) {
      festivals.push(festName);
      observances.unshift(festName);
      highlightType = 'Festival';
    }

    if (prevSunSign !== -1 && sunSign !== prevSunSign) {
      const sankTime = findSankrantiMoment(srUtc.getTime(), sunSign, ayaType);
      const sankClock = formatLocalTime(sankTime, offset) || '—';
      const pkStart = formatLocalTime(new Date(sankTime.getTime() - 192 * 60000), offset) || '—';
      const pkEnd = formatLocalTime(new Date(sankTime.getTime() + 192 * 60000), offset) || '—';
      const mahaEnd = formatLocalTime(new Date(sankTime.getTime() + 40 * 60000), offset) || '—';
      punyaKala = `Ingress ${sankClock} · Punya Kala ${pkStart}–${pkEnd} · Maha Punya ${sankClock}–${mahaEnd}`;

      const specialSankranti =
        sunSign === 9
          ? 'Makara Sankranti / Pongal (Uttarayana)'
          : sunSign === 0
            ? 'Mesha Sankranti / Vishu / Vaisakhi'
            : sunSign === 3
              ? 'Karka Sankranti (Dakshinayana)'
              : sunSign === 6
                ? 'Tula Sankranti'
                : `${SIGNS[sunSign].sanskrit} Sankranti`;

      observances.push(`${specialSankranti} (Sun enters ${SIGNS[sunSign].name})`);
      if (sunSign === 9 || sunSign === 0) {
        festivals.push(specialSankranti);
        highlightType = 'Festival';
      } else if (highlightType === 'Regular') {
        highlightType = 'Sankranti';
      }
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
      lunarMasa,
      moonIlluminationPct,
      observances,
      festivals,
      punyaKala,
      highlightType,
    });
  }

  return events;
}

/**
 * Returns major named Hindu festivals & Sankrantis across a full calendar year (12 months).
 */
export function computeAnnualHinduFestivals(
  chart: KundaliChart,
  targetYear: number = new Date().getFullYear()
): CalendarEvent[] {
  const jan1 = new Date(Date.UTC(targetYear, 0, 1, 6, 0, 0));
  const isLeap = (targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0;
  const fullYear = computeHinduCalendar(chart, jan1, isLeap ? 366 : 365);
  return fullYear.filter((e) => e.festivals.length > 0 || Boolean(e.punyaKala));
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
