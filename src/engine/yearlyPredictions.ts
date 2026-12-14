import * as Astronomy from 'astronomy-engine';
import type { DashaNode, KundaliChart, PlanetId, SevenPlanetId } from './types';
import { PLANET_META, SIGNS } from './constants';
import { getAllRawBodies, getAyanamsha, norm360, shortestAngleDiff } from './ephemeris';
import { BHAVA_METADATA, PLANET_REMEDIES } from '../knowledge/interpretations';
import {
  checkGocharVedha,
  computeDoubleTransitHouses,
  computeEffectivePlanetProfile,
  computeTransitKakshya,
  getActiveYogasForPlanets,
} from './accuracyModifiers';
import { computeKPAnalysis } from './kp';
import { computeUpcomingEclipses } from './calendar';
import { computeVarshaphala, type VarshaphalaResult } from './varshaphala';
import { formatDateDMY } from '../utils/dateFormat';

export interface YearlyAstronomicalAlert {
  planet: PlanetId;
  kind: 'Retrograde (Vakri)' | 'Combustion (Tara Asta)';
  plainKind?: string;
  startDate: string;
  endDate: string;
  advice: string;
  scholarNote?: string;
}

export interface YearlyDecisionCard {
  question: string;
  verdict: 'Go Ahead' | 'Pick Right Timing' | 'Wait & Prepare';
  bestWindow: string;
  reason: string;
}

export interface YearlyCategoryScore {
  id: 'career' | 'finance' | 'love' | 'health' | 'education';
  title: string;
  score: number; // 0..100
  stars: number; // 1..5
  verdict: 'Excellent' | 'Favorable' | 'Balanced' | 'Needs Care';
  headline: string;
  whyForYou?: string;
  detailedReading: string;
  wins?: string[];
  cautions?: string[];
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
  headline?: string;
  bestFor?: string;
  watchOut?: string;
  personalTrigger?: string;
  muddaPlanet?: PlanetId;
  hasEclipse?: boolean;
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
  yearHeadline?: string;
  decisions?: YearlyDecisionCard[];
  topOpportunities?: string[];
  keyWatchouts?: string[];
  bestTimingByGoal?: Array<{ goal: string; months: string; advice: string }>;
  eclipseAlerts?: Array<{ date: string; kind: 'Solar' | 'Lunar'; area: string; guidance: string }>;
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

const SUN_MONTH_BRIEF: Record<
  number,
  { headline: string; bestFor: string; summary: string }
> = {
  1: {
    headline: 'Personal Spotlight & Fresh Start',
    bestFor: 'Starting personal goals, interviews, and taking the lead',
    summary: 'Your visibility and confidence are noticeably higher this month, making it easier to step forward and set your own agenda.',
  },
  2: {
    headline: 'Money Talks & Family Finances',
    bestFor: 'Salary negotiations, budgeting, and family financial planning',
    summary: 'Attention centers on cashflow, savings, and clear conversations about money or shared family resources.',
  },
  3: {
    headline: 'Networking, Proposals & Short Trips',
    bestFor: 'Sending pitches, sales calls, writing, and short travel',
    summary: 'Quick communication and initiative pay off — reach out to contacts, follow up on applications, and share your ideas.',
  },
  4: {
    headline: 'Home Upgrades & Family Matters',
    bestFor: 'Property decisions, home repairs, and quality family time',
    summary: 'Your focus turns to home stability, vehicle or property paperwork, and making your living space calmer.',
  },
  5: {
    headline: 'Creativity, Romance & Smart Bets',
    bestFor: 'Creative launches, dating, children’s plans, and learning',
    summary: 'Fresh inspiration and joy stand out — a great month for creative work, meaningful romance, or studying something new.',
  },
  6: {
    headline: 'Competitive Edge & Problem-Solving',
    bestFor: 'Job interviews, clearing backlog, fitness, and legal/admin tasks',
    summary: 'Your focus and stamina for tackling tough tasks are strong; clear overdue work and tighten daily health routines.',
  },
  7: {
    headline: 'Partnerships, Clients & Agreements',
    bestFor: 'Signing agreements, client meetings, and relationship talks',
    summary: 'One-on-one partnerships take priority — collaboration and honest negotiation move key deals or relationship plans forward.',
  },
  8: {
    headline: 'Behind-the-Scenes Reset & Shared Money',
    bestFor: 'Taxes, insurance, debt cleanup, research, and quiet strategy',
    summary: 'A month for deep research and sorting out shared finances or paperwork rather than chasing noisy publicity.',
  },
  9: {
    headline: 'Travel, Mentors & Big-Picture Growth',
    bestFor: 'Higher studies, visas/travel, legal approvals, and seeking advice',
    summary: 'Doors open through experienced mentors, long-distance connections, and broadening your horizons.',
  },
  10: {
    headline: 'Career Peak & Public Recognition',
    bestFor: 'Asking for promotion, major launches, and executive pitches',
    summary: 'Your work stands out to decision-makers — step up visibly, present your achievements, and claim leadership.',
  },
  11: {
    headline: 'Income Wins & Supportive Allies',
    bestFor: 'Bonuses, closing pending deals, group events, and big goals',
    summary: 'Friends, professional networks, and past efforts start paying tangible dividends in income and support.',
  },
  12: {
    headline: 'Rest, Foreign Links & Quiet Planning',
    bestFor: 'Rest, overseas work, spiritual retreat, and planning next steps',
    summary: 'Keep a lower profile and recharge your batteries; quiet preparation now prevents burnout later.',
  },
};

const MARS_CAUTION_BY_HOUSE: Record<number, string> = {
  1: 'Watch impatience or sharp words — pause before reacting in heated moments.',
  2: 'Avoid blunt remarks at the dinner table and skip impulsive spending.',
  3: 'Channel high drive into work instead of arguing over minor miscommunications.',
  4: 'Keep home conversations calm and drive patiently without rushing.',
  5: 'Avoid speculative gambles or over-controlling creative/romantic plans.',
  6: 'Push hard at work, but don’t skip sleep or strain your lower back/digestion.',
  7: 'Listen first in close partnerships — avoid turning small disagreements into power struggles.',
  8: 'Steer clear of risky financial shortcuts, speed, and unverified commitments.',
  9: 'Respect differing viewpoints from elders, bosses, or mentors.',
  10: 'Don’t clash with authority figures — let steady results make your case.',
  11: 'Keep expectations realistic with friends or group investments.',
  12: 'Guard against hidden expenses, late nights, and quiet stress.',
};

const VENUS_BOOST_BY_HOUSE: Record<number, string> = {
  1: 'Personal charm and warmth draw helpful people toward you.',
  2: 'Pleasant cashflow and warm family moments brighten the month.',
  3: 'Friendly conversations and short getaways lift your mood.',
  4: 'Home feels peaceful and comforting — good for hosting or decor.',
  5: 'Romance, hobbies, and joyful social plans flow easily.',
  6: 'Workday stress softens through helpful coworkers and better balance.',
  7: 'Partnerships and one-on-one harmony get a clear boost.',
  8: 'Shared resources, gifts, or partner support arrive unexpectedly.',
  9: 'Travel, cultural events, or inspiring guidance bring optimism.',
  10: 'Diplomacy at work improves your standing with clients and leaders.',
  11: 'Social gatherings and supportive friends open new doors.',
  12: 'Quiet relaxation, art, and restful nights restore your spirit.',
};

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

  // 2b. Birth-Chart Effective Planet Profiles, KP Promises, Varshaphala & Year Eclipses
  const kpAnalysis = computeKPAnalysis(natalChart);
  const getEff = (p: PlanetId) => computeEffectivePlanetProfile(natalChart, p);
  const getFuncBonus = (p: PlanetId): number => {
    const fn = natalChart.planets[p]?.functionalNature;
    if (fn === 'Yogakaraka') return 3.5;
    if (fn === 'Benefic') return 2;
    if (fn === 'Malefic' || fn === 'Maraka') return -2.5;
    return 0;
  };

  const activeMDSet = new Set<PlanetId>();
  const activeADSet = new Set<PlanetId>();
  for (const md of natalChart.vimshottariDashas) {
    if (md.endDate.getTime() < jan1Ms || md.startDate.getTime() > dec31Ms) continue;
    activeMDSet.add(md.planet);
    for (const ad of md.children || []) {
      if (ad.endDate.getTime() < jan1Ms || ad.startDate.getTime() > dec31Ms) continue;
      activeADSet.add(ad.planet);
    }
  }

  let varsha: VarshaphalaResult | null = null;
  let varshaphalaFusion: YearlyHoroscopeReport['varshaphalaFusion'];
  let varshaDelta = 0;
  try {
    varsha = computeVarshaphala(natalChart, targetYear);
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

  const getMuddaAtDate = (d: Date): PlanetId | undefined => {
    if (!varsha?.muddaDashas?.length) return undefined;
    const iso = fmtISO(d);
    const hit = varsha.muddaDashas.find((m) => iso >= m.startDate && iso < m.endDate);
    return hit?.planet;
  };

  let yearEclipses: Array<{
    month: number;
    date: string;
    kind: 'Solar' | 'Lunar';
    natalHouse: number;
  }> = [];
  try {
    const rawEclipses = computeUpcomingEclipses(natalChart, new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0)));
    yearEclipses = rawEclipses
      .filter((e) => e.peakDate.startsWith(`${targetYear}-`))
      .map((e) => {
        const mm = Number(e.peakDate.slice(5, 7)) || 1;
        return {
          month: mm,
          date: e.peakDate,
          kind: e.kind.includes('Solar') ? ('Solar' as const) : ('Lunar' as const),
          natalHouse: e.natalHouse,
        };
      });
  } catch {
    // Ignore eclipse search failures on extreme historical/future synthetic years
  }

  const eclipseAlerts: YearlyHoroscopeReport['eclipseAlerts'] = yearEclipses.map((e) => ({
    date: e.date,
    kind: e.kind,
    area: areaText(e.natalHouse),
    guidance: `${e.kind} eclipse spotlights ${areaText(e.natalHouse)} around ${formatDateDMY(e.date)} — pause major launches or emotional decisions for 3–4 days around this date.`,
  }));

  // Key personal natal anchors for degree-orb transit checks (<= 6 deg)
  const lord10 = natalChart.bhavas[9].lord;
  const lord7 = natalChart.bhavas[6].lord;
  const natalAnchors: Array<{ key: string; lon: number; label: string }> = [
    { key: 'asc', lon: natalChart.ascendant.siderealLongitude, label: 'personal confidence and a fresh life direction' },
    { key: 'moon', lon: natalChart.planets.Moon.siderealLongitude, label: 'emotional peace and home decisions' },
    { key: 'sun', lon: natalChart.planets.Sun.siderealLongitude, label: 'recognition and personal energy' },
    { key: 'lord10', lon: natalChart.planets[lord10].siderealLongitude, label: 'career momentum and key ambitions' },
    { key: 'lord7', lon: natalChart.planets[lord7].siderealLongitude, label: 'close partnerships and commitments' },
  ];

  // 3. Monthly 12-Month Astronomical Gochar & Scoring
  const months: YearlyMonthForecast[] = [];
  for (let m = 1; m <= 12; m++) {
    const midDate = new Date(Date.UTC(targetYear, m - 1, 15, 6, 0, 0));
    const astroTime = Astronomy.MakeTime(midDate);
    const { value: aya } = getAyanamsha(astroTime, ayaType);
    const raw = getAllRawBodies(astroTime, useTrue);

    const sunSign = getSiderealSign(raw.Sun.tropicalLongitude, aya);
    const moonTrSign = getSiderealSign(raw.Moon.tropicalLongitude, aya);
    const marsSidLon = norm360(raw.Mars.tropicalLongitude - aya);
    const marsSign = Math.floor(marsSidLon / 30) % 12;
    const mercSign = getSiderealSign(raw.Mercury.tropicalLongitude, aya);
    const jupSidLon = norm360(raw.Jupiter.tropicalLongitude - aya);
    const jupSign = Math.floor(jupSidLon / 30) % 12;
    const venSidLon = norm360(raw.Venus.tropicalLongitude - aya);
    const venSign = Math.floor(venSidLon / 30) % 12;
    const satSidLon = norm360(raw.Saturn.tropicalLongitude - aya);
    const satSign = Math.floor(satSidLon / 30) % 12;
    const rahuSidLon = norm360(raw.Rahu.tropicalLongitude - aya);

    const dasha = getDashaAtDate(natalChart.vimshottariDashas, midDate.getTime());
    const muddaPlanet = getMuddaAtDate(midDate);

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
    const satHL = houseFrom(satSign, lagnaSign);

    // Score calculation grounded in classical Gochar + Natal Functional Nature + Degree Hits + Mudda + Eclipses
    let mScore = 54;
    if (GOCHAR_FAVORABLE_SET.Jupiter.has(jupHM)) mScore += (jupVedha ? 6 : 10) + getFuncBonus('Jupiter') * 0.5;
    else if ([1, 4, 10].includes(jupHL)) mScore += 5;

    if (GOCHAR_FAVORABLE_SET.Saturn.has(satHM)) mScore += (satVedha ? 4 : 7) + Math.max(0, getFuncBonus('Saturn'));
    else if ([12, 1, 2, 8].includes(satHM)) mScore -= natalChart.planets.Saturn.functionalNature === 'Yogakaraka' ? 3 : 6;

    if (GOCHAR_FAVORABLE_SET.Sun.has(sunHM)) mScore += sunVedha ? 3 : 6;
    else if (sunHM === 8 || sunHM === 12) mScore -= 4;

    if (GOCHAR_FAVORABLE_SET.Venus.has(venHM)) mScore += 4 + Math.max(0, getFuncBonus('Venus') * 0.4);
    if (GOCHAR_FAVORABLE_SET.Mercury.has(mercHM)) mScore += 3.5;
    if (GOCHAR_FAVORABLE_SET.Mars.has(marsHM)) mScore += 4 + Math.max(0, getFuncBonus('Mars') * 0.5);
    else if ([1, 4, 7, 8, 12].includes(marsHM)) mScore -= 4;

    // BAV & Kakshya fine tuning
    if (jupKakshyaInfo.bavBindus >= 5) mScore += 2.5;
    else if (jupKakshyaInfo.bavBindus <= 2) mScore -= 2.5;
    if (jupKakshyaInfo.hasBindu) mScore += 1.5;
    if (satKakshyaInfo.bavBindus >= 5) mScore += 1.5;

    const avgSav =
      (natalChart.ashtakavarga.sarva[jupSign] + natalChart.ashtakavarga.sarva[sunSign]) / 2;
    if (avgSav >= 30) mScore += 4;
    else if (avgSav < 25) mScore -= 4;

    // Natal effective profile of active AD + PD + Mudda rulers
    const adEff = getEff(dasha.ad);
    if (adEff.effectiveScore >= 6.8 || natalChart.planets[dasha.ad].functionalNature === 'Yogakaraka') {
      mScore += 5;
    } else if (adEff.effectiveScore <= 3.8) {
      mScore -= 4;
    }

    if (muddaPlanet) {
      const muddaEff = getEff(muddaPlanet);
      if (muddaEff.effectiveScore >= 6.5) mScore += 2.5;
      else if (muddaEff.effectiveScore <= 3.8) mScore -= 2.5;
    }

    // Exact degree-orb transit hits (<= 6 deg) to personal natal chart points
    let personalTrigger = '';
    for (const anchor of natalAnchors) {
      const jupDiff = Math.abs(shortestAngleDiff(jupSidLon, anchor.lon));
      if (jupDiff <= 6) {
        mScore += 4;
        if (!personalTrigger) {
          personalTrigger = `Supportive growth alignment hits your ${anchor.label} directly this month — step up when an opening appears.`;
        }
        break;
      }
    }
    if (!personalTrigger) {
      for (const anchor of natalAnchors) {
        const satDiff = Math.abs(shortestAngleDiff(satSidLon, anchor.lon));
        const rahuDiff = Math.abs(shortestAngleDiff(rahuSidLon, anchor.lon));
        if (satDiff <= 5) {
          mScore -= natalChart.planets.Saturn.functionalNature === 'Yogakaraka' ? 1 : 3.5;
          personalTrigger = `A reality-check pressure point focuses on your ${anchor.label} — favor patient preparation over rushed changes.`;
          break;
        }
        if (rahuDiff <= 4.5) {
          mScore -= 2;
          personalTrigger = `Strong desire for change activates your ${anchor.label} — check facts carefully before jumping at sudden offers.`;
          break;
        }
      }
    }

    const monthEclipses = yearEclipses.filter((e) => e.month === m);
    const hasEclipse = monthEclipses.length > 0;
    if (hasEclipse) {
      mScore -= 3;
      const ec = monthEclipses[0];
      personalTrigger = `A ${ec.kind.toLowerCase()} eclipse falls across your ${areaText(ec.natalHouse)} around ${formatDateDMY(ec.date)} — avoid high-stakes commitments within 3 days of that date.`;
    }

    if (!personalTrigger && muddaPlanet) {
      const mPos = natalChart.planets[muddaPlanet];
      personalTrigger = `Your annual solar rhythm activates ${areaText(mPos.houseWholeSign)}, nudging steady focus on ${plainPlanetTheme(muddaPlanet)}.`;
    } else if (!personalTrigger) {
      const pdPos = natalChart.planets[dasha.pd];
      personalTrigger = `Your short-term cycle centers on ${areaText(pdPos.houseWholeSign)} and ${plainPlanetTheme(dasha.pd)}.`;
    }

    mScore = clamp(mScore, 34, 96);
    const rating: YearlyMonthForecast['rating'] =
      mScore >= 76 ? 'Peak Month' : mScore >= 62 ? 'Favorable' : mScore >= 49 ? 'Balanced' : 'Mindful';

    // Identify primary monthly house spotlight & concrete seeker guidance
    const focusHouse = GOCHAR_FAVORABLE_SET.Sun.has(sunHM)
      ? sunHL
      : GOCHAR_FAVORABLE_SET.Venus.has(venHM)
        ? venHL
        : GOCHAR_FAVORABLE_SET.Mars.has(marsHM)
          ? marsHL
          : sunHL;
    const focusArea = areaText(focusHouse).replace(/\b\w/g, (c) => c.toUpperCase());

    const sunBrief = SUN_MONTH_BRIEF[sunHL] ?? SUN_MONTH_BRIEF[1];
    const venBoost = VENUS_BOOST_BY_HOUSE[venHL] ?? '';
    const marsCaution = MARS_CAUTION_BY_HOUSE[marsHL] ?? 'Double-check details before committing.';

    const bestFor =
      hasEclipse || rating === 'Mindful'
        ? `Finishing open tasks, quiet review, and protecting steady routines in ${areaText(focusHouse)}`
        : GOCHAR_FAVORABLE_SET.Venus.has(venHM) && !GOCHAR_FAVORABLE_SET.Sun.has(sunHM)
          ? `${sunBrief.bestFor} · ${venBoost}`
          : sunBrief.bestFor;

    const watchOut = hasEclipse
      ? `Pause big financial, career, or relationship decisions around ${formatDateDMY(monthEclipses[0].date)} — wait until dust settles.`
      : rating === 'Mindful' || vedhaNotes.length > 0 || !GOCHAR_FAVORABLE_SET.Mars.has(marsHM)
        ? marsCaution
        : `Stay grounded around ${areaText(satHL)} and avoid overpromising.`;

    const ratingVerdictLine =
      rating === 'Peak Month'
        ? `Momentum runs high (${mScore}/100) — act confidently on your top priorities.`
        : rating === 'Favorable'
          ? `Conditions support steady progress (${mScore}/100) when you follow through consistently.`
          : rating === 'Balanced'
            ? `A mixed, middle-ground month (${mScore}/100) — prioritize execution over big gambles.`
            : `Keep things low-risk this month (${mScore}/100) — protect rest, cash reserves, and calm dialogue.`;

    const summary = `${sunBrief.summary} ${personalTrigger} ${ratingVerdictLine}`;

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
      headline: sunBrief.headline,
      bestFor,
      watchOut,
      personalTrigger,
      muddaPlanet,
      hasEclipse,
      summary,
      scholarNote: `${dasha.md}/${dasha.ad}/${dasha.pd}${muddaPlanet ? ` · Mudda ${muddaPlanet}` : ''} · Jupiter Moon H${jupHM} (SAV ${natalChart.ashtakavarga.sarva[jupSign]}, BAV ${jupKakshyaInfo.bavBindus}/8, ${jupKakshyaInfo.kakshyaLord} Kakshya)${vedhaNotes.length ? ` · ${vedhaNotes[0]}` : ''}`,
    });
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

  // 6. Birth-Chart Personalized 5 Category Annual Scores, "Why This Applies to You" & Guidance
  const midJup = jupSpans[jupSpans.length - 1];
  const midSat = satSpans[satSpans.length - 1];
  const natalShadbala = natalChart.shadbala;

  const getKpPromise = (topic: string) =>
    kpAnalysis.eventAssessments.find((e) => e.topic === topic);

  const bestMonthNames = [...months].sort((a, b) => b.score - a.score).slice(0, 3).map((m) => m.monthName);
  const softMonthNames = [...months].sort((a, b) => a.score - b.score).slice(0, 2).map((m) => m.monthName);

  const bestCareerMonths = [...months]
    .sort((a, b) => (b.score + ([6, 10, 11].includes(b.sunHouseLagna) ? 10 : 0)) - (a.score + ([6, 10, 11].includes(a.sunHouseLagna) ? 10 : 0)))
    .slice(0, 2)
    .map((m) => m.monthName);
  const bestMoneyMonths = [...months]
    .sort((a, b) => (b.score + ([2, 5, 11].includes(b.sunHouseLagna) ? 10 : 0)) - (a.score + ([2, 5, 11].includes(a.sunHouseLagna) ? 10 : 0)))
    .slice(0, 2)
    .map((m) => m.monthName);
  const bestLoveMonths = [...months]
    .sort((a, b) => (b.score + ([5, 7, 11].includes(b.venusHouseLagna) ? 12 : 0)) - (a.score + ([5, 7, 11].includes(a.venusHouseLagna) ? 12 : 0)))
    .slice(0, 2)
    .map((m) => m.monthName);
  const bestTravelMonths = [...months]
    .sort((a, b) => (b.score + ([3, 9, 12].includes(b.sunHouseLagna) ? 10 : 0)) - (a.score + ([3, 9, 12].includes(a.sunHouseLagna) ? 10 : 0)))
    .slice(0, 2)
    .map((m) => m.monthName);

  const computeCategorySignal = (
    domainLabel: string,
    houses: number[],
    naturalPlanets: SevenPlanetId[],
    kpTopic: string | undefined,
    favorableTransits: boolean,
    bestMonthsForCat: string[]
  ): { score: number; whyForYou: string; kpVerdict?: string } => {
    const savAvg = houses.reduce((acc, h) => acc + natalChart.bhavas[h - 1].savBindus, 0) / houses.length;
    const houseLords = Array.from(new Set(houses.map((h) => natalChart.bhavas[h - 1].lord)));
    const allKeyPlanets = Array.from(new Set<PlanetId>([...houseLords, ...naturalPlanets]));

    const lordEffAvg =
      houseLords.reduce((acc, p) => acc + getEff(p).effectiveScore, 0) / Math.max(1, houseLords.length);
    const sbAvg =
      naturalPlanets.reduce((acc, p) => acc + (natalShadbala[p]?.ratio ?? 1), 0) /
      Math.max(1, naturalPlanets.length);

    // Check if active year Dashas activate any of these house lords or sit in these houses
    const dashaHit = houseLords.some((l) => activeMDSet.has(l) || activeADSet.has(l)) ||
      Array.from(activeADSet).some((p) => houses.includes(natalChart.planets[p]?.houseWholeSign ?? 0));

    // Check birth chart beneficial yogas connected to these house lords
    const activeYogas = getActiveYogasForPlanets(natalChart, houseLords);
    const hasYogaSupport = activeYogas.some(
      (y) => y.strength !== 'Mild' && y.category !== 'Dosha' && y.category !== 'Arishta & Cancellation'
    );

    // KP natal promise
    const kpItem = kpTopic ? getKpPromise(kpTopic) : undefined;
    const kpDelta =
      kpItem?.verdict === 'Strong Promise' ? 5 : kpItem?.verdict === 'Delayed or Challenging' ? -4 : 0;

    // Varshaphala muntha spotlight
    const varshaHit = varsha ? houses.includes(varsha.muntha.houseInVarsha) : false;

    let s =
      46 +
      (savAvg - 26) * 1.7 +
      (lordEffAvg - 5.2) * 3.4 +
      (sbAvg - 0.9) * 10 +
      (overallScore - 60) * 0.4 +
      kpDelta;
    if (favorableTransits) s += 6;
    if (dashaHit) s += 4.5;
    if (hasYogaSupport) s += 3.5;
    if (varshaHit) s += 3;

    // Degree-orb eclipse in this category's houses tempers score slightly
    const hasCatEclipse = yearEclipses.some((e) => houses.includes(e.natalHouse));
    if (hasCatEclipse) s -= 2.5;

    const score = clamp(s, 36, 96);

    const primaryLord = houseLords[0];
    const primaryLordPos = natalChart.planets[primaryLord];
    const primaryEff = getEff(primaryLord);
    const birthNote =
      primaryEff.effectiveScore >= 6.8
        ? `your birth pattern gives natural strength in ${domainLabel} (supported by ${plainPlanetTheme(primaryLord)})`
        : primaryEff.effectiveScore >= 4.8
          ? `your birth blueprint shows balanced, buildable potential in ${domainLabel} through ${plainPlanetTheme(primaryLord)}`
          : `your birth setup asks for patience and smart structure around ${plainPlanetTheme(primaryLord)}`;

    const yearDriver = dashaHit
      ? `your main ${targetYear} life cycle puts fresh energy directly onto this area`
      : favorableTransits
        ? `helpful yearly shifts open smoother momentum during ${bestMonthsForCat.join(' & ')}`
        : `slow, consistent effort serves you better than risky leaps right now`;

    const promiseAddon =
      kpItem?.verdict === 'Strong Promise'
        ? ` Strong long-term potential backs meaningful milestones when timed with ${bestMonthsForCat[0]}.`
        : kpItem?.verdict === 'Delayed or Challenging'
          ? ` Results come more reliably through steady persistence than rushing.`
          : varshaHit
            ? ` Your personal year-ahead cycle also spotlights this exact theme in ${targetYear}.`
            : hasYogaSupport
              ? ` Helpful birth strengths give extra reward for honest preparation.`
              : allKeyPlanets.includes(primaryLord)
                ? ` Practical choices in ${areaText(primaryLordPos.houseWholeSign)} shape your outcome.`
                : '';

    const whyForYou = `For ${natalChart.input.name}, ${birthNote}, and ${yearDriver}.${promiseAddon}`;

    return { score, whyForYou, kpVerdict: kpItem?.verdict };
  };

  const makeVerdict = (score: number): YearlyCategoryScore['verdict'] =>
    score >= 76 ? 'Excellent' : score >= 62 ? 'Favorable' : score >= 49 ? 'Balanced' : 'Needs Care';

  const makeStars = (score: number) => Math.max(1, Math.min(5, Math.round(score / 20)));

  const careerSig = computeCategorySignal(
    'career and recognition',
    [10, 6, 11],
    ['Sun', 'Saturn', 'Mercury'],
    'Career & Promotion',
    [10, 11, 2, 6, 7].includes(midJup.houseFromLagna) || midSat.isFavorableFromMoon,
    bestCareerMonths
  );
  const financeSig = computeCategorySignal(
    'money and asset growth',
    [2, 11, 5],
    ['Jupiter', 'Venus', 'Mercury'],
    'Wealth & Financial Gains',
    midJup.isFavorableFromMoon || [2, 11, 9, 5].includes(midJup.houseFromLagna),
    bestMoneyMonths
  );
  const loveSig = computeCategorySignal(
    'relationships and home harmony',
    [7, 5, 4],
    ['Venus', 'Moon', 'Jupiter'],
    'Marriage & Partnership',
    [1, 5, 7, 11].includes(midJup.houseFromLagna),
    bestLoveMonths
  );
  const healthSig = computeCategorySignal(
    'stamina and emotional balance',
    [1, 6, 8],
    ['Sun', 'Mars', 'Moon'],
    undefined,
    ![6, 8, 12].includes(midSat.houseFromMoon),
    [bestMonthNames[0], bestMonthNames[1] ?? bestMonthNames[0]]
  );
  const eduSig = computeCategorySignal(
    'learning, mentors, and travel',
    [4, 5, 9, 12],
    ['Mercury', 'Jupiter', 'Moon'],
    'Higher Education',
    [1, 5, 9, 12].includes(midJup.houseFromLagna),
    bestTravelMonths
  );

  const careerScore = careerSig.score;
  const financeScore = financeSig.score;
  const loveScore = loveSig.score;
  const healthScore = healthSig.score;
  const eduScore = eduSig.score;

  const categories: YearlyCategoryScore[] = [
    {
      id: 'career',
      title: 'Career, Business & Recognition',
      score: careerScore,
      stars: makeStars(careerScore),
      verdict: makeVerdict(careerScore),
      headline:
        careerScore >= 70
          ? `Strong window for promotion, new roles & public credit`
          : `Steady progress — build skills & prove reliability first`,
      whyForYou: careerSig.whyForYou,
      detailedReading:
        careerScore >= 70
          ? `Your career outlook scores ${careerScore}/100 in ${targetYear}. Decision-makers and clients are more receptive to your work, making ${bestCareerMonths.join(' & ')} prime months to pitch ideas, change roles, or ask for bigger scope.`
          : `Career scores ${careerScore}/100 in ${targetYear}, meaning lasting gains come through documented results rather than sudden gambles. Sharpen your core craft and time major role pitches for ${bestCareerMonths.join(' & ')}.`,
      wins: [
        `Best months to interview, pitch, or ask for a raise: ${bestCareerMonths.join(' & ')}`,
        careerScore >= 65
          ? 'Higher visibility with decision-makers and supportive mentors'
          : 'Reliable steady income when sticking to clear deliverables',
      ],
      cautions: [
        `Avoid abrupt resignations or heated boss talks in ${softMonthNames.join(' & ')}`,
      ],
      tips: [
        `Target ${bestCareerMonths.join(' and ')} for job changes, big pitches, or promotions.`,
        'Keep key promises and agreements in writing to avoid misunderstandings.',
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
          ? `Favorable cashflow & smart long-term wealth building`
          : `Protect savings and avoid risky bets this year`,
      whyForYou: financeSig.whyForYou,
      detailedReading:
        financeScore >= 70
          ? `Finances look healthy (${financeScore}/100) in ${targetYear}. Steady earnings and disciplined saving reinforce each other, making ${bestMoneyMonths.join(' & ')} ideal for salary negotiations, debt payoff, or vetted long-term assets.`
          : `Finances sit at ${financeScore}/100 in ${targetYear} — cashflow stays manageable with a clear budget, while speculative trades, impulsive loans, or rushed property deals are best avoided.`,
      wins: [
        `Strongest months for salary talks, deals, or saving goals: ${bestMoneyMonths.join(' & ')}`,
        financeScore >= 65
          ? 'Favorable backdrop for long-term savings and steady asset growth'
          : 'Good year for clearing old debts and simplifying expenses',
      ],
      cautions: [
        `Hold off on risky speculation or big unbudgeted purchases in ${softMonthNames.join(' & ')}`,
      ],
      tips: [
        `Automate savings or lock in safe investments during ${bestMoneyMonths.join(' & ')}.`,
        `Wait 48 hours before any major purchase during ${softMonthNames.join(' & ')}.`,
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
          ? `Warm companionship, milestones & deeper family closeness`
          : `Clear, patient communication keeps bonds steady`,
      whyForYou: loveSig.whyForYou,
      detailedReading:
        loveScore >= 70
          ? `Relationships score ${loveScore}/100 in ${targetYear}. Emotional warmth and mutual support come more naturally — especially around ${bestLoveMonths.join(' & ')}, favoring meaningful milestones, family events, or genuine new connections.`
          : `Relationships score ${loveScore}/100 in ${targetYear}. Busy schedules or unspoken expectations can create small friction unless you slow down and listen calmly — let ${bestLoveMonths.join(' & ')} guide important family talks.`,
      wins: [
        `Warmest months for dates, family events, or commitment talks: ${bestLoveMonths.join(' & ')}`,
        loveScore >= 65
          ? 'Easier emotional openness and supportive partner energy'
          : 'Opportunity to resolve old misunderstandings honestly',
      ],
      cautions: [
        'Don’t bring work stress home or raise sensitive topics when exhausted',
      ],
      tips: [
        `Plan quality trips or important family talks around ${bestLoveMonths.join(' & ')}.`,
        'Pause and listen fully before reacting during stressful weeks.',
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
          ? `Strong vitality when backed by simple daily routines`
          : `Watch burnout, sleep quality & stress boundaries`,
      whyForYou: healthSig.whyForYou,
      detailedReading:
        healthScore >= 70
          ? `Health and stamina look solid (${healthScore}/100) in ${targetYear}. You bounce back well from busy stretches when you protect regular sleep and light daily exercise.`
          : `Energy sits at ${healthScore}/100 in ${targetYear} — over-committing or skipping rest during ${softMonthNames.join(' & ')} shows up quickly as fatigue, so simple daily recovery habits matter most.`,
      wins: [
        'Consistent morning routine and hydration quickly lift focus and mood',
        `Highest physical energy arrives around ${bestMonthNames[0]}`,
      ],
      cautions: [
        `Guard against late nights and overwork during ${softMonthNames.join(' & ')}`,
      ],
      tips: [
        'Protect a fixed sleep window and take a 15-minute daily walk or breathing break.',
        'Book routine checkups before your busiest work quarter.',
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
          ? `High clarity for exams, certifications & meaningful travel`
          : `Structured study & mentor advice bring steady mastery`,
      whyForYou: eduSig.whyForYou,
      detailedReading:
        eduScore >= 70
          ? `Learning and travel score ${eduScore}/100 in ${targetYear}. Mental focus is crisp — ideal around ${bestTravelMonths.join(' & ')} for competitive exams, upgrading skills, guidance from mentors, or purposeful journeys.`
          : `Learning scores ${eduScore}/100 in ${targetYear}. Rather than spreading attention thin across too many goals, commit to one practical skill and build it consistently.`,
      wins: [
        `Best months for exams, courses, or travel plans: ${bestTravelMonths.join(' & ')}`,
        'Strong benefit from teachers, coaches, and structured reading',
      ],
      cautions: [
        'Double-check travel bookings, visa timelines, and study deadlines during caution windows',
      ],
      tips: [
        'Pick one major skill or certification and follow a weekly schedule.',
        `Plan important travel or applications around ${bestTravelMonths.join(' & ')}.`,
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
  const astroSamples: Array<{ ms: number; date: string; raw: ReturnType<typeof getAllRawBodies> }> = [];
  for (let d = 0; d <= 365; d += 5) {
    const ms = yStart + d * 86400000;
    const dt = new Date(ms);
    astroSamples.push({ ms, date: fmtISO(dt), raw: getAllRawBodies(Astronomy.MakeTime(dt), useTrue) });
  }

  // Binary-search refinement (down to ~15 minutes) so retrograde station & combustion dates are exact
  const refineBoundaryDate = (
    loMs: number,
    hiMs: number,
    loState: boolean,
    pred: (raw: ReturnType<typeof getAllRawBodies>) => boolean
  ): string => {
    let a = loMs;
    let b = hiMs;
    for (let iter = 0; iter < 9; iter++) {
      const mid = Math.round((a + b) / 2);
      const val = pred(getAllRawBodies(Astronomy.MakeTime(new Date(mid)), useTrue));
      if (val === loState) a = mid;
      else b = mid;
    }
    return fmtISO(new Date(b));
  };

  for (const sp of scanPlanets) {
    const isSpRetro = (raw: ReturnType<typeof getAllRawBodies>) => raw[sp].speed < 0;
    let runStart: string | null = null;
    for (let i = 0; i < astroSamples.length; i++) {
      const isRetro = isSpRetro(astroSamples[i].raw);
      if (isRetro && !runStart) {
        runStart =
          i > 0
            ? refineBoundaryDate(astroSamples[i - 1].ms, astroSamples[i].ms, false, isSpRetro)
            : astroSamples[i].date;
      }
      if ((!isRetro || i === astroSamples.length - 1) && runStart) {
        const endDate = isRetro
          ? astroSamples[i].date
          : refineBoundaryDate(astroSamples[i - 1].ms, astroSamples[i].ms, true, isSpRetro);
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
    const isTaraComb = (raw: ReturnType<typeof getAllRawBodies>) =>
      Math.abs(shortestAngleDiff(raw.Sun.tropicalLongitude, raw[tara].tropicalLongitude)) <= orbLimit;
    let combStart: string | null = null;
    for (let i = 0; i < astroSamples.length; i++) {
      const isComb = isTaraComb(astroSamples[i].raw);
      if (isComb && !combStart) {
        combStart =
          i > 0
            ? refineBoundaryDate(astroSamples[i - 1].ms, astroSamples[i].ms, false, isTaraComb)
            : astroSamples[i].date;
      }
      if ((!isComb || i === astroSamples.length - 1) && combStart) {
        const endDate = isComb
          ? astroSamples[i].date
          : refineBoundaryDate(astroSamples[i - 1].ms, astroSamples[i].ms, true, isTaraComb);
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

  const sortedCats = [...categories].sort((a, b) => b.score - a.score);
  const topCat = sortedCats[0];
  const secondCat = sortedCats[1];
  const lowCat = sortedCats[sortedCats.length - 1];

  const propKp = getKpPromise('Property & Vehicles');
  const travelKp = getKpPromise('Foreign Travel & Settlement');
  const venusPause = astronomicalAlerts.find(
    (a) => a.planet === 'Venus' && a.kind === 'Combustion (Tara Asta)'
  );
  const moneyEclipse = yearEclipses.find((e) => [2, 4, 8, 11].includes(e.natalHouse));

  const decisionVerdict = (
    score: number,
    kpVerdict?: string
  ): YearlyDecisionCard['verdict'] => {
    if (score >= 70 || (score >= 64 && kpVerdict === 'Strong Promise')) return 'Go Ahead';
    if (score >= 54 && kpVerdict !== 'Delayed or Challenging') return 'Pick Right Timing';
    return 'Wait & Prepare';
  };

  const decisions: YearlyDecisionCard[] = [
    {
      question: 'Should I switch jobs or expand my work?',
      verdict: decisionVerdict(careerScore, careerSig.kpVerdict),
      bestWindow: bestCareerMonths.join(' & '),
      reason:
        careerScore >= 70
          ? `Career support is strong (${careerScore}/100) — negotiate boldly and pitch for leadership in ${bestCareerMonths.join(' & ')}.`
          : careerScore >= 56
            ? `Solid results come from timing your move during ${bestCareerMonths.join(' & ')} rather than rushing during slower months (${softMonthNames.join(' & ')}).`
            : `Build visible proof in your current role first and wait for stronger tailwinds before abrupt exits.`,
    },
    {
      question: 'Should I buy property or make a major investment?',
      verdict: decisionVerdict(
        Math.round((financeScore + (propKp?.verdict === 'Strong Promise' ? 74 : propKp?.verdict === 'Delayed or Challenging' ? 48 : financeScore)) / 2),
        propKp?.verdict
      ),
      bestWindow: bestMoneyMonths.join(' & '),
      reason: moneyEclipse
        ? `Keep investments vetted and patient — an eclipse highlights money matters around ${formatDateDMY(moneyEclipse.date)}, so commit only during ${bestMoneyMonths.join(' & ')}.`
        : financeScore >= 68
          ? `Steady asset building and property steps look supportive (${financeScore}/100) when finalized in ${bestMoneyMonths.join(' & ')}.`
          : `Protect emergency savings, pay down expensive debt, and review every contract twice before locking capital.`,
    },
    {
      question: 'Is this a good year for marriage or big family steps?',
      verdict: decisionVerdict(loveScore, loveSig.kpVerdict),
      bestWindow: bestLoveMonths.join(' & '),
      reason: venusPause
        ? `${loveScore >= 64 ? 'Warm family momentum arrives in ' + bestLoveMonths.join(' & ') : 'Prioritize calm dialogue'}, while scheduling big celebrations outside ${formatDateDMY(venusPause.startDate)} – ${formatDateDMY(venusPause.endDate)}.`
        : loveScore >= 68
          ? `Warmth and mutual clarity favor relationship milestones and family events around ${bestLoveMonths.join(' & ')}.`
          : `Focus on everyday patience and honest listening; let warmer windows in ${bestLoveMonths.join(' & ')} guide major decisions.`,
    },
    {
      question: 'Should I relocate, study, or plan long travel?',
      verdict: decisionVerdict(
        Math.round((eduScore + (travelKp?.verdict === 'Strong Promise' ? 75 : eduScore)) / 2),
        travelKp?.verdict || eduSig.kpVerdict
      ),
      bestWindow: bestTravelMonths.join(' & '),
      reason:
        eduScore >= 68
          ? `Sharp clarity supports exams, relocation paperwork, and meaningful travel especially during ${bestTravelMonths.join(' & ')}.`
          : `Structure one clear learning goal or travel plan early and give extra buffer for applications in ${bestTravelMonths.join(' & ')}.`,
    },
  ];

  const primaryFocusPlain =
    activeDashaWindows[0]?.plainLabel?.replace(/^Focus on\s+/i, '') ||
    topCat.title.split(',')[0].toLowerCase();

  const yearHeadline = `${overallVerdict} (${overallScore}/100): Best growth in ${topCat.title.split(',')[0]} & ${secondCat.title.split(',')[0]}; go steady on ${lowCat.title.split(',')[0]}.`;

  const topOpportunities = [
    `${topCat.title.split(',')[0]} (${topCat.score}/100): ${topCat.headline}.`,
    `Peak Action Months (${bestMonthNames.join(', ')}): Best window of ${targetYear} to launch projects, switch jobs, or sign important deals.`,
    `${secondCat.title.split(',')[0]} (${secondCat.score}/100): ${secondCat.wins?.[0] || secondCat.headline}.`,
  ];

  const keyWatchouts = [
    `${lowCat.title.split(',')[0]} (${lowCat.score}/100): ${lowCat.cautions?.[0] || lowCat.headline}.`,
    `Slower Months (${softMonthNames.join(' & ')}): Avoid rushed decisions, major financial gambles, or over-scheduling.`,
    eclipseAlerts.length > 0
      ? `Eclipse Buffer (${formatDateDMY(eclipseAlerts[0].date)}): Pause high-stakes launches around ${eclipseAlerts[0].area}.`
      : astronomicalAlerts.length > 0
        ? `Plan Carefully (${formatDateDMY(astronomicalAlerts[0].startDate)} → ${formatDateDMY(astronomicalAlerts[0].endDate)}): Review contracts & double-check logistics during this ${astronomicalAlerts[0].plainKind?.toLowerCase() || 'review window'}.`
        : 'Keep written agreements and steady sleep routines throughout busy quarters.',
  ];

  const bestTimingByGoal = [
    {
      goal: 'Career & Job Switch',
      months: bestCareerMonths.join(' & '),
      advice: 'Best time for interviews, pitching ideas, and asking for recognition.',
    },
    {
      goal: 'Money & Investments',
      months: bestMoneyMonths.join(' & '),
      advice: 'Strongest months for salary talks, savings targets, and steady assets.',
    },
    {
      goal: 'Love & Family Events',
      months: bestLoveMonths.join(' & '),
      advice: 'Warmest timing for romance, family celebrations, and resolving tension.',
    },
    {
      goal: 'Travel, Exams & Study',
      months: bestTravelMonths.join(' & '),
      advice: 'Sharpest focus for certifications, visas, mentors, and new journeys.',
    },
    {
      goal: 'Rest & Caution',
      months: softMonthNames.join(' & '),
      advice: 'Slow down, protect sleep, and postpone high-risk commitments.',
    },
  ];

  const executiveSummary =
    `${natalChart.input.name}’s ${targetYear} chart centers on ${primaryFocusPlain}, with an overall strength of ${overallScore}/100 (${overallVerdict}). ` +
    `Your strongest backing lands in ${topCat.title.split(',')[0]} (${topCat.score}/100) and ${secondCat.title.split(',')[0]} (${secondCat.score}/100), while ${lowCat.title.split(',')[0]} (${lowCat.score}/100) responds best to steady pacing. ` +
    `Make big moves during ${bestMonthNames.join(', ')}, and stay conservative with commitments during ${softMonthNames.join(' and ')}.`;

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
    yearHeadline,
    decisions,
    topOpportunities,
    keyWatchouts,
    bestTimingByGoal,
    eclipseAlerts,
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
