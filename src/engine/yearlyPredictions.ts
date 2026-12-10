import * as Astronomy from 'astronomy-engine';
import type { DashaNode, KundaliChart, PlanetId, SevenPlanetId } from './types';
import { PLANET_META, SIGNS } from './constants';
import { getAllRawBodies, getAyanamsha, norm360, shortestAngleDiff } from './ephemeris';
import { BHAVA_METADATA, PLANET_REMEDIES } from '../knowledge/interpretations';
import {
  checkGocharVedha,
  computeDoubleTransitHouses,
  computeTransitKakshya,
} from './accuracyModifiers';
import { computeVarshaphala } from './varshaphala';

export interface YearlyAstronomicalAlert {
  planet: PlanetId;
  kind: 'Retrograde (Vakri)' | 'Combustion (Tara Asta)';
  plainKind?: string;
  startDate: string;
  endDate: string;
  advice: string;
  scholarNote?: string;
}

export interface YearlyCategoryScore {
  id: 'career' | 'finance' | 'love' | 'health' | 'education';
  title: string;
  score: number; // 0..100
  stars: number; // 1..5
  verdict: 'Excellent' | 'Favorable' | 'Balanced' | 'Needs Care';
  headline: string;
  detailedReading: string;
  tips: string[];
}

export interface YearlyTransitSpan {
  signIndex: number;
  signName: string;
  houseFromLagna: number;
  houseFromMoon: number;
  startDate: string;
  endDate: string;
  savBindus: number;
  bavBindus?: number;
  isFavorableFromMoon: boolean;
}

export interface YearlyMajorTransit {
  planet: PlanetId;
  plainTheme?: string;
  spans: YearlyTransitSpan[];
  headline: string;
  plainHeadline?: string;
  reading: string;
  remedyNote: string;
  scholarNote?: string;
}

export interface YearlyQuarterlyOutlook {
  quarter: 'Q1 (Jan – Mar)' | 'Q2 (Apr – Jun)' | 'Q3 (Jul – Sep)' | 'Q4 (Oct – Dec)';
  score: number;
  theme: string;
  summary: string;
  bestFor: string;
}

export interface YearlyMonthForecast {
  month: number; // 1..12
  monthName: string;
  shortName: string;
  score: number; // 0..100
  rating: 'Peak Month' | 'Favorable' | 'Balanced' | 'Mindful';
  activeMD: PlanetId;
  activeAD: PlanetId;
  activePD: PlanetId;
  sunHouseLagna: number;
  marsHouseLagna: number;
  venusHouseLagna: number;
  jupiterHouseMoon: number;
  saturnHouseMoon: number;
  vedhaNotes?: string[];
  jupKakshya?: string;
  focusArea: string;
  summary: string;
  scholarNote?: string;
}

export interface YearlyHoroscopeReport {
  targetYear: number;
  overallScore: number;
  overallVerdict:
    | 'Golden Growth Year'
    | 'Progressive & Supportive'
    | 'Mixed — Effort & Strategy'
    | 'Karmic Restructuring';
  executiveSummary: string;
  activeDashaWindows: Array<{
    label: string;
    plainLabel?: string;
    startDate: string;
    endDate: string;
    focus: string;
    scholarNote?: string;
  }>;
  categories: YearlyCategoryScore[];
  majorTransits: YearlyMajorTransit[];
  quarters: YearlyQuarterlyOutlook[];
  months: YearlyMonthForecast[];
  doubleTransitHouses: number[];
  astronomicalAlerts: YearlyAstronomicalAlert[];
  varshaphalaFusion?: {
    varshesha: PlanetId;
    munthaSign: string;
    munthaHouse: number;
    scoreDelta: number;
    summary: string;
  };
  multiDashaConfluence?: {
    activeYogini: string;
    activeCharaSign: string;
    summary: string;
  };
  peakMonths: string[];
  cautionMonths: string[];
  annualRemedies: Array<{ planet: PlanetId; reason: string; action: string; mantra: string }>;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const GOCHAR_FAVORABLE_SET: Record<PlanetId, Set<number>> = {
  Sun: new Set([3, 6, 10, 11]),
  Moon: new Set([1, 3, 6, 7, 10, 11]),
  Mars: new Set([3, 6, 11]),
  Mercury: new Set([2, 4, 6, 8, 10, 11]),
  Jupiter: new Set([2, 5, 7, 9, 11]),
  Venus: new Set([1, 2, 3, 4, 5, 8, 9, 11, 12]),
  Saturn: new Set([3, 6, 11]),
  Rahu: new Set([3, 6, 11]),
  Ketu: new Set([3, 6, 11]),
};

function fmtISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getSiderealSign(planetLon: number, ayanamsha: number): number {
  return Math.floor(norm360(planetLon - ayanamsha) / 30) % 12;
}

function houseFrom(signIdx: number, baseSignIdx: number): number {
  return ((signIdx - baseSignIdx + 12) % 12) + 1;
}

function areaText(house: number): string {
  const PLAIN_HOUSE_AREAS: Record<number, string> = {
    1: 'personal energy, health, and confidence',
    2: 'money, savings, and family life',
    3: 'communication, skills, and short trips',
    4: 'home, emotional peace, and property',
    5: 'creativity, love, children, and learning',
    6: 'daily work routine, wellness habits, and problem-solving',
    7: 'marriage, close partnerships, and collaborations',
    8: 'deep personal growth, shared finances, and resilience',
    9: 'good fortune, mentors, higher study, and long journeys',
    10: 'career, public reputation, and achievements',
    11: 'income growth, friendships, and fulfilling goals',
    12: 'rest, quiet planning, travel abroad, and inner peace',
  };
  return PLAIN_HOUSE_AREAS[house] ?? (BHAVA_METADATA[house]?.themes.slice(0, 2).join(' and ').toLowerCase() || `area ${house}`);
}

const PLAIN_PLANET_THEME: Record<PlanetId, string> = {
  Sun: 'confidence, leadership, and vitality',
  Moon: 'emotional calm, home, and intuition',
  Mars: 'energy, courage, and taking action',
  Mercury: 'communication, smart planning, and learning',
  Jupiter: 'growth, wisdom, mentors, and good fortune',
  Venus: 'relationships, harmony, and financial comfort',
  Saturn: 'patience, discipline, and lasting results',
  Rahu: 'ambition, bold changes, and new horizons',
  Ketu: 'reflection, inner clarity, and letting go',
};

function plainPlanetTheme(p: PlanetId): string {
  return PLAIN_PLANET_THEME[p] ?? 'steady personal growth';
}

function fmtReadableSpan(startISO: string, endISO: string): string {
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return iso;
    return `${MONTH_NAMES[m - 1].slice(0, 3)} ${d}`;
  };
  return `${fmt(startISO)} – ${fmt(endISO)}`;
}

function getDashaAtDate(dashas: DashaNode[], ms: number): {
  md: PlanetId;
  ad: PlanetId;
  pd: PlanetId;
} {
  if (dashas.length === 0) return { md: 'Sun', ad: 'Sun', pd: 'Sun' };
  const firstStart = dashas[0].startDate.getTime();
  const lastEnd = dashas[dashas.length - 1].endDate.getTime();
  const totalSpan = lastEnd - firstStart;
  let t = ms;
  if (totalSpan > 0 && (t < firstStart || t >= lastEnd)) {
    const mod = ((t - firstStart) % totalSpan + totalSpan) % totalSpan;
    t = firstStart + mod;
  }
  const mdNode = dashas.find((d) => t >= d.startDate.getTime() && t < d.endDate.getTime()) ?? dashas[0];
  const adNode =
    mdNode.children?.find((a) => t >= a.startDate.getTime() && t < a.endDate.getTime()) ??
    mdNode.children?.[0];
  const pdNode =
    adNode?.children?.find((p) => t >= p.startDate.getTime() && t < p.endDate.getTime()) ??
    adNode?.children?.[0];

  return {
    md: mdNode.planet,
    ad: adNode?.planet ?? mdNode.planet,
    pd: pdNode?.planet ?? adNode?.planet ?? mdNode.planet,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function computeTransitSpansForYear(
  natalChart: KundaliChart,
  targetYear: number,
  planet: PlanetId
): YearlyTransitSpan[] {
  const ayaType = natalChart.input.ayanamsha ?? 'lahiri';
  const useTrue = natalChart.input.useTrueNode ?? true;
  const lagnaSign = natalChart.ascendant.signIndex;
  const moonSign = natalChart.planets.Moon.signIndex;

  const yearStart = new Date(Date.UTC(targetYear, 0, 1, 6, 0, 0));
  const yearEnd = new Date(Date.UTC(targetYear, 11, 31, 6, 0, 0));
  const spans: YearlyTransitSpan[] = [];

  const getSignAt = (d: Date): number => {
    const astroTime = Astronomy.MakeTime(d);
    const { value: aya } = getAyanamsha(astroTime, ayaType);
    const raw = getAllRawBodies(astroTime, useTrue);
    return getSiderealSign(raw[planet].tropicalLongitude, aya);
  };

  let curSign = getSignAt(yearStart);
  let curStart = yearStart;

  const totalDays = Math.round((yearEnd.getTime() - yearStart.getTime()) / 86400000);
  for (let dayOffset = 4; dayOffset <= totalDays; dayOffset += 4) {
    const sampleDate = new Date(yearStart.getTime() + dayOffset * 86400000);
    const s = getSignAt(sampleDate);
    if (s !== curSign) {
      // Binary refine to ~1 day boundary
      let lo = Math.max(0, dayOffset - 4);
      let hi = dayOffset;
      while (lo + 1 < hi) {
        const mid = Math.floor((lo + hi) / 2);
        const mDate = new Date(yearStart.getTime() + mid * 86400000);
        if (getSignAt(mDate) === curSign) lo = mid;
        else hi = mid;
      }
      const changeDate = new Date(yearStart.getTime() + hi * 86400000);
      const prevEnd = new Date(yearStart.getTime() + lo * 86400000);
      const hLagna = houseFrom(curSign, lagnaSign);
      const hMoon = houseFrom(curSign, moonSign);
      const bavMap = natalChart.ashtakavarga.bhinna[planet as SevenPlanetId];
      spans.push({
        signIndex: curSign,
        signName: SIGNS[curSign].name,
        houseFromLagna: hLagna,
        houseFromMoon: hMoon,
        startDate: fmtISO(curStart),
        endDate: fmtISO(prevEnd),
        savBindus: natalChart.ashtakavarga.sarva[curSign],
        bavBindus: bavMap ? bavMap[curSign] : undefined,
        isFavorableFromMoon: GOCHAR_FAVORABLE_SET[planet].has(hMoon),
      });
      curSign = s;
      curStart = changeDate;
    }
  }

  const hLagna = houseFrom(curSign, lagnaSign);
  const hMoon = houseFrom(curSign, moonSign);
  const bavMapTail = natalChart.ashtakavarga.bhinna[planet as SevenPlanetId];
  spans.push({
    signIndex: curSign,
    signName: SIGNS[curSign].name,
    houseFromLagna: hLagna,
    houseFromMoon: hMoon,
    startDate: fmtISO(curStart),
    endDate: fmtISO(yearEnd),
    savBindus: natalChart.ashtakavarga.sarva[curSign],
    bavBindus: bavMapTail ? bavMapTail[curSign] : undefined,
    isFavorableFromMoon: GOCHAR_FAVORABLE_SET[planet].has(hMoon),
  });

  return spans;
}

export function computeFullYearPredictions(
  natalChart: KundaliChart,
  targetYear: number = new Date().getFullYear()
): YearlyHoroscopeReport {
  const ayaType = natalChart.input.ayanamsha ?? 'lahiri';
  const useTrue = natalChart.input.useTrueNode ?? true;
  const lagnaSign = natalChart.ascendant.signIndex;
  const moonSign = natalChart.planets.Moon.signIndex;

  // 1. Track Major Slow Transits (Jupiter, Saturn, Rahu, Ketu) across the entire calendar year
  const jupSpans = computeTransitSpansForYear(natalChart, targetYear, 'Jupiter');
  const satSpans = computeTransitSpansForYear(natalChart, targetYear, 'Saturn');
  const rahuSpans = computeTransitSpansForYear(natalChart, targetYear, 'Rahu');
  const ketuSpans = computeTransitSpansForYear(natalChart, targetYear, 'Ketu');

  // 2. Collect all active Vimshottari MD / AD intervals intersecting [Jan 1 .. Dec 31] of targetYear
  const jan1Ms = Date.UTC(targetYear, 0, 1, 0, 0, 0);
  const dec31Ms = Date.UTC(targetYear, 11, 31, 23, 59, 59);
  const activeDashaWindows: YearlyHoroscopeReport['activeDashaWindows'] = [];

  for (const md of natalChart.vimshottariDashas) {
    if (md.endDate.getTime() < jan1Ms || md.startDate.getTime() > dec31Ms) continue;
    const ads = md.children || [];
    for (const ad of ads) {
      if (ad.endDate.getTime() < jan1Ms || ad.startDate.getTime() > dec31Ms) continue;
      const adPos = natalChart.planets[ad.planet];
      activeDashaWindows.push({
        label: `${md.planet} Mahadasha / ${ad.planet} Antardasha`,
        plainLabel: `Focus on ${plainPlanetTheme(ad.planet)}`,
        startDate: fmtISO(new Date(Math.max(jan1Ms, ad.startDate.getTime()))),
        endDate: fmtISO(new Date(Math.min(dec31Ms, ad.endDate.getTime()))),
        focus: `This phase highlights ${areaText(adPos.houseWholeSign)}, encouraging ${plainPlanetTheme(ad.planet)}.`,
        scholarNote: `House ${adPos.houseWholeSign} · ${ad.planet} ${adPos.dignity} in ${adPos.signName}`,
      });
    }
  }
  if (activeDashaWindows.length === 0) {
    const midYearDasha = getDashaAtDate(natalChart.vimshottariDashas, Date.UTC(targetYear, 6, 1));
    const adPos = natalChart.planets[midYearDasha.ad];
    activeDashaWindows.push({
      label: `${midYearDasha.md} Mahadasha / ${midYearDasha.ad} Antardasha`,
      plainLabel: `Focus on ${plainPlanetTheme(midYearDasha.ad)}`,
      startDate: `${targetYear}-01-01`,
      endDate: `${targetYear}-12-31`,
      focus: `This phase emphasizes ${areaText(adPos.houseWholeSign)} and ${plainPlanetTheme(midYearDasha.ad)}.`,
      scholarNote: `House ${adPos.houseWholeSign} · ${midYearDasha.ad} ${adPos.dignity}`,
    });
  }

  // 3. Monthly 12-Month Astronomical Gochar & Scoring
  const months: YearlyMonthForecast[] = [];
  for (let m = 1; m <= 12; m++) {
    const midDate = new Date(Date.UTC(targetYear, m - 1, 15, 6, 0, 0));
    const astroTime = Astronomy.MakeTime(midDate);
    const { value: aya } = getAyanamsha(astroTime, ayaType);
    const raw = getAllRawBodies(astroTime, useTrue);

    const sunSign = getSiderealSign(raw.Sun.tropicalLongitude, aya);
    const moonTrSign = getSiderealSign(raw.Moon.tropicalLongitude, aya);
    const marsSign = getSiderealSign(raw.Mars.tropicalLongitude, aya);
    const mercSign = getSiderealSign(raw.Mercury.tropicalLongitude, aya);
    const jupSidLon = norm360(raw.Jupiter.tropicalLongitude - aya);
    const jupSign = Math.floor(jupSidLon / 30) % 12;
    const venSign = getSiderealSign(raw.Venus.tropicalLongitude, aya);
    const satSidLon = norm360(raw.Saturn.tropicalLongitude - aya);
    const satSign = Math.floor(satSidLon / 30) % 12;

    const dasha = getDashaAtDate(natalChart.vimshottariDashas, midDate.getTime());

    const sunHM = houseFrom(sunSign, moonSign);
    const moonHM = houseFrom(moonTrSign, moonSign);
    const marsHM = houseFrom(marsSign, moonSign);
    const mercHM = houseFrom(mercSign, moonSign);
    const jupHM = houseFrom(jupSign, moonSign);
    const venHM = houseFrom(venSign, moonSign);
    const satHM = houseFrom(satSign, moonSign);

    const transitList: Array<{ planet: PlanetId; houseFromMoon: number }> = [
      { planet: 'Sun', houseFromMoon: sunHM },
      { planet: 'Moon', houseFromMoon: moonHM },
      { planet: 'Mars', houseFromMoon: marsHM },
      { planet: 'Mercury', houseFromMoon: mercHM },
      { planet: 'Jupiter', houseFromMoon: jupHM },
      { planet: 'Venus', houseFromMoon: venHM },
      { planet: 'Saturn', houseFromMoon: satHM },
    ];
    const jupVedha = checkGocharVedha('Jupiter', jupHM, transitList);
    const satVedha = checkGocharVedha('Saturn', satHM, transitList);
    const sunVedha = checkGocharVedha('Sun', sunHM, transitList);
    const vedhaNotes: string[] = [];
    if (jupVedha) vedhaNotes.push(`Jupiter Vedha by ${jupVedha}`);
    if (satVedha) vedhaNotes.push(`Saturn Vedha by ${satVedha}`);
    if (sunVedha) vedhaNotes.push(`Sun Vedha by ${sunVedha}`);

    const jupKakshyaInfo = computeTransitKakshya(natalChart, 'Jupiter', jupSidLon);
    const satKakshyaInfo = computeTransitKakshya(natalChart, 'Saturn', satSidLon);

    const sunHL = houseFrom(sunSign, lagnaSign);
    const mercHL = houseFrom(mercSign, lagnaSign);
    const marsHL = houseFrom(marsSign, lagnaSign);
    const venHL = houseFrom(venSign, lagnaSign);
    const jupHL = houseFrom(jupSign, lagnaSign);
    const satHL = houseFrom(satSign, lagnaSign);

    // Score calculation grounded in classical Gochar + Vedha + BAV/Kakshya + SAV + Shadbala Dasha lord
    let mScore = 54;
    if (GOCHAR_FAVORABLE_SET.Jupiter.has(jupHM)) mScore += jupVedha ? 6 : 11;
    else if ([1, 4, 10].includes(jupHL)) mScore += 5;

    if (GOCHAR_FAVORABLE_SET.Saturn.has(satHM)) mScore += satVedha ? 4 : 7;
    else if ([12, 1, 2, 8].includes(satHM)) mScore -= 6;

    if (GOCHAR_FAVORABLE_SET.Sun.has(sunHM)) mScore += sunVedha ? 3 : 6;
    else if (sunHM === 8 || sunHM === 12) mScore -= 4;

    if (GOCHAR_FAVORABLE_SET.Venus.has(venHM)) mScore += 5;
    if (GOCHAR_FAVORABLE_SET.Mercury.has(mercHM)) mScore += 4;
    if (GOCHAR_FAVORABLE_SET.Mars.has(marsHM)) mScore += 5;
    else if ([1, 4, 7, 8, 12].includes(marsHM)) mScore -= 4;

    // BAV & Kakshya fine tuning
    if (jupKakshyaInfo.bavBindus >= 5) mScore += 2.5;
    else if (jupKakshyaInfo.bavBindus <= 2) mScore -= 2.5;
    if (jupKakshyaInfo.hasBindu) mScore += 1.5;
    if (satKakshyaInfo.bavBindus >= 5) mScore += 1.5;

    const avgSav =
      (natalChart.ashtakavarga.sarva[jupSign] + natalChart.ashtakavarga.sarva[sunSign]) / 2;
    if (avgSav >= 30) mScore += 5;
    else if (avgSav < 25) mScore -= 5;

    const adPos = natalChart.planets[dasha.ad];
    if (
      adPos.dignity === 'Exalted' ||
      adPos.dignity === 'Moolatrikona' ||
      adPos.dignity === 'Own Sign' ||
      adPos.functionalNature === 'Yogakaraka'
    ) {
      mScore += 6;
    } else if (adPos.dignity === 'Debilitated') {
      mScore -= 4;
    }

    mScore = clamp(mScore, 34, 96);
    const rating: YearlyMonthForecast['rating'] =
      mScore >= 76 ? 'Peak Month' : mScore >= 62 ? 'Favorable' : mScore >= 49 ? 'Balanced' : 'Mindful';

    // Identify primary monthly house spotlight (Sun shifts every month; Mars/Venus/PD differentiate years)
    const pdPos = natalChart.planets[dasha.pd];
    const focusHouse = GOCHAR_FAVORABLE_SET.Sun.has(sunHM)
      ? sunHL
      : GOCHAR_FAVORABLE_SET.Venus.has(venHM)
        ? venHL
        : GOCHAR_FAVORABLE_SET.Mars.has(marsHM)
          ? marsHL
          : sunHL;
    const focusArea = areaText(focusHouse).replace(/\b\w/g, (c) => c.toUpperCase());

    const monthName = MONTH_NAMES[m - 1];
    const pdTheme = areaText(pdPos.houseWholeSign);
    const sunArea = areaText(sunHL);
    const venArea = areaText(venHL);
    const marsArea = areaText(marsHL);
    const mercArea = areaText(mercHL);

    const openers = [
      `${monthName} ${targetYear} spotlights ${sunArea}, while short-term timing brings ${plainPlanetTheme(dasha.pd)} to ${pdTheme}.`,
      `In ${monthName} ${targetYear}, daily momentum centers on ${sunArea} alongside fresh movement around ${marsArea}.`,
      `During ${monthName} ${targetYear}, your attention turns naturally toward ${sunArea}, supported by conversations and planning in ${mercArea}.`,
      `${monthName} ${targetYear} opens new energy around ${sunArea}, while your short-term chapter highlights ${pdTheme}.`,
    ];
    const opener = openers[(m + targetYear) % openers.length];

    const venMarsNote =
      GOCHAR_FAVORABLE_SET.Venus.has(venHM)
        ? `Warmth and cooperation lift ${venArea}`
        : GOCHAR_FAVORABLE_SET.Mars.has(marsHM)
          ? `Drive and confidence help you push ahead in ${marsArea}`
          : `Relationships around ${venArea} and action in ${marsArea} both reward steady pacing over rushing`;

    const backdropNote =
      GOCHAR_FAVORABLE_SET.Jupiter.has(jupHM) && !jupVedha
        ? `Broader luck supports growth in ${areaText(jupHL)}`
        : vedhaNotes.length > 0
          ? `A brief background cross-current asks you to double-check details in ${areaText(satHL)}`
          : `Consistent effort in ${areaText(satHL)} keeps plans grounded`;

    const closingNote =
      rating === 'Peak Month'
        ? 'an ideal window for important launches, agreements, and visible milestones.'
        : rating === 'Favorable'
          ? 'great for steady progress on structured work and financial plans.'
          : rating === 'Balanced'
            ? 'a balanced pace that rewards patient follow-through over big risks.'
            : 'prioritize rest, smart budgeting, and calm communication.';

    const summary = `${opener} ${venMarsNote}. ${backdropNote} — ${closingNote}`;

    months.push({
      month: m,
      monthName: MONTH_NAMES[m - 1],
      shortName: MONTH_NAMES[m - 1].slice(0, 3),
      score: mScore,
      rating,
      activeMD: dasha.md,
      activeAD: dasha.ad,
      activePD: dasha.pd,
      sunHouseLagna: sunHL,
      marsHouseLagna: marsHL,
      venusHouseLagna: venHL,
      jupiterHouseMoon: jupHM,
      saturnHouseMoon: satHM,
      vedhaNotes,
      jupKakshya: `${jupKakshyaInfo.kakshyaLord} (${jupKakshyaInfo.hasBindu ? 'Bindu' : '0'})`,
      focusArea,
      summary,
      scholarNote: `${dasha.md}/${dasha.ad}/${dasha.pd} · Jupiter Moon H${jupHM} (SAV ${natalChart.ashtakavarga.sarva[jupSign]}, BAV ${jupKakshyaInfo.bavBindus}/8, ${jupKakshyaInfo.kakshyaLord} Kakshya)${vedhaNotes.length ? ` · ${vedhaNotes[0]}` : ''}`,
    });
  }

  // 4. Varshaphala Fusion (Muntha + Varshesha) & Multi-Dasha Confluence (Yogini + Chara)
  let varshaphalaFusion: YearlyHoroscopeReport['varshaphalaFusion'];
  let varshaDelta = 0;
  try {
    const varsha = computeVarshaphala(natalChart, targetYear);
    const vPlanet = varsha.varshesha.planet;
    const vPos = varsha.varshaChart.planets[vPlanet];
    if ([1, 2, 4, 5, 7, 9, 10, 11].includes(varsha.muntha.houseInVarsha)) varshaDelta += 2;
    else if ([6, 8, 12].includes(varsha.muntha.houseInVarsha)) varshaDelta -= 2;
    if (['Exalted', 'Moolatrikona', 'Own Sign', 'Great Friend'].includes(vPos.dignity)) varshaDelta += 2;
    else if (vPos.dignity === 'Debilitated') varshaDelta -= 2;
    varshaphalaFusion = {
      varshesha: vPlanet,
      munthaSign: varsha.muntha.signName,
      munthaHouse: varsha.muntha.houseInVarsha,
      scoreDelta: varshaDelta,
      summary: `Your annual solar-return outlook spotlights ${areaText(varsha.muntha.houseInVarsha)}, ${
        varshaDelta > 0
          ? 'reinforcing steady personal growth and timely breakthroughs'
          : varshaDelta < 0
            ? 'advising patient pacing and thoughtful planning'
            : 'offering balanced, steady support throughout the year'
      }.`,
    };
  } catch {
    // Fallback if synthetic year predates valid ephemeris limits
  }

  const midMs = Date.UTC(targetYear, 6, 1);
  const yogNode =
    natalChart.yoginiDashas.find((y) => midMs >= y.startDate.getTime() && midMs < y.endDate.getTime()) ??
    natalChart.yoginiDashas[0];
  const charaNode =
    natalChart.charaDashas.find((c) => midMs >= c.startDate.getTime() && midMs < c.endDate.getTime()) ??
    natalChart.charaDashas[0];
  const multiDashaConfluence: YearlyHoroscopeReport['multiDashaConfluence'] =
    yogNode && charaNode
      ? {
          activeYogini: `${yogNode.yogini} (${yogNode.planet})`,
          activeCharaSign: charaNode.signName,
          summary: `Multiple traditional timing cycles align around ${plainPlanetTheme(yogNode.planet)} during mid-${targetYear}.`,
        }
      : undefined;

  // 4b. Overall Year Score & Verdict
  const avgMonthScore = months.reduce((acc, x) => acc + x.score, 0) / 12 + varshaDelta;
  const overallScore = clamp(avgMonthScore, 35, 95);
  const overallVerdict: YearlyHoroscopeReport['overallVerdict'] =
    overallScore >= 73
      ? 'Golden Growth Year'
      : overallScore >= 60
        ? 'Progressive & Supportive'
        : overallScore >= 49
          ? 'Mixed — Effort & Strategy'
          : 'Karmic Restructuring';

  // 5. Major Transit Narratives in Plain Language
  const PLAIN_TRANSIT_TITLES: Partial<Record<PlanetId, { theme: string; role: string }>> = {
    Jupiter: { theme: 'Luck, Growth & Opportunities', role: 'Expansion & good fortune' },
    Saturn: { theme: 'Work Ethic, Patience & Stability', role: 'Discipline & long-term rewards' },
    Rahu: { theme: 'Ambition & New Horizons', role: 'Bold shifts & unfamiliar paths' },
    Ketu: { theme: 'Reflection & Inner Clarity', role: 'Simplifying & letting go' },
  };

  const buildTransitNarrative = (
    planet: PlanetId,
    spans: YearlyTransitSpan[],
    remedyNote: string
  ): YearlyMajorTransit => {
    const primary = spans[0];
    const meta = PLAIN_TRANSIT_TITLES[planet] ?? { theme: plainPlanetTheme(planet), role: 'Yearly shift' };
    const transitionTxt =
      spans.length > 1
        ? `This influence shifts midway through the year (${spans.map((s) => `${fmtReadableSpan(s.startDate, s.endDate)}: ${areaText(s.houseFromLagna)}`).join('; ')}).`
        : `Across all of ${targetYear}, this energy focuses steadily on ${areaText(primary.houseFromLagna)}.`;

    const favCount = spans.filter((s) => s.isFavorableFromMoon).length;
    const isSatSade = planet === 'Saturn' && spans.some((s) => [12, 1, 2, 4, 8].includes(s.houseFromMoon));
    let effect = '';
    if (planet === 'Jupiter') {
      effect =
        favCount > 0
          ? `Expect helpful mentors, warmer optimism, and doors opening around ${areaText(primary.houseFromLagna)}.`
          : `You grow most through quiet preparation, skill-building, and thoughtful planning in ${areaText(primary.houseFromLagna)}.`;
    } else if (planet === 'Saturn') {
      effect = isSatSade
        ? `Life asks for patience, steady routines, and calm responsibility around ${areaText(primary.houseFromLagna)}—avoid shortcuts and stay consistent.`
        : favCount > 0
          ? `One of your strongest periods for turning steady hard work into lasting authority, career stability, and financial security.`
          : `Consistent responsibility and realistic planning build durable foundations in ${areaText(primary.houseFromLagna)}.`;
    } else if (planet === 'Rahu') {
      effect =
        favCount > 0
          ? `Brings fresh ambition, unconventional opportunities, and fast breakthroughs through ${areaText(primary.houseFromLagna)}.`
          : `Highlights big changes in ${areaText(primary.houseFromLagna)}; verify fine print and stay grounded before sudden pivots.`;
    } else {
      effect =
        favCount > 0
          ? `Sharpens intuition and helps you streamline priorities in ${areaText(primary.houseFromLagna)}.`
          : `Encourages quiet reflection and letting go of clutter around ${areaText(primary.houseFromLagna)}.`;
    }

    return {
      planet,
      plainTheme: meta.theme,
      spans,
      headline:
        spans.length > 1
          ? `${planet}: ${spans.map((s) => s.signName).join(' -> ')}`
          : `${planet} in ${primary.signName} (H${primary.houseFromLagna} / Moon H${primary.houseFromMoon})`,
      plainHeadline: `${meta.theme} (${meta.role})`,
      reading: `${transitionTxt} ${effect}`,
      remedyNote,
      scholarNote: spans
        .map((s) => `${s.signName} · H${s.houseFromLagna} (Moon H${s.houseFromMoon}) · SAV ${s.savBindus}`)
        .join(' → '),
    };
  };

  const majorTransits: YearlyMajorTransit[] = [
    buildTransitNarrative(
      'Jupiter',
      jupSpans,
      'Show gratitude to teachers and elders, keep learning, and share generosity on Thursdays.'
    ),
    buildTransitNarrative(
      'Saturn',
      satSpans,
      'Stick to honest routines, keep promises, and treat coworkers and helpers with kindness.'
    ),
    buildTransitNarrative(
      'Rahu',
      rahuSpans,
      'Channel restless ambition into learning modern skills while avoiding rushed financial gambles.'
    ),
    buildTransitNarrative(
      'Ketu',
      ketuSpans,
      'Make time for 10–15 minutes of quiet reflection, journaling, or meditation each day.'
    ),
  ];

  // 6. GaneshaSpeaks-Style 5 Category Annual Scores & Multi-Sentence Forecasts
  const midJup = jupSpans[jupSpans.length - 1];
  const midSat = satSpans[satSpans.length - 1];
  const natalShadbala = natalChart.shadbala;

  const domainScore = (houses: number[], keyPlanets: SevenPlanetId[], favorableTransits: boolean): number => {
    const savAvg = houses.reduce((acc, h) => acc + natalChart.bhavas[h - 1].savBindus, 0) / houses.length;
    const sbAvg = keyPlanets.reduce((acc, p) => acc + natalShadbala[p].ratio, 0) / keyPlanets.length;
    let s = 48 + (savAvg - 26) * 2.1 + (sbAvg - 0.9) * 18 + (overallScore - 60) * 0.45;
    if (favorableTransits) s += 8;
    return clamp(s, 38, 96);
  };

  const makeVerdict = (score: number): YearlyCategoryScore['verdict'] =>
    score >= 76 ? 'Excellent' : score >= 62 ? 'Favorable' : score >= 49 ? 'Balanced' : 'Needs Care';

  const makeStars = (score: number) => Math.max(1, Math.min(5, Math.round(score / 20)));

  const careerScore = domainScore(
    [10, 6, 11],
    ['Sun', 'Saturn', 'Mercury'],
    [10, 11, 2, 6, 7].includes(midJup.houseFromLagna) || midSat.isFavorableFromMoon
  );
  const financeScore = domainScore(
    [2, 11, 5],
    ['Jupiter', 'Venus', 'Mercury'],
    midJup.isFavorableFromMoon || [2, 11, 9, 5].includes(midJup.houseFromLagna)
  );
  const loveScore = domainScore(
    [7, 5, 4],
    ['Venus', 'Moon', 'Jupiter'],
    [1, 5, 7, 11].includes(midJup.houseFromLagna)
  );
  const healthScore = domainScore(
    [1, 6, 8],
    ['Sun', 'Mars', 'Moon'],
    ![6, 8, 12].includes(midSat.houseFromMoon)
  );
  const eduScore = domainScore(
    [4, 5, 9, 12],
    ['Mercury', 'Jupiter', 'Moon'],
    [1, 5, 9, 12].includes(midJup.houseFromLagna)
  );

  const bestMonthNames = [...months].sort((a, b) => b.score - a.score).slice(0, 3).map((m) => m.monthName);
  const softMonthNames = [...months].sort((a, b) => a.score - b.score).slice(0, 2).map((m) => m.monthName);

  const categories: YearlyCategoryScore[] = [
    {
      id: 'career',
      title: 'Career, Business & Recognition',
      score: careerScore,
      stars: makeStars(careerScore),
      verdict: makeVerdict(careerScore),
      headline:
        careerScore >= 70
          ? `Strong momentum for growth, recognition, and new responsibility in ${targetYear}`
          : `Steady work progress and skill-building in ${targetYear}`,
      detailedReading:
        `In ${targetYear}, your career rhythm emphasizes ${areaText(midSat.houseFromLagna)} alongside growth in ${areaText(midJup.houseFromLagna)}. ${
          careerScore >= 70
            ? 'Your chart has strong natural backing for visible ownership, leadership, and career recognition.'
            : 'Taking a structured, step-by-step approach and upgrading practical skills pays off reliably over shortcuts.'
        } Expect your best openings for interviews, launches, or promotions during ${bestMonthNames.slice(0, 2).join(' and ')}.`,
      tips: [
        `Schedule major launches, interviews, or role changes in ${bestMonthNames.join(', ')}.`,
        'Document agreements clearly and let measurable results speak for you.',
      ],
    },
    {
      id: 'finance',
      title: 'Finance, Wealth & Property',
      score: financeScore,
      stars: makeStars(financeScore),
      verdict: makeVerdict(financeScore),
      headline:
        financeScore >= 70
          ? `Healthy cashflow, growing savings, and smart asset decisions`
          : `Careful budgeting builds lasting financial peace of mind`,
      detailedReading:
        `Your financial outlook in ${targetYear} is shaped by ${areaText(midJup.houseFromLagna)}. ${
          financeScore >= 70
            ? 'Your natural earning and saving capacity is well-supported this year, making it favorable for steady savings and long-term investments.'
            : 'Steady budgeting and avoiding unnecessary debt will protect your finances smoothly.'
        } Be extra cautious with risky or impulsive spending during ${softMonthNames.join(' and ')}.`,
      tips: [
        'Use stronger months to lock in long-term savings, pay down debt, or build real assets.',
        `Avoid high-risk or impulsive financial commitments during ${softMonthNames.join(' and ')}.`,
      ],
    },
    {
      id: 'love',
      title: 'Love, Marriage & Family Harmony',
      score: loveScore,
      stars: makeStars(loveScore),
      verdict: makeVerdict(loveScore),
      headline:
        loveScore >= 70
          ? `Warm companionship, relationship milestones, and family joy`
          : `Patience, empathy, and open conversation strengthen bonds`,
      detailedReading:
        `Close relationships in ${targetYear} encourage balancing ${areaText(rahuSpans[0].houseFromLagna)} with ${areaText(midJup.houseFromLagna)}. ${
          loveScore >= 70
            ? 'Warmth and mutual understanding come naturally, supporting meaningful milestones with your partner and family.'
            : 'Slowing down to listen without rushing to conclusions clears up misunderstandings and builds trust.'
        }`,
      tips: [
        'Plan meaningful family celebrations or important relationship talks during your strongest months.',
        'Listen patiently without jumping to conclusions during busy work weeks.',
      ],
    },
    {
      id: 'health',
      title: 'Health, Stamina & Mental Peace',
      score: healthScore,
      stars: makeStars(healthScore),
      verdict: makeVerdict(healthScore),
      headline:
        healthScore >= 70
          ? `Good physical resilience supported by balanced daily habits`
          : `Protect your sleep, stress boundaries, and steady energy`,
      detailedReading:
        `Your energy and stress resilience in ${targetYear} depend on pacing yourself well. Over-scheduling during ${softMonthNames.join(' and ')} can leave you feeling drained, while regular sleep, hydration, morning sunlight, and light daily movement keep both body and mind calm.`,
      tips: [
        'Keep regular sleep hours and take a 15-minute daily walk or breathing break.',
        'Schedule routine health checkups before your busiest work months.',
      ],
    },
    {
      id: 'education',
      title: 'Education, Mentors & Travel',
      score: eduScore,
      stars: makeStars(eduScore),
      verdict: makeVerdict(eduScore),
      headline:
        eduScore >= 70
          ? `Great year for exams, certifications, helpful mentors, and travel`
          : `Focused study and guidance from mentors bring steady mastery`,
      detailedReading:
        `Curiosity, learning, and big-picture planning open rewarding doors in ${targetYear}, especially through ${areaText(midJup.houseFromLagna)}. Students and professionals preparing for exams, new skills, or meaningful travel will find their sharpest momentum around ${bestMonthNames[0]}.`,
      tips: [
        'Commit to a structured study routine or seek advice from an experienced mentor early in the year.',
        'Plan major travel or relocation steps during your higher-scoring months.',
      ],
    },
  ];

  // 7. Quarterly Breakdown (Q1..Q4)
  const quarterSlices: Array<{ label: YearlyQuarterlyOutlook['quarter']; idx: [number, number, number] }> = [
    { label: 'Q1 (Jan – Mar)', idx: [0, 1, 2] },
    { label: 'Q2 (Apr – Jun)', idx: [3, 4, 5] },
    { label: 'Q3 (Jul – Sep)', idx: [6, 7, 8] },
    { label: 'Q4 (Oct – Dec)', idx: [9, 10, 11] },
  ];

  const quarters: YearlyQuarterlyOutlook[] = quarterSlices.map((q) => {
    const qMonths = q.idx.map((i) => months[i]);
    const qScore = clamp(qMonths.reduce((a, b) => a + b.score, 0) / 3, 35, 96);
    const bestM = [...qMonths].sort((a, b) => b.score - a.score)[0];
    return {
      quarter: q.label,
      score: qScore,
      theme: qScore >= 70 ? 'Growth & Momentum' : qScore >= 58 ? 'Steady Progress' : 'Pace Yourself & Review',
      summary: `This quarter averages ${qScore}/100, with your best momentum arriving in ${bestM.monthName} (${bestM.score}/100) for ${bestM.focusArea.toLowerCase()}.`,
      bestFor: `${bestM.monthName} (${bestM.focusArea})`,
    };
  });

  // 8. Double Transit Houses (K.N. Rao) & Retrograde/Combustion (Tara Asta) Calendar Alerts
  const doubleTransitHouses = Array.from(
    new Set(
      jupSpans.flatMap((js) =>
        satSpans.flatMap((ss) =>
          computeDoubleTransitHouses(lagnaSign, js.signIndex, ss.signIndex)
        )
      )
    )
  ).sort((a, b) => a - b);

  const astronomicalAlerts: YearlyAstronomicalAlert[] = [];
  const yStart = Date.UTC(targetYear, 0, 1, 6, 0, 0);
  const scanPlanets: PlanetId[] = ['Jupiter', 'Saturn', 'Mars', 'Venus', 'Mercury'];
  const astroSamples: Array<{ date: string; raw: ReturnType<typeof getAllRawBodies> }> = [];
  for (let d = 0; d <= 365; d += 5) {
    const dt = new Date(yStart + d * 86400000);
    astroSamples.push({ date: fmtISO(dt), raw: getAllRawBodies(Astronomy.MakeTime(dt), useTrue) });
  }

  for (const sp of scanPlanets) {
    let runStart: string | null = null;
    for (let i = 0; i < astroSamples.length; i++) {
      const isRetro = astroSamples[i].raw[sp].speed < 0;
      if (isRetro && !runStart) runStart = astroSamples[i].date;
      if ((!isRetro || i === astroSamples.length - 1) && runStart) {
        const endDate = isRetro ? astroSamples[i].date : astroSamples[i - 1].date;
        if (endDate > runStart) {
          astronomicalAlerts.push({
            planet: sp,
            kind: 'Retrograde (Vakri)',
            plainKind: 'Review & Re-check Period',
            startDate: runStart,
            endDate,
            advice: `A natural slow-down phase for ${plainPlanetTheme(sp)} — great for finishing pending work, fixing mistakes, and double-checking plans before rushing into something brand new.`,
            scholarNote: `${sp} Retrograde (Vakri)`,
          });
        }
        runStart = null;
      }
    }
  }

  for (const tara of ['Jupiter', 'Venus'] as const) {
    const orbLimit = tara === 'Jupiter' ? 11 : 9;
    let combStart: string | null = null;
    for (let i = 0; i < astroSamples.length; i++) {
      const diff = Math.abs(
        shortestAngleDiff(
          astroSamples[i].raw.Sun.tropicalLongitude,
          astroSamples[i].raw[tara].tropicalLongitude
        )
      );
      const isComb = diff <= orbLimit;
      if (isComb && !combStart) combStart = astroSamples[i].date;
      if ((!isComb || i === astroSamples.length - 1) && combStart) {
        const endDate = isComb ? astroSamples[i].date : astroSamples[i - 1].date;
        if (endDate > combStart) {
          astronomicalAlerts.push({
            planet: tara,
            kind: 'Combustion (Tara Asta)',
            plainKind: 'Quiet Pause for Major Milestones',
            startDate: combStart,
            endDate,
            advice:
              tara === 'Jupiter'
                ? 'A traditional quiet window when big celebrations, weddings, or major new commitments are best scheduled before or after these dates if you have flexibility.'
                : 'A brief low-visibility window for luxury launches and big celebrations — focus on quiet preparation and schedule major weddings or announcements outside these dates if convenient.',
            scholarNote: `${tara} Tara Asta (Combustion)`,
          });
        }
        combStart = null;
      }
    }
  }

  const dtSummary =
    doubleTransitHouses.length > 0
      ? ` Strong combined support highlights ${doubleTransitHouses.map((h) => areaText(h)).join(' and ')}.`
      : '';
  const primaryPhase = activeDashaWindows[0]?.plainLabel?.toLowerCase() ?? 'steady personal growth';
  const jupArea = areaText(jupSpans[0].houseFromLagna);
  const satArea = areaText(satSpans[0].houseFromLagna);

  const executiveSummary =
    `For ${natalChart.input.name}, ${targetYear} scores ${overallScore}/100 overall — a ${overallVerdict} year. ` +
    `Your main life theme centers on ${primaryPhase}, while long-term opportunities open around ${jupArea} and steady responsibility builds results in ${satArea}.` +
    `${dtSummary} Your best, most rewarding months are ${bestMonthNames.join(', ')} — ideal for important decisions, launches, and big steps. ` +
    `During ${softMonthNames.join(' and ')}, move a little slower, protect your rest, and double-check details.`;

  const primaryAD = activeDashaWindows[0]?.label.split('/')[1]?.trim().split(' ')[0] as PlanetId | undefined;
  const remedyPlanets: PlanetId[] = Array.from(
    new Set<PlanetId>([
      primaryAD && PLANET_META[primaryAD] ? primaryAD : natalChart.ascendant.lord,
      'Saturn',
      'Jupiter',
    ])
  ).slice(0, 3);

  const annualRemedies = remedyPlanets.map((pl) => ({
    planet: pl,
    reason:
      pl === 'Saturn'
        ? `Builds patience, focus, and steady results in ${areaText(satSpans[0].houseFromLagna)}.`
        : pl === 'Jupiter'
          ? `Encourages clarity, mentor support, and good fortune in ${areaText(jupSpans[0].houseFromLagna)}.`
          : `Supports ${plainPlanetTheme(pl)} during your main ${targetYear} life phase.`,
    action: `${PLANET_REMEDIES[pl].lifestyle} (Traditional act of kindness: ${PLANET_REMEDIES[pl].daan})`,
    mantra: PLANET_REMEDIES[pl].beejMantra,
  }));

  return {
    targetYear,
    overallScore,
    overallVerdict,
    executiveSummary,
    activeDashaWindows,
    categories,
    majorTransits,
    quarters,
    months,
    doubleTransitHouses,
    astronomicalAlerts,
    varshaphalaFusion,
    multiDashaConfluence,
    peakMonths: bestMonthNames,
    cautionMonths: softMonthNames,
    annualRemedies,
  };
}
