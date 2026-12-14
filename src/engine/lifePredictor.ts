import * as Astronomy from 'astronomy-engine';
import type { DashaNode, KundaliChart, PlanetId, SevenPlanetId } from './types';
import { SIGNS } from './constants';
import { getAllRawBodies, getAyanamsha, norm360 } from './ephemeris';
import {
  checkGocharVedha,
  computeDoubleTransitHouses,
  computeEffectivePlanetProfile,
} from './accuracyModifiers';
import { scoreDashaHarmony } from './dashas';
import { formatDateDMY } from '../utils/dateFormat';

export interface LifePredictorYear {
  year: number;
  overall: number; // 30..96
  career: number;
  money: number;
  love: number;
  health: number;
  band: 'Peak Period' | 'Supportive' | 'Balanced' | 'Needs Care';
  runningChapter: string;
  plainTheme: string;
  plainExplanation: string;
  scholarNote: string;
}

export type LifeEventCategory =
  | 'career'
  | 'marriage'
  | 'wealth'
  | 'relocation'
  | 'health'
  | 'education';

export interface PastEventEvaluation {
  date: string;
  category: LifeEventCategory;
  description: string;
  alignmentScore: number; // 35..98
  verdict: 'Strong Planetary Trigger' | 'Supportive Turning Point' | 'Resilient Growth Lesson';
  activeCyclePlain: string;
  plainExplanation: string;
  scholarBasis: string;
}

export interface BirthHighlightBullet {
  id: string;
  category: 'Career & Work' | 'Money & Assets' | 'Love & Family' | 'Mind & Wellbeing' | 'Timing Pattern';
  tone: 'Strength' | 'Opportunity' | 'Watch-Out';
  title: string;
  detail: string;
  scholarBasis: string;
}

const PLAIN_THEME: Record<PlanetId, string> = {
  Sun: 'Leadership, visibility & confidence',
  Moon: 'Home life, inner peace & intuition',
  Mars: 'Bold initiative, energy & property',
  Mercury: 'Learning, smart strategy & communication',
  Jupiter: 'Growth, mentors & prosperity',
  Venus: 'Relationships, harmony & comfort',
  Saturn: 'Discipline, career foundations & stamina',
  Rahu: 'Ambition, innovation & big shifts',
  Ketu: 'Deep focus, research & simplifying',
};

const CATEGORY_HOUSES: Record<LifeEventCategory, number[]> = {
  career: [10, 6, 11, 2],
  marriage: [7, 2, 11, 5],
  wealth: [2, 11, 4, 9],
  relocation: [12, 9, 4, 3],
  health: [1, 6, 8, 12],
  education: [4, 5, 9, 11],
};

function clamp(v: number, min = 30, max = 96): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function getDashaChainAtMs(
  dashas: DashaNode[],
  ms: number
): { md?: DashaNode; ad?: DashaNode; pd?: DashaNode } {
  const md =
    dashas.find((d) => ms >= d.startDate.getTime() && ms < d.endDate.getTime()) ??
    dashas[0];
  const ad =
    md?.children?.find((a) => ms >= a.startDate.getTime() && ms < a.endDate.getTime()) ??
    md?.children?.[0];
  const pd =
    ad?.children?.find((p) => ms >= p.startDate.getTime() && ms < p.endDate.getTime()) ??
    ad?.children?.[0];
  return { md, ad, pd };
}

function ishtaNetRatio(chart: KundaliChart, p: PlanetId): number {
  if (p === 'Rahu' || p === 'Ketu') return 0;
  const sb = chart.shadbala[p as SevenPlanetId];
  return (sb.ishtaPhala - sb.kashtaPhala) / 10; // roughly -4 .. +4
}

/**
 * VedAstro-style 10-year (or N-year) visual Life Predictor curve combining:
 * - Active Vimshottari MD + AD effective strength & Ishta/Kashta Phala
 * - Dasha lord harmony
 * - Outer-planet Jupiter/Saturn Gochar + Double Transit + SAV/BAV + Vedha
 */
export function computeMultiYearLifePredictor(
  natalChart: KundaliChart,
  startYear: number = new Date().getUTCFullYear() - 2,
  numYears = 10
): LifePredictorYear[] {
  const ayaType = natalChart.input.ayanamsha ?? 'lahiri';
  const useTrue = natalChart.input.useTrueNode ?? true;
  const lagnaSign = natalChart.ascendant.signIndex;
  const moonSign = natalChart.planets.Moon.signIndex;
  const pSigns = Object.fromEntries(
    natalChart.planetList.map((p) => [p.id, p.signIndex])
  ) as Record<PlanetId, number>;

  const years: LifePredictorYear[] = [];

  for (let i = 0; i < numYears; i++) {
    const year = startYear + i;
    const midDate = new Date(Date.UTC(year, 6, 1, 12, 0, 0));
    const ms = midDate.getTime();
    const { md, ad } = getDashaChainAtMs(natalChart.vimshottariDashas, ms);
    const mdPlanet = md?.planet ?? 'Sun';
    const adPlanet = ad?.planet ?? mdPlanet;

    const mdEff = computeEffectivePlanetProfile(natalChart, mdPlanet);
    const adEff = computeEffectivePlanetProfile(natalChart, adPlanet);
    const mdPos = natalChart.planets[mdPlanet];
    const adPos = natalChart.planets[adPlanet];

    const ishtaDelta = ishtaNetRatio(natalChart, adPlanet) * 1.6 + ishtaNetRatio(natalChart, mdPlanet) * 0.9;
    const harmony = scoreDashaHarmony(pSigns, mdPlanet, adPlanet);

    const t = Astronomy.MakeTime(midDate);
    const aya = getAyanamsha(t, ayaType).value;
    const raw = getAllRawBodies(t, useTrue);
    const jupSign = Math.floor(norm360(raw.Jupiter.tropicalLongitude - aya) / 30) % 12;
    const satSign = Math.floor(norm360(raw.Saturn.tropicalLongitude - aya) / 30) % 12;

    const jupHL = ((jupSign - lagnaSign + 12) % 12) + 1;
    const jupHM = ((jupSign - moonSign + 12) % 12) + 1;
    const satHM = ((satSign - moonSign + 12) % 12) + 1;

    const dtHouses = computeDoubleTransitHouses(lagnaSign, jupSign, satSign);
    const jupVedha = checkGocharVedha('Jupiter', jupHM, [
      { planet: 'Jupiter', houseFromMoon: jupHM },
      { planet: 'Saturn', houseFromMoon: satHM },
    ]);

    const jupGood = [2, 5, 7, 9, 11].includes(jupHM) || [1, 4, 5, 9, 10, 11].includes(jupHL);
    const satGood = [3, 6, 11].includes(satHM);
    const satTough = [12, 1, 2, 8].includes(satHM);
    const savAvg = (natalChart.ashtakavarga.sarva[jupSign] + natalChart.ashtakavarga.sarva[satSign]) / 2;

    let base =
      48 +
      (mdEff.effectiveScore - 5) * 2.3 +
      (adEff.effectiveScore - 5) * 3.1 +
      (harmony.score - 60) * 0.18 +
      ishtaDelta +
      (savAvg - 27) * 1.1;

    if (jupGood) base += jupVedha ? 4 : 8;
    if (satGood) base += 5;
    else if (satTough) base -= adPos.functionalNature === 'Yogakaraka' ? 2 : 6;
    if (dtHouses.some((h) => [1, 5, 9, 10, 11].includes(h))) base += 4;

    const hitsDomain = (houses: number[]) => {
      let d = 0;
      if (houses.includes(adPos.houseWholeSign) || adPos.housesRuled.some((h) => houses.includes(h))) d += 6;
      if (houses.includes(jupHL)) d += 5;
      if (houses.some((h) => dtHouses.includes(h))) d += 4;
      if ([6, 8, 12].includes(adPos.houseWholeSign) && !houses.includes(adPos.houseWholeSign)) d -= 3;
      return d;
    };

    const overall = clamp(base);
    const career = clamp(base + hitsDomain([10, 6, 11, 2]));
    const money = clamp(base + hitsDomain([2, 11, 5, 9]));
    const love = clamp(base + hitsDomain([7, 5, 4]) + ([5, 7, 11].includes(jupHL) ? 4 : 0));
    const health = clamp(
      base + (satTough ? -7 : 3) + ([6, 8, 12].includes(adPos.houseWholeSign) ? -5 : 4)
    );

    const band: LifePredictorYear['band'] =
      overall >= 74
        ? 'Peak Period'
        : overall >= 60
          ? 'Supportive'
          : overall >= 49
            ? 'Balanced'
            : 'Needs Care';

    const bestDomain =
      career >= money && career >= love
        ? 'career growth & visibility'
        : money >= love
          ? 'finances & long-term gains'
          : 'relationships & home harmony';

    const plainExplanation =
      band === 'Peak Period'
        ? `High tailwinds (${overall}/100) support bold progress — especially in ${bestDomain}, backed by ${PLAIN_THEME[adPlanet].toLowerCase()}.`
        : band === 'Supportive'
          ? `Supportive steady year (${overall}/100) emphasizing ${bestDomain}; consistent effort brings reliable results.`
          : band === 'Balanced'
            ? `Steady, practical year (${overall}/100) — focus on execution and building skills around ${PLAIN_THEME[adPlanet].toLowerCase()}.`
            : `Quieter, consolidation year (${overall}/100) — avoid overextending finances or rushing major gambles while patience matures.`;

    years.push({
      year,
      overall,
      career,
      money,
      love,
      health,
      band,
      runningChapter: `${mdPlanet} / ${adPlanet}`,
      plainTheme: `${PLAIN_THEME[adPlanet]}`,
      plainExplanation,
      scholarNote: `${mdPlanet} (${mdPos.dignity}) / ${adPlanet} (Eff ${adEff.effectiveScore.toFixed(1)}, Ishta-Kashta ${(ishtaNetRatio(natalChart, adPlanet) * 10).toFixed(1)}) · Jup H${jupHL}, Sat M${satHM}`,
    });
  }

  return years;
}

/**
 * Evaluates a user-entered past life milestone against the exact sky & Dasha timing on that date.
 */
export function evaluatePastEventAgainstChart(
  natalChart: KundaliChart,
  eventDateISO: string,
  category: LifeEventCategory,
  description: string
): PastEventEvaluation {
  const [y, m, d] = eventDateISO.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y || 2020, (m || 1) - 1, d || 1, 12, 0, 0));
  const ms = utcDate.getTime();
  const { md, ad, pd } = getDashaChainAtMs(natalChart.vimshottariDashas, ms);
  const houses = CATEGORY_HOUSES[category];

  const mdPlanet = md?.planet ?? 'Sun';
  const adPlanet = ad?.planet ?? mdPlanet;
  const pdPlanet = pd?.planet ?? adPlanet;

  const mdPos = natalChart.planets[mdPlanet];
  const adPos = natalChart.planets[adPlanet];
  const pdPos = natalChart.planets[pdPlanet];

  const ayaType = natalChart.input.ayanamsha ?? 'lahiri';
  const useTrue = natalChart.input.useTrueNode ?? true;
  const t = Astronomy.MakeTime(utcDate);
  const aya = getAyanamsha(t, ayaType).value;
  const raw = getAllRawBodies(t, useTrue);
  const jupSign = Math.floor(norm360(raw.Jupiter.tropicalLongitude - aya) / 30) % 12;
  const satSign = Math.floor(norm360(raw.Saturn.tropicalLongitude - aya) / 30) % 12;
  const lagnaSign = natalChart.ascendant.signIndex;

  const jupHL = ((jupSign - lagnaSign + 12) % 12) + 1;
  const satHL = ((satSign - lagnaSign + 12) % 12) + 1;
  const dtHouses = computeDoubleTransitHouses(lagnaSign, jupSign, satSign);

  let score = 46;
  const hits: string[] = [];

  if (houses.includes(adPos.houseWholeSign) || adPos.housesRuled.some((h) => houses.includes(h))) {
    score += 20;
    hits.push(`your sub-period highlighted ${category}`);
  }
  if (houses.includes(mdPos.houseWholeSign) || mdPos.housesRuled.some((h) => houses.includes(h))) {
    score += 12;
    hits.push(`your multi-year chapter supported this goal`);
  }
  if (houses.includes(pdPos.houseWholeSign) || pdPos.housesRuled.some((h) => houses.includes(h))) {
    score += 8;
  }
  if (houses.some((h) => dtHouses.includes(h))) {
    score += 12;
    hits.push(`both slow-moving outer timing waves activated this area simultaneously`);
  } else if (houses.includes(jupHL) || houses.includes(satHL)) {
    score += 7;
    hits.push(`major planetary movement crossed your ${category} sector`);
  }

  const finalScore = clamp(score, 38, 98);
  const verdict: PastEventEvaluation['verdict'] =
    finalScore >= 72
      ? 'Strong Planetary Trigger'
      : finalScore >= 56
        ? 'Supportive Turning Point'
        : 'Resilient Growth Lesson';

  const evDisplay = formatDateDMY(eventDateISO);
  return {
    date: eventDateISO,
    category,
    description: description.trim() || `${category} milestone`,
    alignmentScore: finalScore,
    verdict,
    activeCyclePlain: `${PLAIN_THEME[adPlanet]} (within ${PLAIN_THEME[mdPlanet].toLowerCase()})`,
    plainExplanation:
      hits.length > 0
        ? `Strong match (${finalScore}%): Around ${evDisplay}, ${hits.join(' and ')}, triggering real-world movement in ${category}.`
        : `Moderate match (${finalScore}%): That milestone (${evDisplay}) arrived under a quiet inner building phase (${PLAIN_THEME[adPlanet].toLowerCase()}) rather than an obvious surface spike — typical of foundational turning points.`,
    scholarBasis: `Dasha: ${mdPlanet}/${adPlanet}/${pdPlanet} · Jup H${jupHL}, Sat H${satHL} · DT H[${dtHouses.join(', ') || 'None'}] · Target H[${houses.join(', ')}]`,
  };
}

/**
 * Generates crisp, atomic rule-driven Birth Chart Highlights (HoroscopeDataList style)
 * sorted by strongest clarity and everyday relevance.
 */
export function computeBirthChartHighlights(
  chart: KundaliChart
): BirthHighlightBullet[] {
  const bullets: BirthHighlightBullet[] = [];
  const l10 = chart.planets[chart.bhavas[9].lord];
  const l10Eff = computeEffectivePlanetProfile(chart, l10.id);
  const l2 = chart.planets[chart.bhavas[1].lord];
  const l11 = chart.planets[chart.bhavas[10].lord];
  const l7 = chart.planets[chart.bhavas[6].lord];
  const moonEff = computeEffectivePlanetProfile(chart, 'Moon');

  // 1. Career highlight
  bullets.push({
    id: 'hl-career',
    category: 'Career & Work',
    tone: l10Eff.effectiveScore >= 6.4 ? 'Strength' : 'Opportunity',
    title:
      l10Eff.effectiveScore >= 6.4
        ? 'Natural Capacity for Visible Career Leadership'
        : 'Steady Craft Mastery & Late-Blooming Authority',
    detail:
      l10Eff.effectiveScore >= 6.4
        ? `${chart.input.name} carries strong natural backing for taking charge, earning respect from leadership, and building a clear public reputation.`
        : `Professional success grows through quiet expertise, patience in early roles, and consistent reliability that pays off strongly over time.`,
    scholarBasis: `10th Lord ${l10.id} (Eff ${l10Eff.effectiveScore}/10, ${l10.dignity}) in H${l10.houseWholeSign}`,
  });

  // 2. Wealth / Asset highlight
  const wealthConnected = l2.houseWholeSign === 11 || l11.houseWholeSign === 2 || chart.bhavas[10].savBindus >= 30;
  bullets.push({
    id: 'hl-wealth',
    category: 'Money & Assets',
    tone: wealthConnected ? 'Strength' : 'Opportunity',
    title: wealthConnected
      ? 'Strong Income & Long-Term Asset Multiplier'
      : 'Disciplined Saving Over Quick Speculation',
    detail: wealthConnected
      ? 'Your chart links earnings and savings closely, rewarding networking, multiple income channels, and steady wealth accumulation.'
      : 'Finances build most reliably through structured saving, skills, and vetted assets rather than high-risk market shortcuts.',
    scholarBasis: `H2 Lord ${l2.id} in H${l2.houseWholeSign} · H11 Lord ${l11.id} in H${l11.houseWholeSign} (SAV ${chart.bhavas[10].savBindus})`,
  });

  // 3. Relationship highlight
  const venEff = computeEffectivePlanetProfile(chart, 'Venus');
  const partnerWarm = venEff.effectiveScore >= 6.0 && [1, 2, 4, 5, 7, 9, 11].includes(l7.houseWholeSign);
  bullets.push({
    id: 'hl-love',
    category: 'Love & Family',
    tone: partnerWarm ? 'Strength' : 'Watch-Out',
    title: partnerWarm
      ? 'Supportive Partnerships & Emotional Warmth'
      : 'Independent Standards — Clear Communication Key',
    detail: partnerWarm
      ? 'Close relationships bring genuine companionship, loyalty, and mutual growth when time is protected together.'
      : 'You value fairness and personal space in close bonds; speaking openly early prevents small misunderstandings from lingering.',
    scholarBasis: `7th Lord ${l7.id} in H${l7.houseWholeSign} · Venus Eff ${venEff.effectiveScore}/10 (${chart.planets.Venus.dignity})`,
  });

  // 4. Mind / Resilience highlight
  bullets.push({
    id: 'hl-mind',
    category: 'Mind & Wellbeing',
    tone: moonEff.effectiveScore >= 6.0 ? 'Strength' : 'Watch-Out',
    title:
      moonEff.effectiveScore >= 6.0
        ? 'Emotionally Grounded Under Everyday Pressure'
        : 'Protect Sleep & Boundaries Against Overthinking',
    detail:
      moonEff.effectiveScore >= 6.0
        ? 'Your emotional compass recovers well from stressful weeks, helping you make calm practical choices.'
        : 'Deep sensitivity gives great intuition, but irregular sleep or carrying others’ stress quickly drains physical stamina.',
    scholarBasis: `Moon in ${chart.planets.Moon.signName} H${chart.planets.Moon.houseWholeSign} (Eff ${moonEff.effectiveScore}/10)`,
  });

  // 5. Peak SAV zone (Golden opportunity zone)
  const bestSav = [...chart.bhavas].sort((a, b) => b.savBindus - a.savBindus)[0];
  if (bestSav) {
    bullets.push({
      id: 'hl-sav',
      category: 'Timing Pattern',
      tone: 'Opportunity',
      title: `Natural Powerhouse Zone in ${SIGNS[bestSav.signIndex].name}`,
      detail: `Whenever major good cycles cross your strongest personal zone, progress flows with noticeably less friction.`,
      scholarBasis: `Highest SAV House H${bestSav.house} (${bestSav.savBindus} bindus) in ${SIGNS[bestSav.signIndex].name}`,
    });
  }

  // 6. Top Yoga or Ishta/Kashta leader
  const strongYogas = chart.yogas.filter(
    (y) => y.strength === 'Strong' && y.category !== 'Dosha' && y.category !== 'Arishta & Cancellation'
  );
  if (strongYogas.length > 0) {
    const topY = strongYogas[0];
    bullets.push({
      id: 'hl-yoga',
      category: 'Timing Pattern',
      tone: 'Strength',
      title: `Built-In Advantage: ${topY.name}`,
      detail: topY.interpretation,
      scholarBasis: `${topY.category} (${topY.planets.join(' · ')})`,
    });
  }

  // 7. Krantisamya declination parallel note if present
  if (chart.krantisamya && chart.krantisamya.length > 0) {
    const k0 = chart.krantisamya[0];
    bullets.push({
      id: 'hl-kranti',
      category: 'Timing Pattern',
      tone: k0.kind === 'Parallel' ? 'Opportunity' : 'Watch-Out',
      title: `Hidden Sympathy Between Two Core Drives`,
      detail: `Two distinct sides of your personality naturally reinforce each other behind the scenes even when they look separate on paper.`,
      scholarBasis: `${k0.planetA} & ${k0.planetB} ${k0.kind} (${k0.orb}° orb)`,
    });
  }

  // 8. Saturn caution/maturity marker
  const satEff = computeEffectivePlanetProfile(chart, 'Saturn');
  bullets.push({
    id: 'hl-saturn',
    category: 'Career & Work',
    tone: satEff.effectiveScore >= 5.5 ? 'Opportunity' : 'Watch-Out',
    title: 'Long-Term Consistency Wins Every Time',
    detail:
      'Shortcuts rarely stick in your chart — steady routines, kept promises, and patience around delays build lasting rewards that others envy later.',
    scholarBasis: `Saturn in H${chart.planets.Saturn.houseWholeSign} (Eff ${satEff.effectiveScore}/10, ${chart.planets.Saturn.functionalNature})`,
  });

  return bullets;
}
