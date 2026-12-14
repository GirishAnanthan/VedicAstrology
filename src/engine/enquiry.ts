import type {
  DashaNode,
  KundaliChart,
  PlanetId,
  PlanetPosition,
  SevenPlanetId,
  VargaId,
} from './types';
import { buildKundaliChart } from './chartBuilder';
import { computeKPAnalysis } from './kp';
import { computeJaiminiAnalysis } from './jaimini';
import { computeNadiAnalysis } from './nadi';
import { computeAshtamangalaPrashna } from './prashna';
import {
  computeDoubleTransitHouses,
  computeEffectivePlanetProfile,
  getActiveYogasForPlanets,
} from './accuracyModifiers';
import { shortestAngleDiff } from './ephemeris';
import { computeVarshaphala, type VarshaphalaResult } from './varshaphala';
import { computeUpcomingEclipses } from './calendar';
import { analyzeTransits } from './predictions';
import { computeDailyCosmicAlignment } from './dailyCosmic';
import { computeFullYearPredictions } from './yearlyPredictions';
import { computeKundaliMilan } from './compatibility';
import { computeSynastryTimeline } from './synastryTimeline';
import { createRightNowPrashna } from '../data/sampleCharts';
import { BHAVA_METADATA, PLANET_REMEDIES } from '../knowledge/interpretations';
import { formatDateDMY } from '../utils/dateFormat';
import { getHouseLordPlacementReading, getMDADPairReading } from '../knowledge/rulebooks';

export type EnquiryTopic =
  | 'career'
  | 'marriage'
  | 'wealth'
  | 'health'
  | 'education'
  | 'children'
  | 'foreign'
  | 'spirituality'
  | 'general';

export interface TimingWindow {
  label: string;
  scholarLabel?: string;
  startDate: string;
  endDate: string;
  score: number;
  reason: string;
  actionCue?: string;
}

export interface EnquiryEvidence {
  system:
    | 'Birth Chart Overview (Parashari)'
    | 'Timing & Event Precision (KP)'
    | 'Core Life Themes (Jaimini)'
    | 'Life-Cycle & Age Flow (Nadi)'
    | 'Current Sky & Question Moment (Prashna)';
  plainTitle?: string;
  summary: string;
  scholarNote?: string;
}

export interface EnquiryResponse {
  id: string;
  question: string;
  askedAtISO: string;
  topic: EnquiryTopic;
  secondaryTopics?: EnquiryTopic[];
  topicLabel: string;
  confidenceScore?: number;
  decisionSummary?: string;
  verdict:
    | 'Strong Positive Outlook'
    | 'Positive with Steady Effort'
    | 'Mixed & Evolving'
    | 'Patience & Care Advised';
  directAnswer: string;
  whyThisApplies?: string;
  timingWindows: TimingWindow[];
  evidence: EnquiryEvidence[];
  whatToDo?: string[];
  whatToAvoid?: string[];
  followUpSuggestions?: string[];
  partnerContextUsed?: string;
  actionableGuidance: string;
  upayaTip: string;
  horaryNumberUsed?: number;
}

interface TopicSpec {
  id: EnquiryTopic;
  label: string;
  keywords: RegExp;
  houses: number[];
  primaryHouse: number;
  karaka: PlanetId;
  varga: VargaId;
  kpNegating: number[];
}

const TOPIC_SPECS: TopicSpec[] = [
  {
    id: 'career',
    label: 'Career, Business & Growth',
    keywords: /\b(career|job|work|business|promotion|profession|startup|office|boss|salary|switch|role|company|authority|fame|interview|layoff|hiring|quit|resign)\b/i,
    houses: [10, 6, 2, 11],
    primaryHouse: 10,
    karaka: 'Saturn',
    varga: 'D10',
    kpNegating: [5, 8, 12],
  },
  {
    id: 'marriage',
    label: 'Marriage, Love & Relationships',
    keywords: /\b(marry|marriage|love|spouse|partner|wife|husband|relationship|wedding|divorce|romance|soulmate|match|dating|engagement|settle down|breakup)\b/i,
    houses: [7, 2, 11, 5],
    primaryHouse: 7,
    karaka: 'Venus',
    varga: 'D9',
    kpNegating: [1, 6, 10],
  },
  {
    id: 'wealth',
    label: 'Money, Property & Investments',
    keywords: /\b(money|wealth|rich|finance|financial|income|invest|investment|stock|crypto|property|house|home|land|flat|apartment|car|vehicle|asset|debt|loan|buy|savings|hike)\b/i,
    houses: [2, 11, 4, 9],
    primaryHouse: 11,
    karaka: 'Jupiter',
    varga: 'D4',
    kpNegating: [5, 8, 12],
  },
  {
    id: 'health',
    label: 'Health, Energy & Recovery',
    keywords: /\b(health|sick|illness|disease|surgery|recover|recovery|stress|mental|anxiety|longevity|energy|body|sleep|wellbeing|fitness|tired)\b/i,
    houses: [1, 6, 8, 11],
    primaryHouse: 1,
    karaka: 'Sun',
    varga: 'D27',
    kpNegating: [6, 8, 12],
  },
  {
    id: 'education',
    label: 'Education, Exams & Learning',
    keywords: /\b(study|studies|exam|degree|college|university|school|phd|learning|intellect|skill|certification|research|admission|course)\b/i,
    houses: [4, 5, 9, 11],
    primaryHouse: 5,
    karaka: 'Mercury',
    varga: 'D24',
    kpNegating: [3, 8],
  },
  {
    id: 'children',
    label: 'Children & Family Growth',
    keywords: /\b(child|children|baby|son|daughter|pregnancy|conceive|progeny|kids|fertility|parent)\b/i,
    houses: [5, 2, 11, 9],
    primaryHouse: 5,
    karaka: 'Jupiter',
    varga: 'D7',
    kpNegating: [1, 4, 10],
  },
  {
    id: 'foreign',
    label: 'Foreign Travel & Relocation',
    keywords: /\b(foreign|abroad|visa|immigrat|relocate|relocation|move|moving|travel|overseas|settlement|pr|citizenship|green card)\b/i,
    houses: [12, 9, 3, 11],
    primaryHouse: 12,
    karaka: 'Rahu',
    varga: 'D4',
    kpNegating: [2, 4, 11],
  },
  {
    id: 'spirituality',
    label: 'Life Purpose & Inner Peace',
    keywords: /\b(spiritual|moksha|purpose|dharma|meditation|karma|past life|guru|temple|peace|intuition|astrology)\b/i,
    houses: [9, 12, 5, 1],
    primaryHouse: 9,
    karaka: 'Ketu',
    varga: 'D20',
    kpNegating: [6],
  },
];

export function classifyQuestionTopics(question: string, priorTopic?: EnquiryTopic): TopicSpec[] {
  const matched = TOPIC_SPECS.filter((spec) => spec.keywords.test(question));
  if (matched.length > 0) return matched;
  if (priorTopic && priorTopic !== 'general') {
    const prior = TOPIC_SPECS.find((s) => s.id === priorTopic);
    if (prior) return [prior];
  }
  return [
    {
      id: 'general',
      label: 'Overall Life Outlook',
      keywords: /.*/,
      houses: [1, 5, 9, 10, 11],
      primaryHouse: 1,
      karaka: 'Jupiter',
      varga: 'D9',
      kpNegating: [6, 8, 12],
    },
  ];
}

export function classifyQuestionTopic(question: string): TopicSpec {
  return classifyQuestionTopics(question)[0];
}

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function fmtReadableDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function plainDignity(d: PlanetPosition['dignity']): string {
  switch (d) {
    case 'Exalted':
      return 'at peak strength';
    case 'Moolatrikona':
      return 'very strong';
    case 'Own Sign':
      return 'strong and comfortable';
    case 'Great Friend':
      return 'well-supported';
    case 'Friend':
      return 'supported';
    case 'Neutral':
      return 'balanced';
    case 'Enemy':
      return 'having to push harder';
    case 'Great Enemy':
      return 'facing extra resistance';
    case 'Debilitated':
      return 'tested on the surface, building inner resilience';
  }
}

const PLAIN_AREA_MAP: Record<number, string> = {
  1: 'personal confidence, vitality, and direction',
  2: 'savings, cashflow, and family stability',
  3: 'communication, practical skills, and self-initiative',
  4: 'home life, emotional peace, and property',
  5: 'creativity, intelligence, love, and learning',
  6: 'daily work discipline, health habits, and problem-solving',
  7: 'marriage, partnerships, and client relationships',
  8: 'resilience, shared resources, and deep problem-solving',
  9: 'good fortune, mentors, higher study, and long journeys',
  10: 'career standing, leadership, and public achievement',
  11: 'income growth, supportive networks, and long-term wins',
  12: 'rest, inner peace, planning, and overseas connections',
};

function areaFocus(house: number): string {
  return (
    PLAIN_AREA_MAP[house] ??
    BHAVA_METADATA[house].themes.slice(0, 2).join(' and ').toLowerCase()
  );
}

const PLAIN_PLANET_QUALITY: Record<PlanetId, string> = {
  Sun: 'confidence, leadership, and visibility',
  Moon: 'emotional steady judgment and adaptability',
  Mars: 'initiative, energy, and bold follow-through',
  Mercury: 'smart planning, communication, and analytical clarity',
  Jupiter: 'wise guidance, growth, and timely support',
  Venus: 'cooperation, harmony, and steady comfort',
  Saturn: 'patience, structure, and durable long-term results',
  Rahu: 'ambition, innovation, and big breakthroughs',
  Ketu: 'quiet focus, specialization, and letting go of clutter',
};

function getDashaAtDateMs(
  dashas: DashaNode[],
  ms: number
): { md?: DashaNode; ad?: DashaNode; pd?: DashaNode } {
  const md =
    dashas.find((d) => ms >= d.startDate.getTime() && ms < d.endDate.getTime()) ??
    dashas.find((d) => d.isCurrent) ??
    dashas[0];
  const ad =
    md?.children?.find((d) => ms >= d.startDate.getTime() && ms < d.endDate.getTime()) ??
    md?.children?.find((d) => d.isCurrent) ??
    md?.children?.[0];
  const pd =
    ad?.children?.find((d) => ms >= d.startDate.getTime() && ms < d.endDate.getTime()) ??
    ad?.children?.[0];
  return { md, ad, pd };
}

/**
 * Generates upcoming life-chapter highlights for timeline predictions in plain English.
 */
export interface TimelineMilestone {
  period: string;
  startDate: string;
  endDate: string;
  planets: string;
  activatedHouses: number[];
  outlook: 'Very Supportive' | 'Steady Progress' | 'Period of Change';
  narrative: string;
}

export function getUpcomingTimelineForecast(
  chart: KundaliChart,
  now: Date = new Date()
): TimelineMilestone[] {
  const milestones: TimelineMilestone[] = [];
  const nowMs = now.getTime();
  const futureCutoffMs = nowMs + 6 * 365.2425 * 86400 * 1000;

  for (const md of chart.vimshottariDashas) {
    if (md.endDate.getTime() < nowMs) continue;
    for (const ad of md.children || []) {
      if (ad.endDate.getTime() < nowMs || ad.startDate.getTime() > futureCutoffMs) continue;
      const mdPos = chart.planets[md.planet];
      const adPos = chart.planets[ad.planet];
      const houses = Array.from(
        new Set([
          mdPos.houseWholeSign,
          ...mdPos.housesRuled,
          adPos.houseWholeSign,
          ...adPos.housesRuled,
        ])
      ).sort((a, b) => a - b);

      const isBen =
        adPos.functionalNature === 'Yogakaraka' ||
        adPos.functionalNature === 'Benefic' ||
        [1, 4, 5, 7, 9, 10, 11].includes(adPos.houseWholeSign);
      const isDusthana =
        [6, 8, 12].includes(adPos.houseWholeSign) && adPos.functionalNature === 'Malefic';

      const outlook: TimelineMilestone['outlook'] =
        isBen && !isDusthana
          ? 'Very Supportive'
          : isDusthana
            ? 'Period of Change'
            : 'Steady Progress';

      const themes = houses
        .slice(0, 3)
        .map((h) => BHAVA_METADATA[h].themes[0].toLowerCase())
        .join(', ');

      milestones.push({
        period: `${md.planet} Chapter · ${ad.planet} Phase`,
        startDate: fmtDate(ad.startDate),
        endDate: fmtDate(ad.endDate),
        planets: `${md.planet} / ${ad.planet}`,
        activatedHouses: houses,
        outlook,
        narrative: `During this phase, ${ad.planet} (${plainDignity(adPos.dignity)}) brings practical focus and movement around ${themes}.`,
      });
      if (milestones.length >= 6) break;
    }
    if (milestones.length >= 6) break;
  }

  return milestones;
}

/**
 * Answers a live natural-language enquiry in clear, everyday English while preserving full 5-system astrological backing.
 */
export function answerLiveEnquiry(
  natalChart: KundaliChart,
  question: string,
  options?: {
    horaryNumber?: number;
    kavadiOverride?: [number, number, number];
    now?: Date;
    priorTopic?: EnquiryTopic;
    priorEnquiry?: EnquiryResponse;
    partnerChart?: KundaliChart;
  }
): EnquiryResponse {
  const now = options?.now ?? new Date();
  const effectivePriorTopic = options?.priorEnquiry?.topic ?? options?.priorTopic;
  const matchedTopics = classifyQuestionTopics(question, effectivePriorTopic);
  const topic = matchedTopics[0];
  const secondaryTopics = matchedTopics.slice(1);
  const combinedLabel =
    matchedTopics.length > 1
      ? matchedTopics.map((t) => t.label.split(',')[0]).join(' + ')
      : topic.label;
  const combinedHouses = Array.from(
    new Set(matchedTopics.flatMap((t) => t.houses))
  );
  const kp = computeKPAnalysis(natalChart, options?.horaryNumber);
  const jaimini = computeJaiminiAnalysis(natalChart);

  const [by, bm, bd] = natalChart.input.date.split('-').map(Number);
  let age = Math.max(1, now.getUTCFullYear() - (by || 2000));
  if (
    now.getUTCMonth() + 1 > (bm || 1) ||
    (now.getUTCMonth() + 1 === (bm || 1) && now.getUTCDate() >= (bd || 1))
  ) {
    age += 1;
  }
  const nadi = computeNadiAnalysis(natalChart, age);

  const prashnaInput = createRightNowPrashna(
    natalChart.input.latitude,
    natalChart.input.longitude,
    natalChart.input.timezoneOffsetMinutes,
    natalChart.input.placeName
  );
  const prashnaChart = buildKundaliChart(prashnaInput, now);
  const liveKP = computeKPAnalysis(prashnaChart, options?.horaryNumber);
  // Deterministic Kavadi draw per question + date-hour unless user explicitly draws cowries
  const seedKey = `${question.trim().toLowerCase()}|${now.toISOString().slice(0, 13)}`;
  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const deterministicKavadi: [number, number, number] = [
    ((Math.abs(hash) % 8) + 1),
    (((Math.abs(hash) >> 3) % 8) + 1),
    (((Math.abs(hash) >> 6) % 8) + 1),
  ];
  const kavadi = options?.kavadiOverride ?? deterministicKavadi;
  const prashna = computeAshtamangalaPrashna(prashnaChart, { kavadiStacks: kavadi });
  const transits = analyzeTransits(natalChart, prashnaChart);
  const dailyAlignment = computeDailyCosmicAlignment(natalChart, now);

  // 1. Birth Chart Foundation (All topic house lords + Divisional Varga strength + Yogas + Active Chapters)
  const nowMs = now.getTime();
  const primBhava = natalChart.bhavas[topic.primaryHouse - 1];
  const primLord = natalChart.planets[primBhava.lord];
  const primLordEff = computeEffectivePlanetProfile(natalChart, primLord.id);
  const karakaPos = natalChart.planets[topic.karaka];
  const karakaEff = computeEffectivePlanetProfile(natalChart, topic.karaka);
  const topicLords = Array.from(
    new Set(combinedHouses.map((h) => natalChart.bhavas[h - 1].lord))
  );
  const topicLordsEffAvg =
    topicLords.reduce((acc, p) => acc + computeEffectivePlanetProfile(natalChart, p).effectiveScore, 0) /
    Math.max(1, topicLords.length);
  const activeTopicYogas = getActiveYogasForPlanets(natalChart, [...topicLords, topic.karaka]);
  const strongYogas = activeTopicYogas.filter(
    (y) => y.category !== 'Dosha' && y.category !== 'Arishta & Cancellation'
  );
  const challengeYogas = activeTopicYogas.filter(
    (y) => y.category === 'Dosha' || y.category === 'Arishta & Cancellation'
  );

  const vargaChart = natalChart.vargas[topic.varga];
  const vargaLordHouse =
    ((vargaChart.planetSigns[primLord.id] - vargaChart.ascendantSignIndex + 12) % 12) + 1;
  const vargaKarakaHouse =
    ((vargaChart.planetSigns[topic.karaka] - vargaChart.ascendantSignIndex + 12) % 12) + 1;
  const isVargottama = vargaChart.planetSigns[primLord.id] === primLord.signIndex;

  const { md: currentMD, ad: currentAD, pd: currentPD } = getDashaAtDateMs(
    natalChart.vimshottariDashas,
    nowMs
  );
  const mdPos = currentMD ? natalChart.planets[currentMD.planet] : undefined;
  const adPos = currentAD ? natalChart.planets[currentAD.planet] : undefined;
  const pdPos = currentPD ? natalChart.planets[currentPD.planet] : undefined;
  const currentChapterHitsTopic = Boolean(
    (adPos &&
      (combinedHouses.includes(adPos.houseWholeSign) ||
        adPos.housesRuled.some((h) => combinedHouses.includes(h)))) ||
      (mdPos &&
        (combinedHouses.includes(mdPos.houseWholeSign) ||
          mdPos.housesRuled.some((h) => combinedHouses.includes(h))))
  );
  const currentPair =
    currentMD && currentAD ? getMDADPairReading(currentMD.planet, currentAD.planet) : null;

  const dtHousesNow = computeDoubleTransitHouses(
    natalChart.ascendant.signIndex,
    prashnaChart.planets.Jupiter.signIndex,
    prashnaChart.planets.Saturn.signIndex
  );
  const doubleTransitActive = combinedHouses.some((h) => dtHousesNow.includes(h));

  const jupDegreeHit =
    Math.abs(
      shortestAngleDiff(prashnaChart.planets.Jupiter.siderealLongitude, primLord.siderealLongitude)
    ) <= 6;
  const satDegreePressure =
    Math.abs(
      shortestAngleDiff(prashnaChart.planets.Saturn.siderealLongitude, primLord.siderealLongitude)
    ) <= 5 && natalChart.planets.Saturn.functionalNature !== 'Yogakaraka';

  let varshaNow: VarshaphalaResult | null = null;
  let muddaHitsTopic = false;
  try {
    varshaNow = computeVarshaphala(natalChart, now.getUTCFullYear(), now);
    const isoNow = fmtDate(now);
    const activeMudda = varshaNow.muddaDashas.find((m) => isoNow >= m.startDate && isoNow < m.endDate);
    if (activeMudda) {
      const mPos = natalChart.planets[activeMudda.planet];
      muddaHitsTopic =
        combinedHouses.includes(mPos.houseWholeSign) ||
        mPos.housesRuled.some((h) => combinedHouses.includes(h));
    }
  } catch {
    // fallback for boundary dates
  }

  let nearbyTopicEclipse: { date: string; kind: string } | undefined;
  try {
    const ecList = computeUpcomingEclipses(natalChart, now);
    const soon = ecList.find((ec) => {
      const diffDays = (new Date(`${ec.peakDate}T00:00:00Z`).getTime() - nowMs) / 86400000;
      return diffDays >= -7 && diffDays <= 45 && combinedHouses.includes(ec.natalHouse);
    });
    if (soon) nearbyTopicEclipse = { date: soon.peakDate, kind: soon.kind };
  } catch {
    // ignore
  }

  let parashariScore = 44;
  if ([1, 4, 5, 7, 9, 10, 11].includes(primBhava.lordHouse)) parashariScore += 10;
  else if ([6, 8, 12].includes(primBhava.lordHouse)) parashariScore -= 7;
  parashariScore += Math.round((primLordEff.effectiveScore - 5) * 3.0);
  parashariScore += Math.round((topicLordsEffAvg - 5) * 2.0);
  parashariScore += Math.round((karakaEff.effectiveScore - 5) * 1.2);
  if (primBhava.savBindus >= 29) parashariScore += 7;
  else if (primBhava.savBindus <= 22) parashariScore -= 4;
  if (strongYogas.length > 0) parashariScore += Math.min(7, strongYogas.length * 2.5);
  if (challengeYogas.length > 0 && topic.id !== 'health') parashariScore -= 3;
  if ([1, 4, 5, 7, 9, 10, 11].includes(vargaLordHouse)) parashariScore += 5;
  else if ([6, 8, 12].includes(vargaLordHouse)) parashariScore -= 4;
  if (isVargottama) parashariScore += 3;
  if (currentChapterHitsTopic) parashariScore += 6;
  if (currentPair?.tone === 'Harmonious') parashariScore += 4;
  else if (currentPair?.tone === 'Reflective') parashariScore -= 3;
  if (doubleTransitActive) parashariScore += 5;
  if (jupDegreeHit) parashariScore += 4;
  if (satDegreePressure) parashariScore -= 3;
  if (muddaHitsTopic) parashariScore += 3;
  if (nearbyTopicEclipse) parashariScore -= 3;
  if (
    topic.karaka !== 'Rahu' &&
    topic.karaka !== 'Ketu' &&
    natalChart.shadbala[topic.karaka as SevenPlanetId]?.isStrong
  ) {
    parashariScore += 4;
  }

  const supportLevelText =
    primLordEff.effectiveScore >= 6.8 && primBhava.savBindus >= 27
      ? 'strong natural momentum from birth'
      : primLordEff.effectiveScore >= 4.8
        ? 'balanced potential that responds well to steady effort'
        : 'sensitive potential that rewards careful preparation and patience';

  const vargaBackingText = [1, 4, 5, 7, 9, 10, 11].includes(vargaLordHouse)
    ? 'solid long-term staying power'
    : 'a call to build step-by-step foundations rather than rushing';

  const parashariSummary =
    `Your birth blueprint for ${topic.label.toLowerCase()} carries ${supportLevelText}, tied closely to ${areaFocus(primBhava.lordHouse)} and ${areaFocus(karakaPos.houseWholeSign)}. ` +
    `Looking deeper beneath the surface, this area shows ${vargaBackingText}.` +
    (currentChapterHitsTopic
      ? ` Better still, the life chapter you are living right now actively lights up this exact goal.`
      : '') +
    (secondaryTopics.length > 0
      ? ` Also checking ${secondaryTopics.map((s) => s.label.split(',')[0].toLowerCase()).join(' & ')}: ${secondaryTopics
          .map((s) => {
            const sEff = computeEffectivePlanetProfile(natalChart, natalChart.bhavas[s.primaryHouse - 1].lord);
            return `${s.label.split(',')[0]} shows ${sEff.effectiveScore >= 6 ? 'healthy' : 'steady'} support`;
          })
          .join('; ')}.`
      : '');

  const parashariScholarNote =
    `${getHouseLordPlacementReading(topic.primaryHouse, primBhava.lordHouse, primLord.id)} ` +
    `Eff ${primLordEff.effectiveScore.toFixed(1)}/10 · ${topic.varga} Lord H${vargaLordHouse}${isVargottama ? ' (Vargottama)' : ''} / Karaka H${vargaKarakaHouse} · SAV ${primBhava.savBindus} Bindus · ` +
    `${strongYogas.length} active Yogas.`;

  // 2. KP Precision
  const kpAssessment =
    kp.eventAssessments.find((e) => e.primaryCusp === topic.primaryHouse) ??
    (() => {
      const csl = kp.cusps[topic.primaryHouse - 1].subLord;
      const pSig = kp.planetSignificators.find((p) => p.planet === csl);
      const hits = topic.houses.filter((h) => pSig?.allSignifiedHouses.includes(h));
      return {
        topic: topic.label,
        primaryCusp: topic.primaryHouse,
        favorableHouses: topic.houses,
        cuspSubLord: csl,
        subLordSignifies: pSig?.allSignifiedHouses ?? [],
        verdict:
          hits.length >= 2
            ? ('Strong Promise' as const)
            : hits.length === 1
              ? ('Moderate / Conditional' as const)
              : ('Delayed or Challenging' as const),
        explanation: '',
      };
    })();

  const rpOverlap = liveKP.rulingPlanets.uniqueStrongRPs.filter((rp) =>
    kp.houseSignificators[topic.primaryHouse - 1]?.allSignificators.includes(rp)
  );
  const kpVerdictPlain =
    kpAssessment.verdict === 'Strong Promise'
      ? 'shows a clear green light in your birth promise'
      : kpAssessment.verdict === 'Moderate / Conditional'
        ? 'shows real potential once practical timing lines up'
        : 'asks for extra patience and step-by-step preparation first';

  const kpSummary =
    `Fine-grained event timing ${kpVerdictPlain}. ` +
    (rpOverlap.length > 0
      ? `Today’s timing signals also line up strongly with your question, making right now a receptive moment to plan or begin.`
      : `Current timing favors preparing your ground cleanly so you are ready when your stronger upcoming dates begin.`);

  const kpScholarNote =
    `Cusp ${topic.primaryHouse} Sub-Lord ${kpAssessment.cuspSubLord} (${kpAssessment.verdict}) signifies H[${kpAssessment.subLordSignifies.join(', ')}] · Live RPs matching House ${topic.primaryHouse}: ${rpOverlap.length ? rpOverlap.join(', ') : 'None direct'}.`;

  if (kpAssessment.verdict === 'Strong Promise') parashariScore += 11;
  else if (kpAssessment.verdict === 'Delayed or Challenging') parashariScore -= 8;
  if (rpOverlap.length > 0) parashariScore += 4;

  // 3. Jaimini Life Themes
  const ak = natalChart.jaiminiKarakas[0];
  const amk = natalChart.jaiminiKarakas[1];
  const dk = natalChart.jaiminiKarakas[6];
  const relevantKaraka = topic.id === 'career' ? amk : topic.id === 'marriage' ? dk : ak;
  const targetPada = jaimini.arudhaPadas[topic.primaryHouse - 1];

  const jaiminiSummary =
    `In everyday life, your visible progress around ${topic.label.toLowerCase()} grows naturally when you lean into ${PLAIN_PLANET_QUALITY[relevantKaraka.planet]} and steady action in ${areaFocus(targetPada.houseFromLagna)}.`;
  const jaiminiScholarNote =
    `Arudha Pada (A${topic.primaryHouse}) in ${targetPada.signName} (H${targetPada.houseFromLagna}) · Key Jaimini Karaka: ${relevantKaraka.planet}.`;

  // 4. Nadi & Age Cycle
  const matchingBCP = nadi.bcpWheel.find((b) => topic.houses.includes(b.house)) ?? nadi.currentBCP;
  const relevantBNN = nadi.bnnLinks.filter(
    (l) => l.planets.includes(topic.karaka) || l.planets.includes(primLord.id)
  );
  const nadiSummary =
    `At age ${nadi.currentBCP.age}, your yearly personal cycle centers on ${areaFocus(nadi.currentBCP.house)}` +
    (matchingBCP.age === nadi.currentBCP.age
      ? ' — matching the very question you asked right now.'
      : `, with your next direct age spotlight on ${topic.label.toLowerCase()} arriving at age ${matchingBCP.age}.`) +
    (relevantBNN.length > 0
      ? ` Supporting connections in your birth chart naturally encourage ${PLAIN_PLANET_QUALITY[relevantBNN[0].planets[0]]}.`
      : '');
  const nadiScholarNote =
    `BCP Age ${nadi.currentBCP.age} activates House ${nadi.currentBCP.house}; Next topic BCP House ${matchingBCP.house} at Age ${matchingBCP.age}` +
    (relevantBNN.length > 0 ? ` · BNN: ${relevantBNN[0].title}` : '');

  // 5. Current Sky & Question Moment
  const jupTransit = transits.find((t) => t.planet === 'Jupiter')!;
  const prashnaOutcomePlain =
    prashna.karyaSiddhi.score >= 68
      ? 'favorable momentum right now'
      : prashna.karyaSiddhi.score >= 45
        ? 'mixed momentum that rewards steady follow-through'
        : 'some short-term hurdles to clear before full speed';

  const prashnaSummary =
    `The sky at the exact moment you asked shows ${prashnaOutcomePlain} (${prashna.karyaSiddhi.score}/100). ` +
    (doubleTransitActive
      ? `Both major growth and long-term structure align directly on ${topic.label.toLowerCase()} right now. `
      : `${
          jupTransit.isFavorableFromMoon && !jupTransit.vedhaBlockedBy
            ? 'Broader expansion timing works in your favor, '
            : 'Growth builds best behind the scenes right now, '
        }`) +
    `${
      nearbyTopicEclipse
        ? `An eclipse window touches this area around ${nearbyTopicEclipse.date} — avoid high-stakes impulsive jumps within a few days of that date.`
        : natalChart.sadeSati.active
          ? 'Current long-term discipline cycles favor patience, careful planning, and realistic promises.'
          : 'Overall emotional steadiness supports clear, calm decision-making.'
    }`;
  const prashnaScholarNote =
    `Prashna Karya-Siddhi ${prashna.karyaSiddhi.score}/100 · Kavadi [${kavadi.join('-')}] · Double Transit H[${dtHousesNow.join(', ') || 'None'}] · Jupiter Gochar ${jupTransit.isFavorableFromMoon ? 'Favorable' : 'Neutral'}${natalChart.sadeSati.active ? ' · Sade Sati Active' : ''}.`;

  // 6. Scan Upcoming Chapters (next 8 years)
  const horizonMs = nowMs + 8 * 365.2425 * 86400 * 1000;
  const timingWindows: TimingWindow[] = [];
  const kpHouseSigs = new Set(kp.houseSignificators[topic.primaryHouse - 1]?.allSignificators ?? []);

  const scorePeriod = (md: DashaNode, ad: DashaNode): { score: number; reasons: string[] } => {
    let s = 40;
    const reasons: string[] = [];
    const mdNodePos = natalChart.planets[md.planet];
    const adNodePos = natalChart.planets[ad.planet];
    const adEff = computeEffectivePlanetProfile(natalChart, ad.planet);

    const adHitsHouse =
      combinedHouses.includes(adNodePos.houseWholeSign) ||
      adNodePos.housesRuled.some((h) => combinedHouses.includes(h));
    const mdHitsHouse =
      combinedHouses.includes(mdNodePos.houseWholeSign) ||
      mdNodePos.housesRuled.some((h) => combinedHouses.includes(h));

    if (adHitsHouse) {
      s += 22;
      reasons.push(`Directly activates ${combinedLabel.toLowerCase()} in your chart`);
    }
    if (mdHitsHouse) {
      s += 14;
      reasons.push(`Backed by a supportive long-term cycle focused on ${areaFocus(mdNodePos.houseWholeSign)}`);
    }
    if (kpHouseSigs.has(ad.planet)) {
      s += 16;
      reasons.push(`Strong timing trigger for tangible progress`);
    }
    if (liveKP.rulingPlanets.uniqueStrongRPs.includes(ad.planet)) {
      s += 9;
      reasons.push(`Confirmed by today’s active timing alignment`);
    }
    if (adEff.effectiveScore >= 6.5 || adNodePos.functionalNature === 'Yogakaraka' || adNodePos.functionalNature === 'Benefic') {
      s += 8;
    } else if (adEff.effectiveScore <= 3.8) {
      s -= 4;
    }
    const pair = getMDADPairReading(md.planet, ad.planet);
    if (pair.tone === 'Harmonious') s += 4;
    return { score: Math.max(40, Math.min(99, s)), reasons };
  };

  for (const md of natalChart.vimshottariDashas) {
    if (md.endDate.getTime() < nowMs) continue;
    for (const ad of md.children || []) {
      if (ad.endDate.getTime() < nowMs || ad.startDate.getTime() > horizonMs) continue;
      const { score, reasons } = scorePeriod(md, ad);
      if (reasons.length > 0) {
        const plainWindowLabel =
          score >= 82
            ? 'Peak Breakthrough Window'
            : score >= 68
              ? 'Strong Growth Window'
              : 'Steady Progress Window';
        timingWindows.push({
          label: plainWindowLabel,
          scholarLabel: `${md.planet} Mahadasha · ${ad.planet} Antardasha`,
          startDate: fmtDate(ad.startDate),
          endDate: fmtDate(ad.endDate),
          score,
          reason: reasons.join('. ') + '.',
          actionCue:
            score >= 80
              ? `Best period to commit, launch, or lock major milestones.`
              : `Good window to build steadily and put key plans in motion.`,
        });
      }
    }
  }
  timingWindows.sort((a, b) => b.score - a.score);
  const topWindows = timingWindows.slice(0, 3);

  // Combined Verdict
  const combinedScore = Math.max(
    25,
    Math.min(96, Math.round(parashariScore * 0.68 + prashna.karyaSiddhi.score * 0.32))
  );
  const verdict: EnquiryResponse['verdict'] =
    combinedScore >= 72
      ? 'Strong Positive Outlook'
      : combinedScore >= 56
        ? 'Positive with Steady Effort'
        : combinedScore >= 43
          ? 'Mixed & Evolving'
          : 'Patience & Care Advised';

  const decisionSummary =
    verdict === 'Strong Positive Outlook'
      ? 'Green Light — Strong Personal Support'
      : verdict === 'Positive with Steady Effort'
        ? 'Promising — Plan Carefully & Use Peak Dates'
        : verdict === 'Mixed & Evolving'
          ? 'Steady Steps — Avoid Rushed Leaps Right Now'
          : 'Pause & Prepare — Strengthen Basics First';

  const leadSentence =
    verdict === 'Strong Positive Outlook'
      ? `Yes — ${natalChart.input.name}’s birth chart shows strong natural backing for ${topic.label.toLowerCase()}.`
      : verdict === 'Positive with Steady Effort'
        ? `Your chart shows solid promise for ${topic.label.toLowerCase()} when paired with calm planning and the right timing.`
        : verdict === 'Mixed & Evolving'
          ? `Your outlook for ${topic.label.toLowerCase()} is currently in a mixed, transitional stage — steady progress is very doable if you avoid rushing.`
          : `Right now, patience serves you better than forcing a quick change around ${topic.label.toLowerCase()}.`;

  const natalStrengthPlain =
    primLordEff.effectiveScore >= 6.8
      ? `strong built-in resilience and focus`
      : primLordEff.effectiveScore >= 4.8
        ? `balanced, adaptable potential`
        : `steady behind-the-scenes effort`;

  const chapterPlainText = currentAD
    ? ` Right now you are moving through a cycle centered on ${PLAIN_PLANET_QUALITY[currentAD.planet]} (with key action around ${areaFocus(adPos?.houseWholeSign ?? topic.primaryHouse)}), while your birth blueprint here relies on ${natalStrengthPlain}.`
    : '';

  const doubleOrEclipseNote = nearbyTopicEclipse
    ? ` Note: a near-term eclipse highlights ${areaFocus(topic.primaryHouse)} around ${formatDateDMY(nearbyTopicEclipse.date)}, so leave a few extra days of buffer around big commitments.`
    : doubleTransitActive
      ? ` Multiple long-term timing forces also spotlight this exact area right now.`
      : '';

  const windowSentence =
    topWindows.length > 0
      ? ` Your highest-potential upcoming window${topWindows.length > 1 ? 's' : ''} run${topWindows.length === 1 ? 's' : ''} ${topWindows
          .slice(0, 2)
          .map((w) => `${fmtReadableDate(w.startDate)} – ${fmtReadableDate(w.endDate)} (${w.label.toLowerCase()})`)
          .join(' and ')}.`
      : '';

  const momentSentence = ` Today’s overall sky momentum scores ${combinedScore}/100 for this question, with best daily focus during ${dailyAlignment.powerWindow}.`;

  const directAnswer =
    leadSentence + chapterPlainText + doubleOrEclipseNote + windowSentence + momentSentence;

  const whyThisApplies =
    `For ${natalChart.input.name}, your core birth placement for ${topic.label.toLowerCase()} emphasizes ${areaFocus(primBhava.lordHouse)} ` +
    `with ${supportLevelText} and ${vargaBackingText}. ` +
    `${
      currentChapterHitsTopic
        ? 'Your active multi-year phase activates this topic directly right now, '
        : `Your current phase highlights ${PLAIN_PLANET_QUALITY[currentAD?.planet ?? 'Jupiter']}, `
    }` +
    `while fine timing ${kpVerdictPlain}.`;

  // Contextual follow-up & explicit-year & partner cross-check synthesis
  const nowYear = now.getUTCFullYear();
  const explicitYearMatch = question.match(/\b(20\d{2})\b/);
  const asksNextYear = /\bnext year\b/i.test(question);
  const requestedYear = explicitYearMatch
    ? Math.max(nowYear, Math.min(nowYear + 15, Number(explicitYearMatch[1])))
    : asksNextYear
      ? nowYear + 1
      : null;

  let conversationalAddon = '';
  const asksExactDates = /\b(which month|exact date|when exactly|best month|best timing)\b/i.test(question);
  const asksWhy = options?.priorEnquiry && /\b(why|how come|explain)\b/i.test(question);
  const asksRisk = /\b(risk|avoid|careful|wait|delay|red flag|caution)\b/i.test(question);
  const asksPartner =
    Boolean(options?.partnerChart) &&
    (topic.id === 'marriage' || /\b(partner|spouse|together|wife|husband|match|us|relationship)\b/i.test(question));

  if (requestedYear) {
    try {
      const yrData = computeFullYearPredictions(natalChart, requestedYear);
      const catId =
        topic.id === 'career'
          ? 'career'
          : topic.id === 'wealth'
            ? 'finance'
            : topic.id === 'marriage' || topic.id === 'children'
              ? 'love'
              : topic.id === 'health'
                ? 'health'
                : 'education';
      const cat = yrData.categories.find((c) => c.id === catId);
      const bestWin =
        yrData.bestTimingByGoal?.find((b) =>
          b.goal.toLowerCase().includes(catId === 'love' ? 'love' : catId === 'finance' ? 'money' : catId)
        )?.months ?? yrData.peakMonths.slice(0, 2).join(' & ');
      conversationalAddon += ` Specifically for ${requestedYear}: this area scores ${cat?.score ?? yrData.overallScore}/100, with your strongest months landing in ${bestWin} and calmer caution advised during ${yrData.cautionMonths.join(' & ')}.`;
    } catch {
      // ignore bounds error
    }
  } else if (asksExactDates) {
    try {
      const yrData = computeFullYearPredictions(natalChart, nowYear);
      const catId =
        topic.id === 'career'
          ? 'career'
          : topic.id === 'wealth'
            ? 'finance'
            : topic.id === 'marriage' || topic.id === 'children'
              ? 'love'
              : topic.id === 'health'
                ? 'health'
                : 'education';
      const goalTiming =
        yrData.bestTimingByGoal?.find((b) =>
          b.goal.toLowerCase().includes(catId === 'love' ? 'love' : catId === 'finance' ? 'money' : catId)
        )?.months ?? yrData.peakMonths.slice(0, 2).join(' & ');
      conversationalAddon += ` Looking strictly at calendar months in ${nowYear}, prioritize action during ${goalTiming}, and hold major risks during ${yrData.cautionMonths.join(' & ')}.`;
    } catch {
      // ignore
    }
  }

  if (asksWhy) {
    conversationalAddon += ` Specifically, this reading comes straight from your birth pattern: ${whyThisApplies}`;
  }
  if (asksRisk) {
    conversationalAddon += ` Key caution to watch: ${
      nearbyTopicEclipse
        ? `leave buffer around ${formatDateDMY(nearbyTopicEclipse.date)} before locking irreversible agreements.`
        : natalChart.sadeSati.active || satDegreePressure
          ? `progress is steadier without rushing or over-promising right now.`
          : `double-check terms in writing during slower phases rather than acting on impulse.`
    }`;
  }

  let partnerContextUsed: string | undefined;
  if (asksPartner && options?.partnerChart) {
    const milan = computeKundaliMilan(natalChart, options.partnerChart);
    const syn = computeSynastryTimeline(natalChart, options.partnerChart);
    const nextPeakSyn = [...syn].sort((a, b) => b.synergyScore - a.synergyScore)[0];
    partnerContextUsed = options.partnerChart.input.name;
    conversationalAddon += ` Cross-checking ${natalChart.input.name} & ${options.partnerChart.input.name} together: compatibility aligns at ${milan.totalPoints}/36 (${milan.verdict.toLowerCase()}), with your highest shared harmony year arriving around ${nextPeakSyn?.year ?? nowYear + 1} (${nextPeakSyn?.synergyScore ?? 75}% synergy).`;
  }

  const finalDirectAnswer = directAnswer + conversationalAddon;

  const whatToDo: string[] = [
    verdict === 'Strong Positive Outlook'
      ? `Take concrete, visible steps toward ${topic.label.toLowerCase()} during your strongest upcoming dates (${topWindows[0] ? `${fmtReadableDate(topWindows[0].startDate)} – ${fmtReadableDate(topWindows[0].endDate)}` : 'the next few months'}).`
      : `Prepare your groundwork cleanly now — gather documents, upgrade key skills around ${areaFocus(topic.primaryHouse)}, and time big launches for ${topWindows[0] ? `${fmtReadableDate(topWindows[0].startDate)} – ${fmtReadableDate(topWindows[0].endDate)}` : 'your next peak window'}.`,
    `Lean into ${PLAIN_PLANET_QUALITY[relevantKaraka.planet]}, which acts as a natural multiplier in your birth chart.`,
  ];
  if (pdPos) {
    whatToDo.push(`Use the next few weeks to organize ${areaFocus(pdPos.houseWholeSign)}.`);
  }

  const whatToAvoid: string[] = [
    nearbyTopicEclipse
      ? `Avoid signing irreversible agreements within 3–4 days of ${formatDateDMY(nearbyTopicEclipse.date)}.`
      : satDegreePressure || natalChart.sadeSati.active
        ? `Avoid shortcuts or emotional impatience when progress feels slower than expected.`
        : `Avoid rushing unverified commitments without reviewing terms in writing.`,
  ];
  if (currentPair?.tone === 'Reflective') {
    whatToAvoid.push(`Keep work and personal expectations realistic while contrasting priorities settle.`);
  }

  const followUpSuggestions: string[] = [
    `Which exact months in ${nowYear} are best for this?`,
    `What about ${nowYear + 1} instead — does timing improve?`,
    `Why does my birth chart point this way?`,
    `What risks should I avoid here?`,
  ];

  const upayaPlanet: PlanetId =
    primLord.functionalNature === 'Yogakaraka' || primLord.functionalNature === 'Benefic'
      ? primLord.id
      : natalChart.ascendant.lord;
  const rem = PLANET_REMEDIES[upayaPlanet];
  const upayaTip = `${rem.lifestyle} (Traditional goodwill practice: ${rem.daan}.)`;

  const actionableGuidance = whatToDo.join(' ');

  return {
    id: `enq-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    question,
    askedAtISO: now.toISOString(),
    topic: topic.id,
    secondaryTopics: secondaryTopics.map((s) => s.id),
    topicLabel: combinedLabel,
    confidenceScore: combinedScore,
    decisionSummary,
    verdict,
    directAnswer: finalDirectAnswer,
    whyThisApplies,
    timingWindows: topWindows,
    evidence: [
      {
        system: 'Birth Chart Overview (Parashari)',
        plainTitle: 'Your Birth Blueprint',
        summary: parashariSummary,
        scholarNote: parashariScholarNote,
      },
      {
        system: 'Timing & Event Precision (KP)',
        plainTitle: 'Promise & Timing Green Light',
        summary: kpSummary,
        scholarNote: kpScholarNote,
      },
      {
        system: 'Core Life Themes (Jaimini)',
        plainTitle: 'How Results Manifest',
        summary: jaiminiSummary,
        scholarNote: jaiminiScholarNote,
      },
      {
        system: 'Life-Cycle & Age Flow (Nadi)',
        plainTitle: 'Age & Life-Cycle Rhythm',
        summary: nadiSummary,
        scholarNote: nadiScholarNote,
      },
      {
        system: 'Current Sky & Question Moment (Prashna)',
        plainTitle: 'Current Sky & Moment Score',
        summary: prashnaSummary,
        scholarNote: prashnaScholarNote,
      },
    ],
    whatToDo,
    whatToAvoid,
    followUpSuggestions,
    partnerContextUsed,
    actionableGuidance,
    upayaTip,
    horaryNumberUsed: options?.horaryNumber,
  };
}
