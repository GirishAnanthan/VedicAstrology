import * as Astronomy from 'astronomy-engine';
import type { KundaliChart, PlanetId } from './types';
import { NAKSHATRAS } from './constants';
import {
  formatLocalTime,
  getAyanamsha,
  getSunMoonRiseSet,
  norm360,
} from './ephemeris';

export interface ChoghadiyaSlot {
  period: 'Day' | 'Night';
  name: 'Amrit' | 'Shubh' | 'Labh' | 'Char' | 'Rog' | 'Kaal' | 'Udveg';
  quality: 'Best' | 'Good' | 'Neutral' | 'Avoid';
  startTime: string;
  endTime: string;
}

export interface HoraSlot {
  hourIndex: number;
  period: 'Day' | 'Night';
  lord: PlanetId;
  startTime: string;
  endTime: string;
  rating: 'Green (Peak)' | 'Amber (Balanced)' | 'Red (Caution)';
  meaning: string;
}

export interface ExtendedPanchang {
  tithiEndsAt: string;
  nakshatraEndsAt: string;
  yogaEndsAt: string;
  karanaEndsAt: string;
  hinduMasa: string;
  vikramSamvat: number;
  shakaSamvat: number;
  ayana: 'Uttarayana' | 'Dakshinayana';
  ritu: string;
  dishaShool: string;
  choghadiyas: ChoghadiyaSlot[];
  horas: HoraSlot[];
}

export interface MuhurtaDayMatch {
  date: string;
  weekday: string;
  tithi: string;
  nakshatra: string;
  taraBala: string;
  score: number;
  bestWindow: string;
  reasons: string[];
}

export type MuhurtaPurpose = 'business' | 'marriage' | 'griha_pravesh' | 'vehicle' | 'travel';

/**
 * Finds exact UTC Date when a monotonically increasing angular metric crosses its next boundary.
 */
function findBoundaryTime(
  startUtc: Date,
  metricFn: (t: Astronomy.AstroTime) => number,
  stepSizeDeg: number,
  maxHours = 40
): Date {
  const t0 = Astronomy.MakeTime(startUtc);
  const v0 = norm360(metricFn(t0));
  const rem = stepSizeDeg - (v0 % stepSizeDeg);

  // Step hourly until cumulative advance exceeds rem
  let prevT = t0;
  let prevVal = v0;
  let accum = 0;

  for (let h = 1; h <= maxHours; h++) {
    const curT = t0.AddDays(h / 24);
    const curVal = norm360(metricFn(curT));
    const delta = norm360(curVal - prevVal);
    if (accum + delta >= rem) {
      const frac = Math.max(0, Math.min(1, (rem - accum) / (delta || 1)));
      // Refine via 1 iteration of bisection
      const estMs = prevT.date.getTime() + frac * 3600 * 1000;
      const midT = Astronomy.MakeTime(new Date(estMs));
      const midDelta = norm360(norm360(metricFn(midT)) - prevVal);
      if (accum + midDelta >= rem) {
        const f2 = (rem - accum) / (midDelta || 1);
        return new Date(prevT.date.getTime() + f2 * (estMs - prevT.date.getTime()));
      } else {
        const rem2 = rem - (accum + midDelta);
        const tail = delta - midDelta;
        const f2 = tail > 0 ? rem2 / tail : 0.5;
        return new Date(estMs + f2 * (curT.date.getTime() - estMs));
      }
    }
    accum += delta;
    prevT = curT;
    prevVal = curVal;
  }

  return new Date(startUtc.getTime() + 12 * 3600 * 1000);
}

const CHOGHADIYA_QUALITY: Record<ChoghadiyaSlot['name'], ChoghadiyaSlot['quality']> = {
  Amrit: 'Best',
  Shubh: 'Good',
  Labh: 'Good',
  Char: 'Neutral',
  Rog: 'Avoid',
  Kaal: 'Avoid',
  Udveg: 'Avoid',
};

const DAY_CHOGHADIYA_START: Record<number, number> = {
  0: 0, // Sun -> Udveg
  1: 3, // Mon -> Amrit
  2: 6, // Tue -> Rog
  3: 2, // Wed -> Labh
  4: 5, // Thu -> Shubh
  5: 1, // Fri -> Char
  6: 4, // Sat -> Kaal
};

const NIGHT_CHOGHADIYA_START: Record<number, number> = {
  0: 5, // Sun -> Shubh
  1: 1, // Mon -> Char
  2: 4, // Tue -> Kaal
  3: 0, // Wed -> Udveg
  4: 3, // Thu -> Amrit
  5: 6, // Fri -> Rog
  6: 2, // Sat -> Labh
};

const CHOGHADIYA_DAY_SEQ: ChoghadiyaSlot['name'][] = [
  'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog',
];
const CHOGHADIYA_NIGHT_SEQ: ChoghadiyaSlot['name'][] = [
  'Shubh', 'Amrit', 'Char', 'Rog', 'Kaal', 'Labh', 'Udveg',
];

const MASAS = [
  'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
];

export function computeExtendedPanchang(
  chart: KundaliChart,
  utcDate: Date
): ExtendedPanchang {
  const { latitude, longitude, timezoneOffsetMinutes, ayanamsha = 'lahiri' } = chart.input;
  const { sunriseDate, sunsetDate, nextSunriseDate, weekdayIndex } = getSunMoonRiseSet(
    utcDate,
    latitude,
    longitude,
    timezoneOffsetMinutes
  );

  const moonSunFn = (t: Astronomy.AstroTime) =>
    norm360(Astronomy.EclipticGeoMoon(t).lon - Astronomy.SunPosition(t).elon);
  const moonSidFn = (t: Astronomy.AstroTime) =>
    norm360(Astronomy.EclipticGeoMoon(t).lon - getAyanamsha(t, ayanamsha).value);
  const yogaFn = (t: Astronomy.AstroTime) => {
    const aya = getAyanamsha(t, ayanamsha).value;
    return norm360(Astronomy.EclipticGeoMoon(t).lon + Astronomy.SunPosition(t).elon - 2 * aya);
  };

  const tithiEnd = findBoundaryTime(utcDate, moonSunFn, 12);
  const nakEnd = findBoundaryTime(utcDate, moonSidFn, 360 / 27);
  const yogaEnd = findBoundaryTime(utcDate, yogaFn, 360 / 27);
  const karanaEnd = findBoundaryTime(utcDate, moonSunFn, 6);

  const fmtEnd = (d: Date) => {
    const localDay = new Date(utcDate.getTime() + timezoneOffsetMinutes * 60000).getUTCDate();
    const endDay = new Date(d.getTime() + timezoneOffsetMinutes * 60000).getUTCDate();
    const hm = formatLocalTime(d, timezoneOffsetMinutes) || '—';
    return endDay !== localDay ? `${hm} (+1d)` : hm;
  };

  // Hindu Masa & Samvat from Sun's sidereal sign
  const sunSignIdx = chart.planets.Sun.signIndex; // 0=Mesha (Vaishakha/Chaitra)
  const hinduMasa = MASAS[sunSignIdx];
  const gYear = utcDate.getUTCFullYear();
  const gMonth = utcDate.getUTCMonth() + 1;
  const vikramSamvat = gMonth >= 4 || sunSignIdx >= 0 ? gYear + 57 : gYear + 56;
  const shakaSamvat = gMonth >= 4 ? gYear - 78 : gYear - 79;

  // Ayana & Ritu (tropical Sun longitude)
  const sunTrop = chart.planets.Sun.tropicalLongitude;
  const ayana: 'Uttarayana' | 'Dakshinayana' =
    sunTrop >= 270 || sunTrop < 90 ? 'Uttarayana' : 'Dakshinayana';
  const rituMap = [
    'Vasanta (Spring)',
    'Grishma (Summer)',
    'Varsha (Monsoon)',
    'Sharad (Autumn)',
    'Hemanta (Pre-Winter)',
    'Shishira (Winter)',
  ];
  const rituIdx = Math.floor(((sunTrop + 30) % 360) / 60);
  const ritu = rituMap[rituIdx];

  const dishaShools = [
    'West (Sunday)', 'East (Monday)', 'North (Tuesday)', 'North (Wednesday)',
    'South (Thursday)', 'West (Friday)', 'East (Saturday)',
  ];

  // Choghadiya & 24-Hour Planetary Hora
  const choghadiyas: ChoghadiyaSlot[] = [];
  const horas: HoraSlot[] = [];

  if (sunriseDate && sunsetDate) {
    const dayMs = sunsetDate.getTime() - sunriseDate.getTime();
    const daySlot = dayMs / 8;
    const dStart = DAY_CHOGHADIYA_START[weekdayIndex];
    for (let i = 0; i < 8; i++) {
      const name = CHOGHADIYA_DAY_SEQ[(dStart + i) % 7];
      choghadiyas.push({
        period: 'Day',
        name,
        quality: CHOGHADIYA_QUALITY[name],
        startTime: formatLocalTime(new Date(sunriseDate.getTime() + i * daySlot), timezoneOffsetMinutes) || '',
        endTime: formatLocalTime(new Date(sunriseDate.getTime() + (i + 1) * daySlot), timezoneOffsetMinutes) || '',
      });
    }

    const nextSr = nextSunriseDate || new Date(sunriseDate.getTime() + 24 * 3600 * 1000);
    const nightMs = nextSr.getTime() - sunsetDate.getTime();
    const nightSlot = nightMs / 8;
    const nStart = NIGHT_CHOGHADIYA_START[weekdayIndex];
    for (let i = 0; i < 8; i++) {
      const name = CHOGHADIYA_NIGHT_SEQ[(nStart + i) % 7];
      choghadiyas.push({
        period: 'Night',
        name,
        quality: CHOGHADIYA_QUALITY[name],
        startTime: formatLocalTime(new Date(sunsetDate.getTime() + i * nightSlot), timezoneOffsetMinutes) || '',
        endTime: formatLocalTime(new Date(sunsetDate.getTime() + (i + 1) * nightSlot), timezoneOffsetMinutes) || '',
      });
    }

    // 24 Planetary Horas rated for Natal Lagna (align27 style)
    const chaldean: PlanetId[] = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
    const dayLord = (['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as PlanetId[])[
      weekdayIndex
    ];
    const startIdx = chaldean.indexOf(dayLord);
    const dayHoraMs = dayMs / 12;
    const nightHoraMs = nightMs / 12;

    for (let h = 0; h < 24; h++) {
      const lord = chaldean[(startIdx + h) % 7];
      const isDay = h < 12;
      const startMs = isDay
        ? sunriseDate.getTime() + h * dayHoraMs
        : sunsetDate.getTime() + (h - 12) * nightHoraMs;
      const endMs = isDay ? startMs + dayHoraMs : startMs + nightHoraMs;

      const pPos = chart.planets[lord];
      let rating: HoraSlot['rating'] = 'Amber (Balanced)';
      let meaning = `Steady hour ruled by ${lord}; suitable for routine tasks.`;

      if (pPos.functionalNature === 'Yogakaraka' || pPos.functionalNature === 'Benefic') {
        rating = 'Green (Peak)';
        meaning = `Power hour for your chart — ${lord} supports important calls, launches, and decisions.`;
      } else if (pPos.functionalNature === 'Malefic' && [6, 8, 12].includes(pPos.houseWholeSign)) {
        rating = 'Red (Caution)';
        meaning = `Quiet hour — wrap up routine chores rather than initiating major new agreements.`;
      }

      horas.push({
        hourIndex: h + 1,
        period: isDay ? 'Day' : 'Night',
        lord,
        startTime: formatLocalTime(new Date(startMs), timezoneOffsetMinutes) || '',
        endTime: formatLocalTime(new Date(endMs), timezoneOffsetMinutes) || '',
        rating,
        meaning,
      });
    }
  }

  return {
    tithiEndsAt: fmtEnd(tithiEnd),
    nakshatraEndsAt: fmtEnd(nakEnd),
    yogaEndsAt: fmtEnd(yogaEnd),
    karanaEndsAt: fmtEnd(karanaEnd),
    hinduMasa,
    vikramSamvat,
    shakaSamvat,
    ayana,
    ritu,
    dishaShool: dishaShools[weekdayIndex],
    choghadiyas,
    horas,
  };
}

/**
 * 30-Day Personalized Shubha Muhurta Finder (Drik Panchang + Natal Tara/Chandrabala).
 */
export function findShubhaMuhurtas(
  natalChart: KundaliChart,
  purpose: MuhurtaPurpose,
  startDate: Date = new Date(),
  daysToScan = 30
): MuhurtaDayMatch[] {
  const results: MuhurtaDayMatch[] = [];
  const ayaType = natalChart.input.ayanamsha ?? 'lahiri';
  const offset = natalChart.input.timezoneOffsetMinutes;
  const birthNak = natalChart.planets.Moon.nakshatraIndex;
  const birthMoonSign = natalChart.planets.Moon.signIndex;

  const PURPOSE_NAKS: Record<MuhurtaPurpose, number[]> = {
    marriage: [3, 4, 11, 12, 14, 16, 18, 20, 21, 25, 26], // Rohini, Mriga, U.Phalguni, Hasta, Swati, Anuradha, Mula, U.Ashadha, Shravana, U.Bhadra, Revati
    griha_pravesh: [3, 4, 7, 11, 12, 16, 20, 21, 22, 25, 26],
    business: [0, 3, 6, 7, 11, 12, 14, 16, 21, 22, 26],
    vehicle: [0, 3, 4, 6, 7, 12, 14, 21, 22, 26],
    travel: [0, 4, 6, 7, 12, 14, 16, 21, 22, 26],
  };

  const TARA_LABELS = [
    'Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyak', 'Sadhaka', 'Naidhana', 'Mitra', 'Parama Mitra',
  ];
  const GOOD_TARAS = new Set([2, 4, 6, 8, 9]);
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  for (let d = 0; d < daysToScan; d++) {
    // Check 10:00 AM local time each day
    const dayUtc = new Date(startDate.getTime() + d * 86400 * 1000);
    const localMs = dayUtc.getTime() + offset * 60000;
    const ld = new Date(localMs);
    const testUtc = new Date(
      Date.UTC(ld.getUTCFullYear(), ld.getUTCMonth(), ld.getUTCDate(), 10, 0, 0) - offset * 60000
    );
    const t = Astronomy.MakeTime(testUtc);
    const aya = getAyanamsha(t, ayaType).value;
    const sunSid = norm360(Astronomy.SunPosition(t).elon - aya);
    const moonSid = norm360(Astronomy.EclipticGeoMoon(t).lon - aya);

    const tithiIdx = Math.floor(norm360(moonSid - sunSid) / 12) + 1; // 1..30
    const nakIdx = Math.min(26, Math.floor(moonSid / (360 / 27)));
    const moonSign = Math.floor(moonSid / 30);
    const weekday = new Date(testUtc.getTime() + offset * 60000).getUTCDay();

    // Exclude Rikta Tithis (4,9,14,19,24,29) and Amavasya (30)
    const mod15 = ((tithiIdx - 1) % 15) + 1;
    const isRiktaOrAmavasya = [4, 9, 14].includes(mod15) || tithiIdx === 30;
    if (isRiktaOrAmavasya) continue;

    const tara1 = (((nakIdx - birthNak + 27) % 27) % 9) + 1;
    const moonHouse = ((moonSign - birthMoonSign + 12) % 12) + 1;
    const chandraOk = [1, 3, 6, 7, 10, 11].includes(moonHouse);

    let score = 50;
    const reasons: string[] = [];
    if (PURPOSE_NAKS[purpose].includes(nakIdx)) {
      score += 22;
      reasons.push(`${NAKSHATRAS[nakIdx].name} is classically auspicious for ${purpose.replace('_', ' ')}`);
    }
    if (GOOD_TARAS.has(tara1)) {
      score += 18;
      reasons.push(`Personal Tara Bala: ${TARA_LABELS[tara1 - 1]} (${tara1}/9)`);
    } else {
      score -= 12;
    }
    if (chandraOk) {
      score += 12;
      reasons.push(`Supportive Moon transit (${moonHouse}th from natal Moon)`);
    }
    if ([1, 3, 4, 5].includes(weekday)) {
      score += 6;
      reasons.push(`Benefic weekday (${WEEKDAYS[weekday]})`);
    }

    if (score >= 70) {
      const pad = (n: number) => String(n).padStart(2, '0');
      const dateStr = `${ld.getUTCFullYear()}-${pad(ld.getUTCMonth() + 1)}-${pad(ld.getUTCDate())}`;
      results.push({
        date: dateStr,
        weekday: WEEKDAYS[weekday],
        tithi: `${tithiIdx <= 15 ? 'Shukla' : 'Krishna'} ${mod15 === 15 ? 'Purnima' : `Day ${mod15}`}`,
        nakshatra: NAKSHATRAS[nakIdx].name,
        taraBala: TARA_LABELS[tara1 - 1],
        score: Math.min(99, score),
        bestWindow: '11:45 – 12:35 (Abhijit)',
        reasons,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 8);
}
