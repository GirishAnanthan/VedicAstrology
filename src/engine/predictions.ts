import type {
  DashaNode,
  KundaliChart,
  PlanetId,
  PlanetPosition,
  SevenPlanetId,
} from '../engine/types';
import { NAKSHATRAS, PLANET_META, SIGNS } from '../engine/constants';
import {
  BHAVA_METADATA,
  LAGNA_PROFILES,
  PLANET_REMEDIES,
  getPlanetInHouseReading,
  type RemedyProfile,
} from '../knowledge/interpretations';
import {
  computeEffectivePlanetProfile,
  synthesizeHouseAspectAndYuti,
} from './accuracyModifiers';

export interface DomainReading {
  id: string;
  title: string;
  sanskrit: string;
  rating: 'Exceptional' | 'Strong' | 'Balanced' | 'Developing';
  keyFactors: string[];
  summary: string;
}

export interface BhavaReading {
  house: number;
  title: string;
  sanskrit: string;
  signName: string;
  lord: PlanetId;
  lordHouse: number;
  lordDignity: string;
  savBindus: number;
  bhavaRupas: number;
  strengthLabel: 'Very Strong' | 'Strong' | 'Moderate' | 'Needs Care';
  synthesis: string;
}

export interface DashaPrediction {
  mahadasha: DashaNode;
  antardasha: DashaNode | null;
  pratyantardasha: DashaNode | null;
  combinedTone: 'Very Supportive' | 'Steady Growth' | 'Mixed & Changing' | 'Patience Needed';
  mdAnalysis: string;
  adAnalysis: string;
  relationshipNote: string;
  actionGuidance: string;
}

export interface TransitAnalysisItem {
  planet: PlanetId;
  transitSign: string;
  transitDegree: number;
  houseFromMoon: number;
  houseFromLagna: number;
  isFavorableFromMoon: boolean;
  vedhaBlockedBy: PlanetId | null;
  bavBindusInSign: number | null;
  savBindusInSign: number;
  interpretation: string;
}

export interface UpayaRecommendation {
  planet: PlanetId;
  reason: string;
  gemstoneAllowed: boolean;
  gemstoneNote: string;
  remedy: RemedyProfile;
}

export interface FullReading {
  coreIdentity: string;
  domains: DomainReading[];
  bhavaReadings: BhavaReading[];
  activeDasha: DashaPrediction | null;
  upayas: UpayaRecommendation[];
}

function dignityScore(d: PlanetPosition['dignity']): number {
  switch (d) {
    case 'Exalted': return 5;
    case 'Moolatrikona': return 4.5;
    case 'Own Sign': return 4;
    case 'Great Friend': return 3.5;
    case 'Friend': return 3;
    case 'Neutral': return 2;
    case 'Enemy': return 1;
    case 'Great Enemy': return 0.5;
    case 'Debilitated': return 0;
  }
}

function plainDignity(d: PlanetPosition['dignity']): string {
  switch (d) {
    case 'Exalted': return 'at peak strength';
    case 'Moolatrikona': return 'very strong';
    case 'Own Sign': return 'comfortable and strong';
    case 'Great Friend': return 'well-supported';
    case 'Friend': return 'supported';
    case 'Neutral': return 'balanced';
    case 'Enemy': return 'having to work harder';
    case 'Great Enemy': return 'under tension';
    case 'Debilitated': return 'challenging on the surface, pushing inner growth';
  }
}

function getRating(score: number): DomainReading['rating'] {
  if (score >= 4.2) return 'Exceptional';
  if (score >= 3.2) return 'Strong';
  if (score >= 2.2) return 'Balanced';
  return 'Developing';
}

function areaFocus(house: number): string {
  return BHAVA_METADATA[house].themes.slice(0, 2).join(' and ').toLowerCase();
}

export function synthesizeChartReading(chart: KundaliChart): FullReading {
  const asc = chart.ascendant;
  const lagnaMeta = LAGNA_PROFILES[asc.signIndex];
  const lagnaLord = chart.planets[asc.lord];
  const moon = chart.planets.Moon;
  const sun = chart.planets.Sun;
  const moonNak = NAKSHATRAS[moon.nakshatraIndex];
  const ak = chart.jaiminiKarakas[0];

  const coreIdentity =
    `With ${asc.signName} rising, you come across as ${lagnaMeta.archetype.toLowerCase()}. ` +
    `Your chart’s main guiding planet (${lagnaLord.id}) is ${plainDignity(lagnaLord.dignity)} and focuses your energy on ${areaFocus(lagnaLord.houseWholeSign)}. ` +
    `Emotionally, your Moon in ${moon.signName} gives you a temperament shaped by ${moonNak.essence.toLowerCase()} ` +
    `At a deeper level, ${ak.planet} acts as your core soul driver, nudging you to grow through ${PLANET_META[ak.planet].karakatva.toLowerCase()}.`;

  // 12 House Readings in plain English
  const bhavaReadings: BhavaReading[] = chart.bhavas.map((b) => {
    const meta = BHAVA_METADATA[b.house];
    const lordPos = chart.planets[b.lord];
    const rupas = chart.bhavabala[b.house - 1]?.totalRupas ?? 7;
    const sav = b.savBindus;

    const aspectMod = synthesizeHouseAspectAndYuti(chart, b.house);
    const lordEff = computeEffectivePlanetProfile(chart, b.lord);

    let strengthScore = 0;
    if (sav >= 30) strengthScore += 2;
    else if (sav >= 26) strengthScore += 1;
    if ([1, 4, 5, 7, 9, 10, 11].includes(b.lordHouse)) strengthScore += 1;
    if (lordEff.effectiveScore >= 6.0) strengthScore += 1;
    else if (lordEff.effectiveScore <= 3.6) strengthScore -= 1;
    if (rupas >= 7.5) strengthScore += 1;
    strengthScore += Math.round(aspectMod.netDelta);

    const strengthLabel: BhavaReading['strengthLabel'] =
      strengthScore >= 4 ? 'Very Strong' : strengthScore >= 3 ? 'Strong' : strengthScore >= 1 ? 'Moderate' : 'Needs Care';

    const occText =
      b.occupants.length > 0
        ? `${b.occupants.join(' and ')} sit directly in this area of your chart. ${b.occupants.map((p) => getPlanetInHouseReading(p, b.house)).join(' ')}`
        : `No planets sit directly here, so this part of life is steered mainly by ${b.lord} (which brings in themes of ${areaFocus(b.lordHouse)}).`;

    const supportNote =
      sav >= 30
        ? 'Overall natural support for this area is very high, so results tend to come smoothly.'
        : sav >= 25
          ? 'This area has steady, reliable support.'
          : 'This area rewards patience, planning, and choosing the right timing.';

    return {
      house: b.house,
      title: meta.name,
      sanskrit: meta.sanskrit,
      signName: SIGNS[b.signIndex].name,
      lord: b.lord,
      lordHouse: b.lordHouse,
      lordDignity: lordPos.dignity,
      savBindus: sav,
      bhavaRupas: rupas,
      strengthLabel,
      synthesis: `Focuses on ${meta.themes.join(', ').toLowerCase()}. Its guiding planet ${b.lord} is ${plainDignity(lordPos.dignity)} (${lordEff.label}; D-9: ${lordEff.d9Dignity}). ${occText}${aspectMod.modifierSummary ? ' ' + aspectMod.modifierSummary : ''} ${supportNote}`,
    };
  });

  // 6 Life Domain Readings in plain English
  const h10 = chart.bhavas[9];
  const l10 = chart.planets[h10.lord];
  const d10Asc = SIGNS[chart.vargas.D10.ascendantSignIndex].name;
  const careerScore =
    dignityScore(l10.dignity) * 0.5 +
    (h10.savBindus >= 28 ? 1.5 : 0.8) +
    ([1, 4, 5, 7, 9, 10, 11].includes(l10.houseWholeSign) ? 1.2 : 0.5);
  const careerDomain: DomainReading = {
    id: 'career',
    title: 'Career, Purpose & Reputation',
    sanskrit: 'What drives your professional growth',
    rating: getRating(careerScore),
    keyFactors: [
      `Career planet ${l10.id} is ${plainDignity(l10.dignity)}`,
      `Focuses on ${areaFocus(l10.houseWholeSign)}`,
      `Career sub-chart: ${d10Asc}`,
    ],
    summary:
      `Your professional path is shaped by ${SIGNS[h10.signIndex].name} qualities and guided by ${l10.id}, which is ${plainDignity(l10.dignity)} and links your career to ${areaFocus(l10.houseWholeSign)}. ` +
      `${h10.occupants.length ? `Having ${h10.occupants.join(' and ')} directly in your career zone adds visible momentum and distinct strengths to your public role. ` : ''}` +
      `Your career strength also aligns naturally with ${chart.jaiminiKarakas[1].planet} qualities: ${PLANET_META[chart.jaiminiKarakas[1].planet].karakatva.toLowerCase()}.`,
  };

  const h2 = chart.bhavas[1];
  const h11 = chart.bhavas[10];
  const l2 = chart.planets[h2.lord];
  const l11 = chart.planets[h11.lord];
  const jup = chart.planets.Jupiter;
  const wealthScore =
    (dignityScore(l2.dignity) + dignityScore(l11.dignity)) * 0.35 +
    (h11.savBindus >= 28 ? 1.2 : 0.6) +
    (chart.yogas.some((y) => y.category === 'Dhana Yoga') ? 1.0 : 0.3);
  const wealthDomain: DomainReading = {
    id: 'wealth',
    title: 'Money, Savings & Property',
    sanskrit: 'How you earn, save, and build assets',
    rating: getRating(wealthScore),
    keyFactors: [
      `Savings planet ${l2.id}: ${plainDignity(l2.dignity)}`,
      `Income planet ${l11.id}: ${plainDignity(l11.dignity)}`,
      h11.savBindus >= 30 ? 'Strong natural income flow' : 'Steady income potential',
    ],
    summary:
      `Your financial stability comes from how your savings planet (${l2.id}, ${plainDignity(l2.dignity)}) works with your income planet (${l11.id}, connected to ${areaFocus(l11.houseWholeSign)}). ` +
      `${h11.savBindus >= 30 ? 'Your chart shows strong natural support for steady earnings and meeting financial goals. ' : ''}` +
      `Jupiter, the planet of abundance, helps you grow long-term assets best through ${areaFocus(jup.houseWholeSign)}.`,
  };

  const h7 = chart.bhavas[6];
  const l7 = chart.planets[h7.lord];
  const ven = chart.planets.Venus;
  const dk = chart.jaiminiKarakas[6];
  const d9Asc = SIGNS[chart.vargas.D9.ascendantSignIndex].name;
  const relScore =
    dignityScore(l7.dignity) * 0.45 +
    dignityScore(ven.dignity) * 0.35 +
    (h7.savBindus >= 26 ? 1.0 : 0.5);
  const relDomain: DomainReading = {
    id: 'relationships',
    title: 'Marriage, Love & Partnerships',
    sanskrit: 'What you seek and build in close bonds',
    rating: getRating(relScore),
    keyFactors: [
      `Partnership planet ${l7.id}: ${plainDignity(l7.dignity)}`,
      `Venus (love & harmony): ${plainDignity(ven.dignity)}`,
      `Partner style influenced by ${dk.planet}`,
    ],
    summary:
      `In committed relationships, you value ${SIGNS[h7.signIndex].name.toLowerCase()} qualities, with ${l7.id} (${plainDignity(l7.dignity)}) connecting partnership to ${areaFocus(l7.houseWholeSign)}. ` +
      `Your long-term marriage pattern (${d9Asc} influence) matures smoothly over time, and you tend to attract partners who express ${dk.planet} traits such as ${PLANET_META[dk.planet].karakatva.split(',')[0].toLowerCase()} and ${PLANET_META[dk.planet].karakatva.split(',')[1]?.trim().toLowerCase() || 'authenticity'}.`,
  };

  const h5 = chart.bhavas[4];
  const l5 = chart.planets[h5.lord];
  const mer = chart.planets.Mercury;
  const eduScore =
    dignityScore(l5.dignity) * 0.4 +
    dignityScore(mer.dignity) * 0.4 +
    (chart.shadbala.Mercury.isStrong ? 1.0 : 0.4);
  const eduDomain: DomainReading = {
    id: 'education',
    title: 'Learning, Intellect & Creativity',
    sanskrit: 'How you think, study, and create',
    rating: getRating(eduScore),
    keyFactors: [
      `Creativity planet ${l5.id}: ${plainDignity(l5.dignity)}`,
      `Mercury (mind & speech): ${chart.shadbala.Mercury.isStrong ? 'Strong' : 'Balanced'}`,
      `Higher study flavor: ${SIGNS[chart.vargas.D24.ascendantSignIndex].name}`,
    ],
    summary:
      `Your thinking style blends ${l5.id} (linked to ${areaFocus(l5.houseWholeSign)}) with Mercury’s focus on ${areaFocus(mer.houseWholeSign)}. ` +
      `You learn best when practical, hands-on technique is paired with big-picture meaning.`,
  };

  const h1 = chart.bhavas[0];
  const h6 = chart.bhavas[5];
  const h8 = chart.bhavas[7];
  const healthScore =
    dignityScore(lagnaLord.dignity) * 0.4 +
    dignityScore(sun.dignity) * 0.3 +
    (chart.shadbala.Sun.isStrong ? 0.8 : 0.4) +
    (h1.savBindus >= 28 ? 0.8 : 0.4);
  const healthDomain: DomainReading = {
    id: 'health',
    title: 'Health, Energy & Resilience',
    sanskrit: 'Physical stamina and wellbeing habits',
    rating: getRating(healthScore),
    keyFactors: [
      `Vitality planet ${lagnaLord.id}: ${plainDignity(lagnaLord.dignity)}`,
      `Sun (core energy): ${plainDignity(sun.dignity)}`,
      h1.savBindus >= 28 ? 'Strong natural physical resilience' : 'Benefits from steady routines',
    ],
    summary:
      `${lagnaMeta.bodyConstitution} Overall stamina rests on ${lagnaLord.id} (${plainDignity(lagnaLord.dignity)}) and the Sun (${plainDignity(sun.dignity)}). ` +
      `Keeping consistent sleep, hydration, and stress-release habits protects you during busier or more demanding ${h6.lord} and ${h8.lord} periods.`,
  };

  const h9 = chart.bhavas[8];
  const ket = chart.planets.Ketu;
  const spirScore =
    dignityScore(chart.planets[h9.lord].dignity) * 0.4 +
    dignityScore(jup.dignity) * 0.4 +
    ([1, 4, 5, 8, 9, 12].includes(ket.houseWholeSign) ? 1.1 : 0.5);
  const spirDomain: DomainReading = {
    id: 'spirituality',
    title: 'Purpose, Wisdom & Inner Peace',
    sanskrit: 'Beliefs, intuition, and spiritual growth',
    rating: getRating(spirScore),
    keyFactors: [
      `Wisdom planet ${h9.lord} focuses on ${areaFocus(h9.lordHouse)}`,
      `Intuition guided through ${areaFocus(ket.houseWholeSign)}`,
      `Soul guide: ${ak.planet}`,
    ],
    summary:
      `Your inner sense of meaning draws on ${SIGNS[h9.signIndex].name} ideals and quiet intuitive insight around ${areaFocus(ket.houseWholeSign)}. ` +
      `You feel most at peace when living by clear ethics and making space for quiet reflection or service.`,
  };

  // Current Life Chapter (Active Dasha) in plain English
  const activeMD = chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0];
  const activeAD = activeMD?.children?.find((d) => d.isCurrent) ?? activeMD?.children?.[0] ?? null;
  const activePD = activeAD?.children?.find((d) => d.isCurrent) ?? activeAD?.children?.[0] ?? null;

  let activeDasha: DashaPrediction | null = null;
  if (activeMD) {
    const mdP = chart.planets[activeMD.planet];
    const adP = activeAD ? chart.planets[activeAD.planet] : mdP;
    const relHouse = ((adP.signIndex - mdP.signIndex + 12) % 12) + 1;

    let relationshipNote = `Your shorter ${adP.id} chapter works alongside your broader ${mdP.id} chapter. `;
    let tone: DashaPrediction['combinedTone'] = 'Steady Growth';

    if ([1, 5, 9, 4, 7, 10, 11].includes(relHouse)) {
      relationshipNote += 'These two planetary influences cooperate smoothly, making it easier to see real progress.';
      tone = mdP.functionalNature === 'Yogakaraka' || mdP.functionalNature === 'Benefic' ? 'Very Supportive' : 'Steady Growth';
    } else if ([6, 8, 12].includes(relHouse)) {
      relationshipNote += 'These two energies pull in slightly different directions, asking you to stay flexible and pace yourself.';
      tone = 'Mixed & Changing';
    } else {
      relationshipNote += 'They work together moderately well, rewarding steady step-by-step effort.';
    }

    if (
      mdP.functionalNature === 'Malefic' &&
      [6, 8, 12].includes(mdP.houseWholeSign) &&
      adP.functionalNature === 'Malefic'
    ) {
      tone = 'Patience Needed';
    }

    const mdAreas = mdP.housesRuled.length
      ? mdP.housesRuled.map((h) => areaFocus(h)).join(' and ')
      : areaFocus(mdP.houseWholeSign);
    const adAreas = adP.housesRuled.length
      ? adP.housesRuled.map((h) => areaFocus(h)).join(' and ')
      : areaFocus(adP.houseWholeSign);

    activeDasha = {
      mahadasha: activeMD,
      antardasha: activeAD,
      pratyantardasha: activePD,
      combinedTone: tone,
      mdAnalysis: `You are in a major ${mdP.id} life chapter (${mdP.dignity.toLowerCase()}). Its main spotlight is on ${mdAreas}, plus ${areaFocus(mdP.houseWholeSign)}.`,
      adAnalysis: activeAD
        ? `Within that, your current ${adP.id} sub-chapter brings day-to-day focus onto ${adAreas} and ${areaFocus(adP.houseWholeSign)}.`
        : '',
      relationshipNote,
      actionGuidance:
        tone === 'Very Supportive'
          ? 'This is a favorable window to take initiative, step into leadership, and commit to meaningful long-term goals.'
          : tone === 'Steady Growth'
            ? 'Focus on consistent daily execution in the life areas highlighted above — steady progress compounds well now.'
            : 'Take a measured, patient pace: prioritize health, clear agreements, and thoughtful planning rather than rushing.',
    };
  }

  // Supportive Practices & Remedies in plain English
  const upayas: UpayaRecommendation[] = [];
  const lagnaStrength = chart.shadbala[lagnaLord.id as SevenPlanetId];
  upayas.push({
    planet: lagnaLord.id,
    reason: `Supporting your main guiding planet (${lagnaLord.id}) boosts overall confidence, health, and clarity (${lagnaStrength ? `${lagnaStrength.totalRupas} strength units` : ''}).`,
    gemstoneAllowed: true,
    gemstoneNote: `${PLANET_REMEDIES[lagnaLord.id].gemstone} is traditionally safe and supportive for your ${asc.signName} rising chart.`,
    remedy: PLANET_REMEDIES[lagnaLord.id],
  });

  const trikonaCandidates = [chart.bhavas[4].lord, chart.bhavas[8].lord].filter(
    (p, idx, arr) => p !== lagnaLord.id && arr.indexOf(p) === idx
  );
  for (const p of trikonaCandidates.slice(0, 1)) {
    const pos = chart.planets[p];
    const isSafeGem = pos.functionalNature === 'Yogakaraka' || pos.functionalNature === 'Benefic';
    upayas.push({
      planet: p,
      reason: `Supporting ${p} helps unlock better luck, wise judgment, and smoother opportunities.`,
      gemstoneAllowed: isSafeGem,
      gemstoneNote: isSafeGem
        ? `${PLANET_REMEDIES[p].gemstone} is well-suited to your chart if you choose to wear a stone.`
        : `Stick to prayers, kindness, and daily habits rather than wearing a gemstone for ${p}.`,
      remedy: PLANET_REMEDIES[p],
    });
  }

  if (activeMD && !upayas.some((u) => u.planet === activeMD.planet)) {
    const mdPos = chart.planets[activeMD.planet];
    const safeGem = mdPos.functionalNature === 'Yogakaraka' || mdPos.functionalNature === 'Benefic';
    upayas.push({
      planet: activeMD.planet,
      reason: `${activeMD.planet} governs your current major life chapter, so staying aligned with its energy brings smoother days.`,
      gemstoneAllowed: safeGem,
      gemstoneNote: safeGem
        ? `${PLANET_REMEDIES[activeMD.planet].gemstone} can be helpful after a brief trial.`
        : `Avoid wearing ${PLANET_REMEDIES[activeMD.planet].gemstone} for your rising sign; use prayer, charity, and daily mindset practices instead.`,
      remedy: PLANET_REMEDIES[activeMD.planet],
    });
  }

  return {
    coreIdentity,
    domains: [careerDomain, wealthDomain, relDomain, eduDomain, healthDomain, spirDomain],
    bhavaReadings,
    activeDasha,
    upayas,
  };
}

const GOCHAR_FAVORABLE: Record<PlanetId, Record<number, number | null>> = {
  Sun: { 3: 9, 6: 12, 10: 4, 11: 5 },
  Moon: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  Mars: { 3: 12, 6: 9, 11: 5 },
  Mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Venus: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  Saturn: { 3: 12, 6: 9, 11: 5 },
  Rahu: { 3: 12, 6: 9, 11: 5 },
  Ketu: { 3: 12, 6: 9, 11: 5 },
};

export function analyzeTransits(
  natalChart: KundaliChart,
  transitChart: KundaliChart
): TransitAnalysisItem[] {
  const natalMoonSign = natalChart.planets.Moon.signIndex;
  const natalAscSign = natalChart.ascendant.signIndex;

  const transitMoonHouses = new Map<number, PlanetId[]>();
  for (const tp of transitChart.planetList) {
    const h = ((tp.signIndex - natalMoonSign + 12) % 12) + 1;
    const arr = transitMoonHouses.get(h) || [];
    arr.push(tp.id);
    transitMoonHouses.set(h, arr);
  }

  return transitChart.planetList.map((tp) => {
    const houseFromMoon = ((tp.signIndex - natalMoonSign + 12) % 12) + 1;
    const houseFromLagna = ((tp.signIndex - natalAscSign + 12) % 12) + 1;
    const favMap = GOCHAR_FAVORABLE[tp.id];
    const isFavorableFromMoon = Object.prototype.hasOwnProperty.call(favMap, houseFromMoon);

    let vedhaBlockedBy: PlanetId | null = null;
    if (isFavorableFromMoon) {
      const vedhaHouse = favMap[houseFromMoon];
      if (vedhaHouse) {
        const blockers = (transitMoonHouses.get(vedhaHouse) || []).filter((other) => {
          if ((tp.id === 'Sun' && other === 'Saturn') || (tp.id === 'Saturn' && other === 'Sun'))
            return false;
          if ((tp.id === 'Moon' && other === 'Mercury') || (tp.id === 'Mercury' && other === 'Moon'))
            return false;
          return other !== tp.id;
        });
        if (blockers.length > 0) vedhaBlockedBy = blockers[0];
      }
    }

    const savBindusInSign = natalChart.ashtakavarga.sarva[tp.signIndex];
    const bavBindusInSign =
      tp.id !== 'Rahu' && tp.id !== 'Ketu'
        ? natalChart.ashtakavarga.bhinna[tp.id as SevenPlanetId][tp.signIndex]
        : null;

    const areaText = areaFocus(houseFromLagna);
    let interpretation = '';
    if (isFavorableFromMoon && !vedhaBlockedBy) {
      interpretation = `Very supportive current movement — boosts ${areaText} smoothly.`;
    } else if (isFavorableFromMoon && vedhaBlockedBy) {
      interpretation = `Generally helpful for ${areaText}, though slowed slightly by ${vedhaBlockedBy}'s current position.`;
    } else {
      interpretation = `Passing through your area of ${areaText}; steady, patient effort works best.`;
    }
    if (bavBindusInSign !== null) {
      interpretation +=
        bavBindusInSign >= 5
          ? ' Strong natural backing here.'
          : bavBindusInSign <= 2
            ? ' Take extra care with decisions here.'
            : '';
    }

    return {
      planet: tp.id,
      transitSign: tp.signName,
      transitDegree: tp.degreeInSign,
      houseFromMoon,
      houseFromLagna,
      isFavorableFromMoon,
      vedhaBlockedBy,
      bavBindusInSign,
      savBindusInSign,
      interpretation,
    };
  });
}
