import type {
  DashaNode,
  KundaliChart,
  PlanetId,
  PlanetPosition,
  SevenPlanetId,
  VargaId,
} from './types';
import { PLANET_META } from './constants';
import { buildKundaliChart } from './chartBuilder';
import { computeKPAnalysis } from './kp';
import { computeJaiminiAnalysis } from './jaimini';
import { computeNadiAnalysis } from './nadi';
import { computeAshtamangalaPrashna } from './prashna';
import { computeEffectivePlanetProfile, getActiveYogasForPlanets } from './accuracyModifiers';
import { analyzeTransits } from './predictions';
import { computeDailyCosmicAlignment } from './dailyCosmic';
import { createRightNowPrashna } from '../data/sampleCharts';
import { BHAVA_METADATA, PLANET_REMEDIES } from '../knowledge/interpretations';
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
  startDate: string;
  endDate: string;
  score: number;
  reason: string;
}

export interface EnquiryEvidence {
  system:
    | 'Birth Chart Overview (Parashari)'
    | 'Timing & Event Precision (KP)'
    | 'Core Life Themes (Jaimini)'
    | 'Life-Cycle & Age Flow (Nadi)'
    | 'Current Sky & Question Moment (Prashna)';
  summary: string;
}

export interface EnquiryResponse {
  id: string;
  question: string;
  askedAtISO: string;
  topic: EnquiryTopic;
  secondaryTopics?: EnquiryTopic[];
  topicLabel: string;
  verdict:
    | 'Strong Positive Outlook'
    | 'Positive with Steady Effort'
    | 'Mixed & Evolving'
    | 'Patience & Care Advised';
  directAnswer: string;
  timingWindows: TimingWindow[];
  evidence: EnquiryEvidence[];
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
    keywords: /\b(career|job|work|business|promotion|profession|startup|office|boss|salary|switch|role|company|authority|fame)\b/i,
    houses: [10, 6, 2, 11],
    primaryHouse: 10,
    karaka: 'Saturn',
    varga: 'D10',
    kpNegating: [5, 8, 12],
  },
  {
    id: 'marriage',
    label: 'Marriage, Love & Relationships',
    keywords: /\b(marry|marriage|love|spouse|partner|wife|husband|relationship|wedding|divorce|romance|soulmate|match)\b/i,
    houses: [7, 2, 11, 5],
    primaryHouse: 7,
    karaka: 'Venus',
    varga: 'D9',
    kpNegating: [1, 6, 10],
  },
  {
    id: 'wealth',
    label: 'Money, Property & Investments',
    keywords: /\b(money|wealth|rich|finance|income|invest|stock|crypto|property|house|home|land|car|vehicle|asset|debt|loan)\b/i,
    houses: [2, 11, 4, 9],
    primaryHouse: 11,
    karaka: 'Jupiter',
    varga: 'D4',
    kpNegating: [5, 8, 12],
  },
  {
    id: 'health',
    label: 'Health, Energy & Recovery',
    keywords: /\b(health|sick|illness|disease|surgery|recover|recovery|stress|mental|anxiety|longevity|energy|body|sleep)\b/i,
    houses: [1, 6, 8, 11],
    primaryHouse: 1,
    karaka: 'Sun',
    varga: 'D27',
    kpNegating: [6, 8, 12],
  },
  {
    id: 'education',
    label: 'Education, Exams & Learning',
    keywords: /\b(study|studies|exam|degree|college|university|school|phd|learning|intellect|skill|certification|research)\b/i,
    houses: [4, 5, 9, 11],
    primaryHouse: 5,
    karaka: 'Mercury',
    varga: 'D24',
    kpNegating: [3, 8],
  },
  {
    id: 'children',
    label: 'Children & Family Growth',
    keywords: /\b(child|children|baby|son|daughter|pregnancy|progeny|kids|fertility|parent)\b/i,
    houses: [5, 2, 11, 9],
    primaryHouse: 5,
    karaka: 'Jupiter',
    varga: 'D7',
    kpNegating: [1, 4, 10],
  },
  {
    id: 'foreign',
    label: 'Foreign Travel & Relocation',
    keywords: /\b(foreign|abroad|visa|immigrat|relocate|move|travel|overseas|settlement|pr|citizenship)\b/i,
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

function areaFocus(house: number): string {
  return BHAVA_METADATA[house].themes.slice(0, 2).join(' and ').toLowerCase();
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
  }
): EnquiryResponse {
  const now = options?.now ?? new Date();
  const matchedTopics = classifyQuestionTopics(question, options?.priorTopic);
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

  // 1. Birth Chart (Parashari with Holistic Effective Strength + Yogas)
  const primBhava = natalChart.bhavas[topic.primaryHouse - 1];
  const primLord = natalChart.planets[primBhava.lord];
  const primLordEff = computeEffectivePlanetProfile(natalChart, primLord.id);
  const karakaPos = natalChart.planets[topic.karaka];
  const karakaEff = computeEffectivePlanetProfile(natalChart, topic.karaka);
  const activeTopicYogas = getActiveYogasForPlanets(natalChart, [primLord.id, topic.karaka]);
  const vargaChart = natalChart.vargas[topic.varga];

  let parashariScore = 44;
  if ([1, 4, 5, 7, 9, 10, 11].includes(primBhava.lordHouse)) parashariScore += 12;
  else if ([6, 8, 12].includes(primBhava.lordHouse)) parashariScore -= 8;
  parashariScore += Math.round((primLordEff.effectiveScore - 5) * 3.5);
  parashariScore += Math.round((karakaEff.effectiveScore - 5) * 1.5);
  if (primBhava.savBindus >= 29) parashariScore += 8;
  if (activeTopicYogas.length > 0) parashariScore += Math.min(8, activeTopicYogas.length * 3);
  if (
    topic.karaka !== 'Rahu' &&
    topic.karaka !== 'Ketu' &&
    natalChart.shadbala[topic.karaka as SevenPlanetId]?.isStrong
  ) {
    parashariScore += 6;
  }

  const supportLevelText =
    primBhava.savBindus >= 30
      ? 'strong natural backing'
      : primBhava.savBindus >= 25
        ? 'balanced natural backing'
        : 'modest natural backing that improves with patience';

  const parashariSummary =
    `${getHouseLordPlacementReading(topic.primaryHouse, primBhava.lordHouse, primLord.id)} ` +
    `This part of your birth chart carries ${supportLevelText}, and ${topic.karaka} connects it with ${areaFocus(karakaPos.houseWholeSign)}. ` +
    `Your deeper ${vargaChart.name.toLowerCase()} chart also supports steady development over time.` +
    (secondaryTopics.length > 0
      ? ` Cross-checking ${secondaryTopics.map((s) => s.label.toLowerCase()).join(' & ')}: ${secondaryTopics
          .map((s) => {
            const sb = natalChart.bhavas[s.primaryHouse - 1];
            return `${s.label.split(',')[0]} is guided by ${sb.lord} (${plainDignity(natalChart.planets[sb.lord].dignity)})`;
          })
          .join('; ')}.`
      : '');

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
      ? 'shows a clear green light'
      : kpAssessment.verdict === 'Moderate / Conditional'
        ? 'shows real potential once timing aligns'
        : 'suggests delays or extra steps before things settle';

  const kpSummary =
    `Looking at fine-grained timing, ${kpAssessment.cuspSubLord} governs the outcome here and ${kpVerdictPlain}. ` +
    (rpOverlap.length > 0
      ? `Today’s active timing planets (${rpOverlap.join(', ')}) also directly match this topic, making your question very timely.`
      : `Today’s timing planets suggest focusing on preparation first so you are ready when the right window opens.`);

  if (kpAssessment.verdict === 'Strong Promise') parashariScore += 12;
  else if (kpAssessment.verdict === 'Delayed or Challenging') parashariScore -= 8;

  // 3. Jaimini Life Themes
  const ak = natalChart.jaiminiKarakas[0];
  const amk = natalChart.jaiminiKarakas[1];
  const dk = natalChart.jaiminiKarakas[6];
  const relevantKaraka = topic.id === 'career' ? amk : topic.id === 'marriage' ? dk : ak;
  const targetPada = jaimini.arudhaPadas[topic.primaryHouse - 1];

  const jaiminiSummary =
    `Your visible real-world results around ${topic.label.toLowerCase()} carry a ${targetPada.signName} tone (${areaFocus(targetPada.houseFromLagna)}). ` +
    `Your key guiding planet for this area (${relevantKaraka.planet}) highlights ${PLANET_META[relevantKaraka.planet].karakatva.toLowerCase()}.`;

  // 4. Nadi & Age Cycle
  const matchingBCP = nadi.bcpWheel.find((b) => topic.houses.includes(b.house)) ?? nadi.currentBCP;
  const relevantBNN = nadi.bnnLinks.filter(
    (l) => l.planets.includes(topic.karaka) || l.planets.includes(primLord.id)
  );
  const nadiSummary =
    `At age ${nadi.currentBCP.age}, your yearly life cycle is focusing on ${areaFocus(nadi.currentBCP.house)}. ` +
    `Your next yearly spotlight specifically on ${topic.label.toLowerCase()} comes at age ${matchingBCP.age}. ` +
    (relevantBNN.length > 0
      ? `In your planetary pattern, ${relevantBNN[0].title} reinforces this: ${relevantBNN[0].interpretation}`
      : '');

  // 5. Current Sky & Question Moment
  const jupTransit = transits.find((t) => t.planet === 'Jupiter')!;
  const prashnaOutcomePlain =
    prashna.karyaSiddhi.score >= 68
      ? 'favorable momentum right now'
      : prashna.karyaSiddhi.score >= 45
        ? 'mixed momentum that rewards steady follow-through'
        : 'some short-term hurdles to clear first';

  const prashnaSummary =
    `The sky at the exact moment you asked shows ${prashnaOutcomePlain} (score ${prashna.karyaSiddhi.score}/100). ` +
    `Jupiter’s current movement is ${jupTransit.isFavorableFromMoon && !jupTransit.vedhaBlockedBy ? 'working in your favor' : 'steady and supportive of quiet growth'}, ` +
    `while Saturn ${natalChart.sadeSati.active ? 'is in a phase asking for extra patience and discipline' : 'is moving calmly outside your most sensitive emotional zone'}.`;

  // 6. Scan Upcoming Chapters (next 8 years)
  const nowMs = now.getTime();
  const horizonMs = nowMs + 8 * 365.2425 * 86400 * 1000;
  const timingWindows: TimingWindow[] = [];
  const kpHouseSigs = new Set(kp.houseSignificators[topic.primaryHouse - 1]?.allSignificators ?? []);

  const scorePeriod = (md: DashaNode, ad: DashaNode): { score: number; reasons: string[] } => {
    let s = 40;
    const reasons: string[] = [];
    const mdPos = natalChart.planets[md.planet];
    const adPos = natalChart.planets[ad.planet];

    const adHitsHouse =
      combinedHouses.includes(adPos.houseWholeSign) ||
      adPos.housesRuled.some((h) => combinedHouses.includes(h));
    const mdHitsHouse =
      combinedHouses.includes(mdPos.houseWholeSign) ||
      mdPos.housesRuled.some((h) => combinedHouses.includes(h));

    if (adHitsHouse) {
      s += 24;
      reasons.push(`${ad.planet} directly activates ${combinedLabel.toLowerCase()}`);
    }
    if (mdHitsHouse) {
      s += 14;
      reasons.push(`Your broader ${md.planet} chapter supports this goal`);
    }
    if (kpHouseSigs.has(ad.planet)) {
      s += 18;
      reasons.push(`Strong fine-timing trigger for results`);
    }
    if (liveKP.rulingPlanets.uniqueStrongRPs.includes(ad.planet)) {
      s += 10;
      reasons.push(`Confirmed by today’s active timing planets`);
    }
    if (adPos.functionalNature === 'Yogakaraka' || adPos.functionalNature === 'Benefic') {
      s += 8;
    }
    return { score: Math.min(99, s), reasons };
  };

  for (const md of natalChart.vimshottariDashas) {
    if (md.endDate.getTime() < nowMs) continue;
    for (const ad of md.children || []) {
      if (ad.endDate.getTime() < nowMs || ad.startDate.getTime() > horizonMs) continue;
      const { score, reasons } = scorePeriod(md, ad);
      if (reasons.length > 0) {
        timingWindows.push({
          label: `${md.planet} Chapter · ${ad.planet} Phase`,
          startDate: fmtDate(ad.startDate),
          endDate: fmtDate(ad.endDate),
          score,
          reason: reasons.join('. ') + '.',
        });
      }
    }
  }
  timingWindows.sort((a, b) => b.score - a.score);
  const topWindows = timingWindows.slice(0, 3);

  // Combined Verdict
  const combinedScore = Math.round(parashariScore * 0.65 + prashna.karyaSiddhi.score * 0.35);
  const verdict: EnquiryResponse['verdict'] =
    combinedScore >= 72
      ? 'Strong Positive Outlook'
      : combinedScore >= 55
        ? 'Positive with Steady Effort'
        : combinedScore >= 42
          ? 'Mixed & Evolving'
          : 'Patience & Care Advised';

  const currentMD =
    natalChart.vimshottariDashas.find((d) => d.isCurrent) ?? natalChart.vimshottariDashas[0];
  const currentAD = currentMD?.children?.find((d) => d.isCurrent) ?? currentMD?.children?.[0];

  const leadSentence =
    verdict === 'Strong Positive Outlook'
      ? `Yes — ${natalChart.input.name}’s chart shows strong, natural support for ${topic.label.toLowerCase()}.`
      : verdict === 'Positive with Steady Effort'
        ? `Your chart holds genuine promise for ${topic.label.toLowerCase()}, especially when you pair clear planning with the right timing.`
        : verdict === 'Mixed & Evolving'
          ? `Your outlook for ${topic.label.toLowerCase()} is currently in a mixed, transitional stage — progress is possible, though some patience is needed.`
          : `Right now, your chart advises taking things slowly and carefully regarding ${topic.label.toLowerCase()} before making big commitments.`;

  const currentPair =
    currentMD && currentAD ? getMDADPairReading(currentMD.planet, currentAD.planet) : null;
  const chapterSentence = currentMD
    ? ` You are currently moving through a ${currentMD.planet} life chapter${currentAD ? ` (with a shorter ${currentAD.planet} phase)` : ''}, while your guiding planet for this area (${primLord.id}) is ${plainDignity(primLord.dignity)}.${currentPair ? ` ${currentPair.narrative}` : ''}`
    : '';

  const windowSentence =
    topWindows.length > 0
      ? ` Your strongest upcoming periods for breakthroughs are ${topWindows
          .slice(0, 2)
          .map((w) => `${fmtReadableDate(w.startDate)} to ${fmtReadableDate(w.endDate)} (${w.label})`)
          .join(' and ')}.`
      : '';

  const momentSentence = ` Today ranks as a ${dailyAlignment.dayRating.split(' ')[0]} day (${dailyAlignment.score}/100, ${dailyAlignment.taraBala.name} star cycle), showing ${prashnaOutcomePlain} (best midday power window: ${dailyAlignment.powerWindow}).`;

  const directAnswer = leadSentence + chapterSentence + windowSentence + momentSentence;

  const upayaPlanet: PlanetId =
    primLord.functionalNature === 'Yogakaraka' || primLord.functionalNature === 'Benefic'
      ? primLord.id
      : natalChart.ascendant.lord;
  const rem = PLANET_REMEDIES[upayaPlanet];
  const upayaTip = `${rem.lifestyle} Traditional practice: ${rem.daan}, or recite "${rem.beejMantra}".`;

  const actionableGuidance =
    verdict === 'Strong Positive Outlook'
      ? `Everything points toward a supportive green light. Move forward with confidence, lean into your natural strengths around ${areaFocus(topic.primaryHouse)}, and take decisive steps during the highlighted dates.`
      : verdict === 'Positive with Steady Effort'
        ? `The long-term potential is solid. Focus on steady preparation, clear communication, and practical groundwork so you can capitalize fully when your next peak window begins.`
        : `Avoid forcing quick outcomes right now. Use this period to organize your plans, double-check details, and protect your peace of mind until the upcoming shift in timing.`;

  return {
    id: `enq-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    question,
    askedAtISO: now.toISOString(),
    topic: topic.id,
    secondaryTopics: secondaryTopics.map((s) => s.id),
    topicLabel: combinedLabel,
    verdict,
    directAnswer,
    timingWindows: topWindows,
    evidence: [
      { system: 'Birth Chart Overview (Parashari)', summary: parashariSummary },
      { system: 'Timing & Event Precision (KP)', summary: kpSummary },
      { system: 'Core Life Themes (Jaimini)', summary: jaiminiSummary },
      { system: 'Life-Cycle & Age Flow (Nadi)', summary: nadiSummary },
      { system: 'Current Sky & Question Moment (Prashna)', summary: prashnaSummary },
    ],
    actionableGuidance,
    upayaTip,
    horaryNumberUsed: options?.horaryNumber,
  };
}
