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
  startDate: string;
  endDate: string;
  advice: string;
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
  spans: YearlyTransitSpan[];
  headline: string;
  reading: string;
  remedyNote: string;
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
  activeDashaWindows: Array<{ label: string; startDate: string; endDate: string; focus: string }>;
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
  return BHAVA_METADATA[house]?.themes.slice(0, 2).join(' and ').toLowerCase() || `house ${house}`;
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
  const activeDashaWindows: Array<{ label: string; startDate: string; endDate: string; focus: string }> = [];

  for (const md of natalChart.vimshottariDashas) {
    if (md.endDate.getTime() < jan1Ms || md.startDate.getTime() > dec31Ms) continue;
    const ads = md.children || [];
    for (const ad of ads) {
      if (ad.endDate.getTime() < jan1Ms || ad.startDate.getTime() > dec31Ms) continue;
      const adPos = natalChart.planets[ad.planet];
      activeDashaWindows.push({
        label: `${md.planet} Mahadasha / ${ad.planet} Antardasha`,
        startDate: fmtISO(new Date(Math.max(jan1Ms, ad.startDate.getTime()))),
        endDate: fmtISO(new Date(Math.min(dec31Ms, ad.endDate.getTime()))),
        focus: `Activates House ${adPos.houseWholeSign} (${areaText(adPos.houseWholeSign)}) with ${ad.planet} ${adPos.dignity.toLowerCase()} in ${adPos.signName}.`,
      });
    }
  }
  if (activeDashaWindows.length === 0) {
    const midYearDasha = getDashaAtDate(natalChart.vimshottariDashas, Date.UTC(targetYear, 6, 1));
    const adPos = natalChart.planets[midYearDasha.ad];
    activeDashaWindows.push({
      label: `${midYearDasha.md} Mahadasha / ${midYearDasha.ad} Antardasha`,
      startDate: `${targetYear}-01-01`,
      endDate: `${targetYear}-12-31`,
      focus: `Emphasizes House ${adPos.houseWholeSign} (${areaText(adPos.houseWholeSign)}).`,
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
    const marsHL = houseFrom(marsSign, lagnaSign);
    const venHL = houseFrom(venSign, lagnaSign);
    const jupHL = houseFrom(jupSign, lagnaSign);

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

    // Identify primary house spotlight
    const focusHouse = GOCHAR_FAVORABLE_SET.Sun.has(sunHM) ? sunHL : jupHL;
    const focusArea = areaText(focusHouse).replace(/\b\w/g, (c) => c.toUpperCase());

    const adHouseTheme = areaText(adPos.houseWholeSign);
    const sunNote =
      GOCHAR_FAVORABLE_SET.Sun.has(sunHM)
        ? `Sun activates your House ${sunHL} (${areaText(sunHL)}), boosting visibility and momentum`
        : `Sun moving through House ${sunHL} highlights ${areaText(sunHL)}`;
    const venMarsNote =
      GOCHAR_FAVORABLE_SET.Venus.has(venHM)
        ? `Venus in House ${venHL} favors relationships and comfort`
        : GOCHAR_FAVORABLE_SET.Mars.has(marsHM)
          ? `Mars in House ${marsHL} sparks decisive energy`
          : `Mars in House ${marsHL} advises paced execution`;

    const summary =
      `Running ${dasha.md}/${dasha.ad} (PD: ${dasha.pd}) keeps focus on ${adHouseTheme}. ` +
      `${sunNote}, while ${venMarsNote}. Jupiter stands in House ${jupHM} from Moon (SAV ${natalChart.ashtakavarga.sarva[jupSign]}, BAV ${jupKakshyaInfo.bavBindus}/8, ${jupKakshyaInfo.kakshyaLord} Kakshya ${jupKakshyaInfo.hasBindu ? 'with bindu' : 'quiet'})${vedhaNotes.length > 0 ? ` [${vedhaNotes[0]}]` : ''} — ${
        rating === 'Peak Month'
          ? 'ideal for bold launches, agreements, and visible milestones.'
          : rating === 'Favorable'
            ? 'steady positive headway for structured work and financial steps.'
            : rating === 'Balanced'
              ? 'mixed pace rewards methodical follow-through over rushed risks.'
              : 'prioritize rest, careful budgeting, and thoughtful communication.'
      }`;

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
      summary: `Varshaphala Year Lord is ${vPlanet} (${vPos.dignity}); Muntha sits in House ${varsha.muntha.houseInVarsha} (${varsha.muntha.signName}), ${
        varshaDelta > 0
          ? 'reinforcing annual growth and timely breakthroughs'
          : varshaDelta < 0
            ? 'advising steady pacing and extra discipline'
            : 'giving balanced Tajika support'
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
          summary: `Vimshottari aligns with ${yogNode.yogini} (${yogNode.planet}) Yogini Dasha and Jaimini ${charaNode.signName} Chara Dasha across mid-${targetYear}.`,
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

  // 5. Major Transit Narratives (ClickAstro Transit Chapters)
  const buildTransitNarrative = (
    planet: PlanetId,
    spans: YearlyTransitSpan[],
    remedyNote: string
  ): YearlyMajorTransit => {
    const primary = spans[0];
    const transitionTxt =
      spans.length > 1
        ? `Transitions across ${spans.map((s) => `${s.signName} (H${s.houseFromLagna}, ${s.startDate.slice(5)} to ${s.endDate.slice(5)})`).join(' and ')}.`
        : `Spends all of ${targetYear} in ${primary.signName} (House ${primary.houseFromLagna} from Lagna, House ${primary.houseFromMoon} from Moon).`;

    const favCount = spans.filter((s) => s.isFavorableFromMoon).length;
    const isSatSade = planet === 'Saturn' && spans.some((s) => [12, 1, 2, 4, 8].includes(s.houseFromMoon));
    let effect = '';
    if (planet === 'Jupiter') {
      effect =
        favCount > 0
          ? `Classical Guru Gochar supports expansion, mentors, finances, and timely breakthroughs in ${areaText(primary.houseFromLagna)}. SAV ${primary.savBindus} bindus reinforces auspicious blessings.`
          : `Jupiter illuminates inner preparation, skill-building, and disciplined growth in ${areaText(primary.houseFromLagna)}; focus on wise planning and mentorship.`;
    } else if (planet === 'Saturn') {
      effect = isSatSade
        ? `Saturn triggers a focused karmic test from Moon (House ${primary.houseFromMoon}), asking for patience, routine discipline, and structured effort in ${areaText(primary.houseFromLagna)}.`
        : favCount > 0
          ? `Saturn's transit through House ${primary.houseFromMoon} from Moon is one of its strongest supportive cycles—rewarding hard work with lasting authority and financial stability.`
          : `Saturn steadies ${areaText(primary.houseFromLagna)} through consistent responsibility and long-term foundations.`;
    } else {
      effect =
        favCount > 0
          ? `${planet} brings bold ambition, unconventional opportunities, and rapid breakthroughs through ${areaText(primary.houseFromLagna)}.`
          : `${planet} stirs deep introspection and shifts in ${areaText(primary.houseFromLagna)}; verify fine print and stay grounded before impulsive pivots.`;
    }

    return {
      planet,
      spans,
      headline:
        spans.length > 1
          ? `${planet}: ${spans.map((s) => s.signName).join(' -> ')}`
          : `${planet} in ${primary.signName} (H${primary.houseFromLagna} / Moon H${primary.houseFromMoon})`,
      reading: `${transitionTxt} ${effect}`,
      remedyNote,
    };
  };

  const majorTransits: YearlyMajorTransit[] = [
    buildTransitNarrative(
      'Jupiter',
      jupSpans,
      'Thursday study, gratitude to elders/teachers, and donating yellow foods supports Guru grace.'
    ),
    buildTransitNarrative(
      'Saturn',
      satSpans,
      'Consistent discipline, honest hard work, and Saturday kindness to workers balances Shani.'
    ),
    buildTransitNarrative(
      'Rahu',
      rahuSpans,
      'Channel Rahu into modern skills and global networks while avoiding rushed speculation.'
    ),
    buildTransitNarrative(
      'Ketu',
      ketuSpans,
      'Daily quiet reflection or meditation channels Ketu into research clarity and intuition.'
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
          ? `Promotion, leadership, and strong expansion momentum in ${targetYear}`
          : `Steady professional consolidation and skill upgrades in ${targetYear}`,
      detailedReading:
        `With Saturn transiting House ${midSat.houseFromLagna} (${areaText(midSat.houseFromLagna)}) and Jupiter guiding House ${midJup.houseFromLagna}, ${targetYear} shapes your work rhythm around ${activeDashaWindows[0].label}. Your natal 10th house carries ${natalChart.bhavas[9].savBindus} SAV points, rewarding visible ownership and structured execution. Expect strongest career breakthroughs during ${bestMonthNames.slice(0, 2).join(' and ')}.`,
      tips: [
        `Schedule major launches, interviews, or role changes in ${bestMonthNames.join(', ')}.`,
        'Document agreements carefully and prioritize measurable skills over office politics.',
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
          ? `Favorable cashflow, savings growth, and wise asset building`
          : `Disciplined budgeting builds long-term financial security`,
      detailedReading:
        `Jupiter's passage across House ${midJup.houseFromLagna} (Moon House ${midJup.houseFromMoon}) directly influences wealth creation and financial judgment. Your 2nd (savings) and 11th (income gains) houses hold ${natalChart.bhavas[1].savBindus} and ${natalChart.bhavas[10].savBindus} SAV bindus. Prioritize systematic savings over speculative risks especially during ${softMonthNames.join(' and ')}.`,
      tips: [
        'Use stronger months to lock in long-term savings, debt reduction, or real assets.',
        `Avoid high-leverage or impulsive commitments during ${softMonthNames.join(' and ')}.`,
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
          : `Patience, empathy, and open dialogue deepen bonds`,
      detailedReading:
        `Natal 7th lord ${natalChart.bhavas[6].lord} (${natalChart.planets[natalChart.bhavas[6].lord].dignity}) interacts with Rahu-Ketu's transit across Houses ${rahuSpans[0].houseFromLagna} & ${ketuSpans[0].houseFromLagna} and Jupiter in House ${midJup.houseFromLagna}. Clear, unhurried communication resolves misunderstandings quickly and invites lasting domestic harmony.`,
      tips: [
        'Plan meaningful family celebrations or commitment talks when Venus & Jupiter align strongly.',
        'Listen patiently without assumptions during stressful work sprints.',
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
          : `Guard sleep quality, stress boundaries, and steady digestion`,
      detailedReading:
        `Saturn transiting House ${midSat.houseFromMoon} from your Moon alongside Ascendant lord ${natalChart.ascendant.lord} sets the year's stamina baseline. Over-scheduling during ${softMonthNames.join(' and ')} can drain mental calm, whereas consistent morning sunlight, hydration, and light daily exercise preserve vitality.`,
      tips: [
        'Keep regular sleep hours and build a 15-minute breathing/relaxation habit.',
        'Schedule preventive checkups before high-workload quarters.',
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
          ? `Favorable year for exams, certifications, research & auspicious travel`
          : `Focused deep study and mentorship yield rewarding mastery`,
      detailedReading:
        `Mercury's Shadbala (${natalShadbala.Mercury.ratio.toFixed(2)}x) paired with Jupiter's House ${midJup.houseFromLagna} gaze stimulates intellectual curiosity, strategic planning, and spiritual wisdom in ${targetYear}. Students and professionals eyeing certifications or overseas opportunities find strong momentum in ${bestMonthNames[0]}.`,
      tips: [
        'Commit to a structured study plan or mentor relationship early in the year.',
        'Use travel or relocations thoughtfully after weighing city/Vastu alignment.',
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
      theme: qScore >= 70 ? 'Expansion & Action' : qScore >= 58 ? 'Steady Execution' : 'Consolidation & Care',
      summary: `${qMonths[0].activeMD}/${qMonths[1].activeAD} frames this quarter, peaking in ${bestM.monthName} (${bestM.score}/100) around ${bestM.focusArea.toLowerCase()}.`,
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
            startDate: runStart,
            endDate,
            advice: `${sp} turns inward (Vakri); ideal for revising existing plans rather than rushing brand-new launches.`,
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
            startDate: combStart,
            endDate,
            advice:
              tara === 'Jupiter'
                ? 'Guru Tara Asta (Jupiter combust): traditionally pause major weddings or new temple/spiritual vows during this window.'
                : 'Shukra Tara Asta (Venus combust): hold off on lavish weddings, luxury launches, or major relationship commitments if avoidable.',
          });
        }
        combStart = null;
      }
    }
  }

  const dtSummary =
    doubleTransitHouses.length > 0
      ? ` Jupiter & Saturn simultaneously bless House(s) ${doubleTransitHouses.map((h) => `${h} (${areaText(h)})`).join(', ')} via Classical Double Transit.`
      : '';
  const varshaExtra = varshaphalaFusion ? ` ${varshaphalaFusion.summary}` : '';

  const executiveSummary =
    `For ${natalChart.input.name} (${natalChart.ascendant.signName} Rising, ${natalChart.planets.Moon.signName} Moon), ${targetYear} carries an overall alignment of ${overallScore}/100 (${overallVerdict}). ` +
    `Your major life chapter runs under ${activeDashaWindows.map((w) => w.label).join(' -> ')}, while Jupiter transits ${jupSpans.map((s) => `${s.signName} (H${s.houseFromLagna})`).join(' and ')} and Saturn moves through ${satSpans.map((s) => `${s.signName} (Moon H${s.houseFromMoon})`).join(' and ')}.` +
    `${dtSummary}${varshaExtra} Top breakthrough months arrive in ${bestMonthNames.join(', ')}, while ${softMonthNames.join(' and ')} call for calm patience and double-checking details.`;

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
        ? `Steadies karmic Saturn transit through ${satSpans[0].signName} (Moon H${satSpans[0].houseFromMoon}).`
        : pl === 'Jupiter'
          ? `Amplifies Guru's wisdom and prosperity blessings across ${jupSpans.map((s) => s.signName).join(' -> ')}.`
          : `Supports active ${targetYear} Antardasha ruler (${pl}) for smooth results.`,
    action: `${PLANET_REMEDIES[pl].daan} · ${PLANET_REMEDIES[pl].lifestyle}`,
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
