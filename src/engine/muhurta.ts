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

export interface GowriSlot {
  period: 'Day' | 'Night';
  name: 'Uthi' | 'Amirdha' | 'Rogam' | 'Labam' | 'Dhanam' | 'Sugam' | 'Soram' | 'Visham';
  meaning: string;
  quality: 'Best' | 'Good' | 'Avoid';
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
  gowriPanchangam: GowriSlot[];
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
  avoidWindow?: string;
  reasons: string[];
}

export type MuhurtaPurpose =
  | 'business'
  | 'job_interview'
  | 'contract_signing'
  | 'investment'
  | 'marriage'
  | 'griha_pravesh'
  | 'property_purchase'
  | 'vehicle'
  | 'travel'
  | 'study_exam'
  | 'medical_care'
  | 'new_project';

export type PakshiBird = 'Vulture' | 'Owl' | 'Crow' | 'Cock' | 'Peacock';
export type PakshiActivity = 'Rule' | 'Eat' | 'Walk' | 'Sleep' | 'Die';

export interface PanchaPakshiSlot {
  yamas: number; // 1..5
  period: 'Day' | 'Night';
  startTime: string;
  endTime: string;
  activity: PakshiActivity;
  quality: 'Best' | 'Good' | 'Neutral' | 'Quiet' | 'Caution';
  guidance: string;
}

export interface PanchaPakshiDayResult {
  birthBird: PakshiBird;
  birthPaksha: 'Shukla' | 'Krishna';
  dayPaksha: 'Shukla' | 'Krishna';
  slots: PanchaPakshiSlot[];
}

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
      // Binary-search refine between prevT and curT (14 steps -> <0.25s accuracy)
      let loMs = prevT.date.getTime();
      let hiMs = curT.date.getTime();
      const targetAccum = rem - accum;
      for (let step = 0; step < 14; step++) {
        const midMs = (loMs + hiMs) / 2;
        const midDelta = norm360(norm360(metricFn(Astronomy.MakeTime(new Date(midMs)))) - prevVal);
        if (midDelta >= targetAccum) hiMs = midMs;
        else loMs = midMs;
      }
      return new Date(Math.round((loMs + hiMs) / 2));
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

const GOWRI_SEQ: GowriSlot['name'][] = [
  'Uthi', 'Amirdha', 'Rogam', 'Labam', 'Dhanam', 'Sugam', 'Soram', 'Visham',
];
const GOWRI_META: Record<GowriSlot['name'], { quality: GowriSlot['quality']; meaning: string }> = {
  Uthi: { quality: 'Good', meaning: 'Growth & Effort' },
  Amirdha: { quality: 'Best', meaning: 'Nectar (Best Auspicious)' },
  Rogam: { quality: 'Avoid', meaning: 'Obstacles / Delays' },
  Labam: { quality: 'Good', meaning: 'Gains & Trade' },
  Dhanam: { quality: 'Best', meaning: 'Wealth & Prosperity' },
  Sugam: { quality: 'Good', meaning: 'Peace & Harmony' },
  Soram: { quality: 'Avoid', meaning: 'Loss / Caution' },
  Visham: { quality: 'Avoid', meaning: 'Pause Big Launches' },
};
// Weekday index 0=Sun..6=Sat starting index in GOWRI_SEQ for South Indian Gowri Panchangam
const GOWRI_DAY_START = [0, 1, 2, 3, 4, 5, 6];
const GOWRI_NIGHT_START = [4, 5, 6, 0, 1, 2, 3];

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

  // Choghadiya, Gowri Panchangam & 24-Hour Planetary Hora
  const choghadiyas: ChoghadiyaSlot[] = [];
  const gowriPanchangam: GowriSlot[] = [];
  const horas: HoraSlot[] = [];

  if (sunriseDate && sunsetDate) {
    const dayMs = sunsetDate.getTime() - sunriseDate.getTime();
    const daySlot = dayMs / 8;
    const dStart = DAY_CHOGHADIYA_START[weekdayIndex];
    for (let i = 0; i < 8; i++) {
      const name = CHOGHADIYA_DAY_SEQ[(dStart + i) % 7];
      const slotStart = formatLocalTime(new Date(sunriseDate.getTime() + i * daySlot), timezoneOffsetMinutes) || '';
      const slotEnd = formatLocalTime(new Date(sunriseDate.getTime() + (i + 1) * daySlot), timezoneOffsetMinutes) || '';
      choghadiyas.push({
        period: 'Day',
        name,
        quality: CHOGHADIYA_QUALITY[name],
        startTime: slotStart,
        endTime: slotEnd,
      });

      const gName = GOWRI_SEQ[(GOWRI_DAY_START[weekdayIndex] + i) % 8];
      gowriPanchangam.push({
        period: 'Day',
        name: gName,
        meaning: GOWRI_META[gName].meaning,
        quality: GOWRI_META[gName].quality,
        startTime: slotStart,
        endTime: slotEnd,
      });
    }

    const nextSr = nextSunriseDate || new Date(sunriseDate.getTime() + 24 * 3600 * 1000);
    const nightMs = nextSr.getTime() - sunsetDate.getTime();
    const nightSlot = nightMs / 8;
    const nStart = NIGHT_CHOGHADIYA_START[weekdayIndex];
    for (let i = 0; i < 8; i++) {
      const name = CHOGHADIYA_NIGHT_SEQ[(nStart + i) % 7];
      const slotStart = formatLocalTime(new Date(sunsetDate.getTime() + i * nightSlot), timezoneOffsetMinutes) || '';
      const slotEnd = formatLocalTime(new Date(sunsetDate.getTime() + (i + 1) * nightSlot), timezoneOffsetMinutes) || '';
      choghadiyas.push({
        period: 'Night',
        name,
        quality: CHOGHADIYA_QUALITY[name],
        startTime: slotStart,
        endTime: slotEnd,
      });

      const gName = GOWRI_SEQ[(GOWRI_NIGHT_START[weekdayIndex] + i) % 8];
      gowriPanchangam.push({
        period: 'Night',
        name: gName,
        meaning: GOWRI_META[gName].meaning,
        quality: GOWRI_META[gName].quality,
        startTime: slotStart,
        endTime: slotEnd,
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
    gowriPanchangam,
    horas,
  };
}

/**
 * 30-Day Personalized Good Time / Shubha Muhurta Finder (Drik Panchang + Natal Tara/Chandrabala
 * + Vishti Bhadra / Dagdha Rashi / Ashtama Chandra exclusion + exact sunrise-based power windows).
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
    business: [0, 3, 6, 7, 11, 12, 14, 16, 21, 22, 26],
    job_interview: [0, 3, 6, 7, 10, 11, 12, 14, 16, 21, 26],
    contract_signing: [3, 6, 7, 11, 12, 14, 16, 20, 21, 26],
    investment: [3, 6, 7, 11, 12, 14, 16, 21, 22, 26],
    marriage: [3, 4, 11, 12, 14, 16, 18, 20, 21, 25, 26],
    griha_pravesh: [3, 4, 7, 11, 12, 16, 20, 21, 22, 25, 26],
    property_purchase: [3, 4, 7, 11, 15, 16, 20, 22, 24, 25],
    vehicle: [0, 3, 4, 6, 7, 12, 14, 21, 22, 26],
    travel: [0, 4, 6, 7, 12, 14, 16, 21, 22, 26],
    study_exam: [0, 4, 6, 7, 12, 13, 14, 16, 21, 26],
    medical_care: [0, 3, 4, 6, 7, 12, 14, 16, 21, 23, 26],
    new_project: [0, 3, 6, 7, 11, 12, 14, 16, 21, 22, 26],
  };

  // Classic Dagdha Rashi (Burn signs per lunar Tithi mod 15)
  const DAGDHA_SIGNS: Record<number, number[]> = {
    1: [6, 9],   // Libra, Capricorn
    2: [8, 11],  // Sagittarius, Pisces
    3: [6, 9],
    4: [1, 10],  // Taurus, Aquarius
    5: [2, 5],   // Gemini, Virgo
    6: [0, 4],   // Aries, Leo
    7: [3, 8],   // Cancer, Sagittarius
    8: [2, 5],
    9: [4, 7],   // Leo, Scorpio
    10: [4, 7],
    11: [8, 11],
    12: [6, 9],
    13: [1, 4],
    14: [2, 5, 8, 11],
  };

  const TARA_LABELS = [
    'Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyak', 'Sadhaka', 'Naidhana', 'Mitra', 'Parama Mitra',
  ];
  const GOOD_TARAS = new Set([2, 4, 6, 8, 9]);
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const RAHU_SEG = [7, 1, 6, 4, 5, 3, 2]; // 0=Sun..6=Sat out of 8 daytime segments

  for (let d = 0; d < daysToScan; d++) {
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

    const diffSunMoon = norm360(moonSid - sunSid);
    const tithiIdx = Math.floor(diffSunMoon / 12) + 1; // 1..30
    const karanaHalfIdx = Math.floor(diffSunMoon / 6) + 1; // 1..60
    const isVishtiBhadra = [8, 15, 22, 29, 36, 43, 50, 57].includes(karanaHalfIdx);
    const nakIdx = Math.min(26, Math.floor(moonSid / (360 / 27)));
    const moonSign = Math.floor(moonSid / 30);
    const weekday = new Date(testUtc.getTime() + offset * 60000).getUTCDay();

    // Exclude Rikta Tithis (4,9,14,19,24,29), Amavasya (30), & Ashtama Chandra (8th Moon)
    const mod15 = ((tithiIdx - 1) % 15) + 1;
    const isRiktaOrAmavasya = [4, 9, 14].includes(mod15) || tithiIdx === 30;
    const moonHouse = ((moonSign - birthMoonSign + 12) % 12) + 1;
    if (isRiktaOrAmavasya || moonHouse === 8) continue;

    const isDagdha = (DAGDHA_SIGNS[mod15] ?? []).includes(moonSign);
    if (isVishtiBhadra && purpose !== 'medical_care') continue;

    const tara1 = (((nakIdx - birthNak + 27) % 27) % 9) + 1;
    const chandraOk = [1, 3, 6, 7, 10, 11].includes(moonHouse);

    let score = 50;
    const reasons: string[] = [];
    if (PURPOSE_NAKS[purpose].includes(nakIdx)) {
      score += 22;
      reasons.push(`${NAKSHATRAS[nakIdx].name} fits ${purpose.replace('_', ' ')}`);
    }
    if (GOOD_TARAS.has(tara1)) {
      score += 18;
      reasons.push(`Tara Bala: ${TARA_LABELS[tara1 - 1]}`);
    } else {
      score -= 10;
    }
    if (chandraOk) {
      score += 12;
      reasons.push(`Moon H${moonHouse} from natal Moon`);
    }
    if ([1, 3, 4, 5].includes(weekday)) {
      score += 6;
      reasons.push(`Benefic day (${WEEKDAYS[weekday]})`);
    }
    if (isDagdha) {
      score -= 12;
      reasons.push('Mild Dagdha sign caution');
    }

    if (score >= 70) {
      // Compute exact sunrise-based Abhijit / Choghadiya & Rahu Kalam for this date & place
      const { sunriseDate: sunrise, sunsetDate: sunset } = getSunMoonRiseSet(
        testUtc,
        natalChart.input.latitude,
        natalChart.input.longitude,
        offset
      );
      let bestWindow = '11:45 – 12:35 (Midday)';
      let avoidWindow = '12:00 – 13:30';
      if (sunrise && sunset) {
        const dayLen = sunset.getTime() - sunrise.getTime();
        const midMs = sunrise.getTime() + dayLen / 2;
        const abhStart = new Date(midMs - 24 * 60000);
        const abhEnd = new Date(midMs + 24 * 60000);

        // Also locate Amrit / Shubh daytime Choghadiya slot
        const seg8 = dayLen / 8;
        const startSlotIdx = DAY_CHOGHADIYA_START[weekday];
        let goodChogStart: Date | null = null;
        let goodChogEnd: Date | null = null;
        let goodChogName = '';
        for (let i = 0; i < 8; i++) {
          const cname = CHOGHADIYA_DAY_SEQ[(startSlotIdx + i) % 7];
          if (cname === 'Amrit' || cname === 'Shubh') {
            goodChogStart = new Date(sunrise.getTime() + i * seg8);
            goodChogEnd = new Date(sunrise.getTime() + (i + 1) * seg8);
            goodChogName = cname;
            break;
          }
        }
        const abhStr = `${formatLocalTime(abhStart, offset)} – ${formatLocalTime(abhEnd, offset)} (Abhijit)`;
        bestWindow = goodChogStart
          ? `${abhStr} / ${formatLocalTime(goodChogStart, offset)} – ${formatLocalTime(goodChogEnd, offset)} (${goodChogName})`
          : abhStr;

        const rSeg = RAHU_SEG[weekday];
        const rkS = new Date(sunrise.getTime() + rSeg * seg8);
        const rkE = new Date(sunrise.getTime() + (rSeg + 1) * seg8);
        avoidWindow = `${formatLocalTime(rkS, offset)} – ${formatLocalTime(rkE, offset)} (Rahu Kalam)`;
      }

      const pad = (n: number) => String(n).padStart(2, '0');
      const dateStr = `${ld.getUTCFullYear()}-${pad(ld.getUTCMonth() + 1)}-${pad(ld.getUTCDate())}`;
      results.push({
        date: dateStr,
        weekday: WEEKDAYS[weekday],
        tithi: `${tithiIdx <= 15 ? 'Shukla' : 'Krishna'} ${mod15 === 15 ? 'Purnima' : `Day ${mod15}`}`,
        nakshatra: NAKSHATRAS[nakIdx].name,
        taraBala: TARA_LABELS[tara1 - 1],
        score: Math.min(99, score),
        bestWindow,
        avoidWindow,
        reasons,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 8);
}

/**
 * Computes South Indian Pancha Pakshi Shastra 5-Bird daily Yamas (Rule / Eat / Walk / Sleep / Die).
 */
export function computePanchaPakshiDay(
  natalChart: KundaliChart,
  dateUtc: Date = new Date()
): PanchaPakshiDayResult {
  const BIRDS: PakshiBird[] = ['Vulture', 'Owl', 'Crow', 'Cock', 'Peacock'];
  const birthNak = natalChart.planets.Moon.nakshatraIndex; // 0..26
  const birthPaksha = natalChart.panchang.tithi.paksha;

  // Classic Nakshatra -> Bird mapping (Shukla vs Krishna order)
  const nakGroup =
    birthNak <= 4 ? 0 : birthNak <= 10 ? 1 : birthNak <= 15 ? 2 : birthNak <= 20 ? 3 : 4;
  const birdIdx = birthPaksha === 'Shukla' ? nakGroup : 4 - nakGroup;
  const birthBird = BIRDS[birdIdx];

  const offset = natalChart.input.timezoneOffsetMinutes;
  const ayaType = natalChart.input.ayanamsha ?? 'lahiri';
  const t = Astronomy.MakeTime(dateUtc);
  const aya = getAyanamsha(t, ayaType).value;
  const sunSid = norm360(Astronomy.SunPosition(t).elon - aya);
  const moonSid = norm360(Astronomy.EclipticGeoMoon(t).lon - aya);
  const tithiIdx = Math.floor(norm360(moonSid - sunSid) / 12) + 1;
  const dayPaksha: 'Shukla' | 'Krishna' = tithiIdx <= 15 ? 'Shukla' : 'Krishna';

  const SHUKLA_SEQ: PakshiActivity[] = ['Rule', 'Eat', 'Walk', 'Sleep', 'Die'];
  const KRISHNA_SEQ: PakshiActivity[] = ['Eat', 'Walk', 'Rule', 'Die', 'Sleep'];
  const baseSeq = dayPaksha === 'Shukla' ? SHUKLA_SEQ : KRISHNA_SEQ;

  const weekday = new Date(dateUtc.getTime() + offset * 60000).getUTCDay();
  const yamaShift = (weekday + birdIdx) % 5;

  const { sunriseDate: sunrise, sunsetDate: sunset } = getSunMoonRiseSet(
    dateUtc,
    natalChart.input.latitude,
    natalChart.input.longitude,
    offset
  );
  const localDay = new Date(dateUtc.getTime() + offset * 60000);
  const baseRiseMs = sunrise
    ? sunrise.getTime()
    : Date.UTC(localDay.getUTCFullYear(), localDay.getUTCMonth(), localDay.getUTCDate(), 6, 0, 0) -
      offset * 60000;
  const baseSetMs = sunset ? sunset.getTime() : baseRiseMs + 12 * 3600000;
  const dayYamaMs = (baseSetMs - baseRiseMs) / 5;
  const nightYamaMs = (24 * 3600000 - (baseSetMs - baseRiseMs)) / 5;

  const metaByAct: Record<
    PakshiActivity,
    { quality: PanchaPakshiSlot['quality']; guidance: string }
  > = {
    Rule: { quality: 'Best', guidance: 'Peak strength — initiate bold asks, pitches, and key decisions.' },
    Eat: { quality: 'Good', guidance: 'Supportive flow — good for negotiations, meetings, and learning.' },
    Walk: { quality: 'Neutral', guidance: 'Active movement — steady execution, travel, and networking.' },
    Sleep: { quality: 'Quiet', guidance: 'Low outer push — focus on planning, rest, and internal work.' },
    Die: { quality: 'Caution', guidance: 'Pause risky commitments or heated confrontations during this slot.' },
  };

  const slots: PanchaPakshiSlot[] = [];
  for (let y = 0; y < 5; y++) {
    const act = baseSeq[(y + yamaShift) % 5];
    const startMs = baseRiseMs + y * dayYamaMs;
    const endMs = startMs + dayYamaMs;
    slots.push({
      yamas: y + 1,
      period: 'Day',
      startTime: formatLocalTime(new Date(startMs), offset) || '',
      endTime: formatLocalTime(new Date(endMs), offset) || '',
      activity: act,
      quality: metaByAct[act].quality,
      guidance: metaByAct[act].guidance,
    });
  }
  for (let y = 0; y < 5; y++) {
    const act = baseSeq[(y + yamaShift + 2) % 5];
    const startMs = baseSetMs + y * nightYamaMs;
    const endMs = startMs + nightYamaMs;
    slots.push({
      yamas: y + 1,
      period: 'Night',
      startTime: formatLocalTime(new Date(startMs), offset) || '',
      endTime: formatLocalTime(new Date(endMs), offset) || '',
      activity: act,
      quality: metaByAct[act].quality,
      guidance: metaByAct[act].guidance,
    });
  }

  return { birthBird, birthPaksha, dayPaksha, slots };
}
