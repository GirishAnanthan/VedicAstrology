import * as Astronomy from 'astronomy-engine';
import type { BirthInput, KundaliChart, PlanetId } from './types';
import { ALL_PLANETS, SIGNS, VIMSHOTTARI_ORDER, VIMSHOTTARI_YEARS } from './constants';
import { buildKundaliChart } from './chartBuilder';
import { formatLocalTime, getAyanamsha, norm360, shortestAngleDiff } from './ephemeris';
import { NAKSHATRAS } from './constants';

export interface MuddaDashaPeriod {
  planet: PlanetId;
  startDate: string;
  endDate: string;
  days: number;
  isCurrent: boolean;
}

export interface TajikaSaham {
  name: string;
  sanskrit: string;
  signName: string;
  degreeInSign: number;
  houseInVarsha: number;
  meaning: string;
}

export interface TajikaYogaItem {
  name: string;
  planets: [PlanetId, PlanetId];
  interpretation: string;
}

export interface VarshaphalaResult {
  targetYear: number;
  ageAtReturn: number;
  solarReturnDate: string;
  solarReturnTime: string;
  varshaChart: KundaliChart;
  muntha: {
    signIndex: number;
    signName: string;
    houseInVarsha: number;
    lord: PlanetId;
    interpretation: string;
  };
  varshesha: {
    planet: PlanetId;
    reason: string;
    outlook: string;
  };
  muddaDashas: MuddaDashaPeriod[];
  sahams: TajikaSaham[];
  tajikaYogas: TajikaYogaItem[];
  annualSummary: string;
}

const TAJIKA_ORBS: Record<PlanetId, number> = {
  Sun: 15,
  Moon: 12,
  Mars: 8,
  Mercury: 7,
  Jupiter: 9,
  Venus: 7,
  Saturn: 9,
  Rahu: 8,
  Ketu: 8,
};

/**
 * Finds the exact UTC Date of the annual Solar Return (Varshaphala) in targetYear.
 */
export function findSolarReturnUTC(
  natalSunSidereal: number,
  birthDateStr: string,
  targetYear: number,
  ayanamshaType: BirthInput['ayanamsha'] = 'lahiri'
): Date {
  const [, bm, bd] = birthDateStr.split('-').map(Number);
  let t = Astronomy.MakeTime(new Date(Date.UTC(targetYear, (bm || 1) - 1, bd || 1, 12, 0, 0)));

  // Secant/Newton refinement (Sun moves ~0.9856 deg/day)
  for (let i = 0; i < 8; i++) {
    const sunTrop = Astronomy.SunPosition(t).elon;
    const aya = getAyanamsha(t, ayanamshaType).value;
    const curSid = norm360(sunTrop - aya);
    const diff = shortestAngleDiff(natalSunSidereal, curSid);
    if (Math.abs(diff) < 1e-5) break;
    t = t.AddDays(diff / 0.985647);
  }
  return t.date;
}

export function computeVarshaphala(
  natalChart: KundaliChart,
  targetYear: number,
  referenceDate: Date = new Date()
): VarshaphalaResult {
  const birthYear = Number(natalChart.input.date.split('-')[0]) || 2000;
  const yearsElapsed = Math.max(0, targetYear - birthYear);
  const ayaType = natalChart.input.ayanamsha ?? 'lahiri';

  const returnUtc = findSolarReturnUTC(
    natalChart.planets.Sun.siderealLongitude,
    natalChart.input.date,
    targetYear,
    ayaType
  );

  const offset = natalChart.input.timezoneOffsetMinutes;
  const localMs = returnUtc.getTime() + offset * 60 * 1000;
  const localD = new Date(localMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  const srDate = `${localD.getUTCFullYear()}-${pad(localD.getUTCMonth() + 1)}-${pad(localD.getUTCDate())}`;
  const srTime = `${pad(localD.getUTCHours())}:${pad(localD.getUTCMinutes())}:${pad(localD.getUTCSeconds())}`;

  const varshaInput: BirthInput = {
    ...natalChart.input,
    id: `varsha-${targetYear}`,
    name: `${natalChart.input.name} (Varsha ${targetYear})`,
    date: srDate,
    time: srTime,
  };
  const varshaChart = buildKundaliChart(varshaInput, referenceDate);

  // 1. Muntha (progresses 1 sign/year from natal Lagna)
  const munthaSign = (natalChart.ascendant.signIndex + yearsElapsed) % 12;
  const munthaHouse = ((munthaSign - varshaChart.ascendant.signIndex + 12) % 12) + 1;
  const munthaLord = SIGNS[munthaSign].lord;

  let munthaInterp = '';
  if ([9, 10, 11].includes(munthaHouse)) {
    munthaInterp = `Muntha in House ${munthaHouse} (${SIGNS[munthaSign].name}) strongly favors career breakthroughs, gains, recognition, and fortunate expansion this year.`;
  } else if ([1, 2, 3, 4, 5].includes(munthaHouse)) {
    munthaInterp = `Muntha in House ${munthaHouse} (${SIGNS[munthaSign].name}) brings steady growth in personal confidence, family comfort, creativity, and self-initiative.`;
  } else if (munthaHouse === 7) {
    munthaInterp = `Muntha in the 7th house spotlights partnerships, marriage agreements, and public collaborations; diplomacy brings success.`;
  } else {
    munthaInterp = `Muntha in House ${munthaHouse} (${SIGNS[munthaSign].name}) asks for careful health pacing, measured spending, and thoughtful transitions rather than rushing.`;
  }

  // 2. Varshesha (Year Lord from Pancha-Adhikari)
  const isDayBirth = varshaChart.planets.Sun.houseWholeSign >= 7 && varshaChart.planets.Sun.houseWholeSign <= 12;
  const triRashiSign = varshaChart.ascendant.signIndex;
  const triRashiLord: PlanetId =
    triRashiSign === 0 || triRashiSign === 4 || triRashiSign === 8
      ? isDayBirth
        ? 'Sun'
        : 'Jupiter'
      : triRashiSign === 1 || triRashiSign === 5 || triRashiSign === 9
        ? isDayBirth
          ? 'Venus'
          : 'Moon'
        : triRashiSign === 2 || triRashiSign === 6 || triRashiSign === 10
          ? isDayBirth
            ? 'Saturn'
            : 'Mercury'
          : isDayBirth
            ? 'Venus'
            : 'Mars';

  const candidates: Array<{ planet: PlanetId; role: string }> = [
    { planet: munthaLord, role: 'Muntha Lord' },
    { planet: varshaChart.ascendant.lord, role: 'Varsha Lagna Lord' },
    { planet: natalChart.ascendant.lord, role: 'Natal Lagna Lord' },
    { planet: triRashiLord, role: 'Tri-Rashi Pati' },
    { planet: isDayBirth ? 'Sun' : 'Moon', role: 'Din-Ratri Pati' },
  ];

  // Score by dignity + Varsha aspect to Varsha Lagna
  const scoreLord = (p: PlanetId): number => {
    const pos = varshaChart.planets[p];
    let s = 0;
    if (pos.dignity === 'Exalted') s += 20;
    else if (pos.dignity === 'Moolatrikona' || pos.dignity === 'Own Sign') s += 16;
    else if (pos.dignity === 'Great Friend' || pos.dignity === 'Friend') s += 11;
    else if (pos.dignity === 'Neutral') s += 7;
    else s += 3;
    if (pos.aspectsHouses.includes(1) || pos.houseWholeSign === 1) s += 10;
    if ([1, 4, 5, 7, 9, 10, 11].includes(pos.houseWholeSign)) s += 6;
    return s;
  };

  let best = candidates[0];
  let bestScore = -1;
  for (const c of candidates) {
    const sc = scoreLord(c.planet);
    if (sc > bestScore) {
      bestScore = sc;
      best = c;
    }
  }
  const vLordPos = varshaChart.planets[best.planet];
  const varsheshaOutlook =
    `${best.planet} serves as Varshesha (Year Lord, via ${best.role}), sitting ${vLordPos.dignity.toLowerCase()} in House ${vLordPos.houseWholeSign}. ` +
    `Its strength sets a ${bestScore >= 20 ? 'very supportive' : bestScore >= 13 ? 'steady and productive' : 'cautious, effort-driven'} tone for ${targetYear}.`;

  // 3. Mudda Dasha (365.2425 days compressed Vimshottari from Varsha Moon Nakshatra)
  const moonLon = varshaChart.planets.Moon.siderealLongitude;
  const nakSpan = 360 / 27;
  const nakIdx = Math.min(26, Math.floor(moonLon / nakSpan));
  const birthLord = NAKSHATRAS[nakIdx].lord;
  const startIdx = VIMSHOTTARI_ORDER.indexOf(birthLord);
  const yearDays = 365.2425;
  const nowMs = referenceDate.getTime();
  let cursorMs = returnUtc.getTime();

  const muddaDashas: MuddaDashaPeriod[] = [];
  for (let i = 0; i < 9; i++) {
    const p = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const days = (VIMSHOTTARI_YEARS[p] / 120) * yearDays;
    const endMs = cursorMs + days * 86400 * 1000;
    muddaDashas.push({
      planet: p,
      startDate: formatLocalTime(new Date(cursorMs), offset)
        ? new Date(cursorMs + offset * 60000).toISOString().slice(0, 10)
        : new Date(cursorMs).toISOString().slice(0, 10),
      endDate: new Date(endMs + offset * 60000).toISOString().slice(0, 10),
      days: Number(days.toFixed(1)),
      isCurrent: nowMs >= cursorMs && nowMs < endMs,
    });
    cursorMs = endMs;
  }

  // 4. Key Tajika Sahams (Arabic/Tajika Sensitive Points)
  const lag = varshaChart.ascendant.siderealLongitude;
  const sLon = varshaChart.planets.Sun.siderealLongitude;
  const mLon = varshaChart.planets.Moon.siderealLongitude;
  const vLon = varshaChart.planets.Venus.siderealLongitude;
  const satLon = varshaChart.planets.Saturn.siderealLongitude;
  const jupLon = varshaChart.planets.Jupiter.siderealLongitude;
  const marLon = varshaChart.planets.Mars.siderealLongitude;
  const merLon = varshaChart.planets.Mercury.siderealLongitude;

  const makeSaham = (name: string, sanskrit: string, lon: number, meaning: string): TajikaSaham => {
    const n = norm360(lon);
    const signIndex = Math.floor(n / 30);
    return {
      name,
      sanskrit,
      signName: SIGNS[signIndex].name,
      degreeInSign: n % 30,
      houseInVarsha: ((signIndex - varshaChart.ascendant.signIndex + 12) % 12) + 1,
      meaning,
    };
  };

  const sahams: TajikaSaham[] = [
    makeSaham(
      'Punya Saham',
      'पुण्य सहम',
      isDayBirth ? mLon - sLon + lag : sLon - mLon + lag,
      'Overall fortune, auspicious breakthroughs, and grace during the year.'
    ),
    makeSaham(
      'Karma Saham',
      'कर्म सहम',
      isDayBirth ? marLon - merLon + lag : merLon - marLon + lag,
      'Career milestones, projects, and professional execution.'
    ),
    makeSaham(
      'Dhana Saham',
      'धन सहम',
      varshaChart.bhavas[1].cuspLongitude - varshaChart.planets[varshaChart.bhavas[1].lord].siderealLongitude + lag,
      'Financial growth, income, and asset accumulation.'
    ),
    makeSaham(
      'Vivaha Saham',
      'विवाह सहम',
      vLon - satLon + lag,
      'Marriage, partnership harmony, and romantic commitments.'
    ),
    makeSaham(
      'Vidya Saham',
      'विद्या सहम',
      isDayBirth ? sLon - mLon + lag : mLon - sLon + lag,
      'Learning, certifications, exams, and intellectual breakthroughs.'
    ),
    makeSaham(
      'Rajya Saham',
      'राज्य सहम',
      satLon - sLon + lag,
      'Leadership authority, promotion, and public status.'
    ),
    makeSaham(
      'Yasha Saham',
      'यश सहम',
      jupLon - (isDayBirth ? mLon - sLon + lag : sLon - mLon + lag) + lag,
      'Reputation, appreciation, and social standing.'
    ),
  ];

  // 5. Tajika Yogas (Ithasala / Easarpha among Lagna Lord, Muntha Lord, Varshesha, Moon)
  const tajikaYogas: TajikaYogaItem[] = [];
  const seven = ALL_PLANETS.slice(0, 7) as PlanetId[];
  for (let i = 0; i < seven.length; i++) {
    for (let j = i + 1; j < seven.length; j++) {
      const p1 = varshaChart.planets[seven[i]];
      const p2 = varshaChart.planets[seven[j]];
      const hDiff = ((p2.signIndex - p1.signIndex + 12) % 12) + 1;
      // Tajika aspects: 1, 3, 4, 5, 7, 9, 10, 11
      if (![1, 3, 4, 5, 7, 9, 10, 11].includes(hDiff)) continue;

      const avgOrb = (TAJIKA_ORBS[p1.id] + TAJIKA_ORBS[p2.id]) / 2;
      const degDiff = p2.degreeInSign - p1.degreeInSign;
      if (Math.abs(degDiff) > avgOrb) continue;

      const p1Faster = Math.abs(p1.speed) >= Math.abs(p2.speed);
      const faster = p1Faster ? p1 : p2;
      const slower = p1Faster ? p2 : p1;
      const applying = faster.degreeInSign < slower.degreeInSign;

      if (applying) {
        tajikaYogas.push({
          name: `Ithasala Yoga (${faster.id} → ${slower.id})`,
          planets: [faster.id, slower.id],
          interpretation: `Applying Tajika link between ${faster.id} and ${slower.id}: promises tangible fulfillment of matters linked to Houses ${faster.houseWholeSign} and ${slower.houseWholeSign} this year.`,
        });
      } else {
        tajikaYogas.push({
          name: `Easarpha Yoga (${faster.id} ← ${slower.id})`,
          planets: [faster.id, slower.id],
          interpretation: `Separating link between ${faster.id} and ${slower.id}: indicates past momentum winding down or results requiring fresh effort to renew.`,
        });
      }
    }
  }

  const annualSummary =
    `For solar year ${targetYear} (age ${yearsElapsed}), your Solar Return begins on ${srDate} at ${srTime}. ` +
    `Varsha Lagna rises in ${varshaChart.ascendant.signName}, Muntha sits in House ${munthaHouse} (${SIGNS[munthaSign].name}), and ${best.planet} rules the year as Varshesha. ` +
    `${munthaInterp}`;

  return {
    targetYear,
    ageAtReturn: yearsElapsed,
    solarReturnDate: srDate,
    solarReturnTime: srTime,
    varshaChart,
    muntha: {
      signIndex: munthaSign,
      signName: SIGNS[munthaSign].name,
      houseInVarsha: munthaHouse,
      lord: munthaLord,
      interpretation: munthaInterp,
    },
    varshesha: {
      planet: best.planet,
      reason: `${best.role} (highest annual strength score)`,
      outlook: varsheshaOutlook,
    },
    muddaDashas,
    sahams,
    tajikaYogas: tajikaYogas.slice(0, 8),
    annualSummary,
  };
}
