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
  getActiveYogasForPlanets,
  synthesizeHouseAspectAndYuti,
} from './accuracyModifiers';
import { getDignityInSign } from './vargas';

export interface DomainReading {
  id: string;
  title: string;
  sanskrit: string;
  score: number; // 0..100 holistic calibrated score
  rating: 'Exceptional' | 'Strong' | 'Balanced' | 'Developing';
  keyFactors: string[];
  scoreDrivers: string[];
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

function getRatingFromPct(pct: number): DomainReading['rating'] {
  if (pct >= 78) return 'Exceptional';
  if (pct >= 62) return 'Strong';
  if (pct >= 46) return 'Balanced';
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

  // Active MD/AD planets for domain timing resonance
  const curMD = chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0];
  const curAD = curMD?.children?.find((d) => d.isCurrent) ?? curMD?.children?.[0] ?? null;
  const activeDashaPlanets = new Set<PlanetId>(
    [curMD?.planet, curAD?.planet].filter((p): p is PlanetId => Boolean(p))
  );

  const d1SignsMap = Object.fromEntries(
    chart.planetList.map((p) => [p.id, p.signIndex])
  ) as Record<PlanetId, number>;

  const vargaBonus = (pid: PlanetId, vargaId: 'D4' | 'D9' | 'D10' | 'D24' | 'D27'): { delta: number; note: string } => {
    const vSign = chart.vargas[vargaId].planetSigns[pid];
    const dig = getDignityInSign(pid, vSign, null, d1SignsMap).dignity;
    if (dig === 'Exalted' || dig === 'Moolatrikona' || dig === 'Own Sign') {
      return { delta: 7, note: `${pid} ${dig} in ${vargaId}` };
    }
    if (dig === 'Debilitated') {
      return { delta: -6, note: `${pid} cautious in ${vargaId}` };
    }
    return { delta: 1, note: `${pid} steady in ${vargaId}` };
  };

  const clampPct = (n: number) => Math.max(25, Math.min(98, Math.round(n)));

  // 6 Life Domain Readings using holistic EffectivePlanetProfile + Yogas + Vargas + Dasha resonance
  const h10 = chart.bhavas[9];
  const l10 = chart.planets[h10.lord];
  const l10Eff = computeEffectivePlanetProfile(chart, l10.id);
  const careerYogas = getActiveYogasForPlanets(chart, [l10.id, ...h10.occupants]).filter(
    (y) => y.category === 'Raja Yoga' || y.category === 'Pancha Mahapurusha' || y.polarity === 'Cancelled'
  );
  const d10Bonus = vargaBonus(l10.id, 'D10');
  const h10Aspect = synthesizeHouseAspectAndYuti(chart, 10);
  const d10Asc = SIGNS[chart.vargas.D10.ascendantSignIndex].name;
  const careerDashaBoost = activeDashaPlanets.has(l10.id) || h10.occupants.some((o) => activeDashaPlanets.has(o)) ? 6 : 0;
  const careerPct = clampPct(
    36 +
      l10Eff.effectiveScore * 3.8 +
      (h10.savBindus >= 28 ? 8 : 3) +
      ([1, 4, 5, 7, 9, 10, 11].includes(l10.houseWholeSign) ? 7 : 2) +
      Math.min(10, careerYogas.length * 4) +
      d10Bonus.delta +
      h10Aspect.netDelta * 3 +
      careerDashaBoost
  );
  const careerDrivers = [
    `${l10.id} effective ${l10Eff.effectiveScore}/10 (${l10Eff.label})`,
    d10Bonus.note,
    ...(careerYogas.length > 0 ? [`${careerYogas[0].name} active`] : []),
    ...(careerDashaBoost > 0 ? [`Activated by current ${curMD?.planet}/${curAD?.planet ?? ''} Dasha`] : []),
  ];
  const careerDomain: DomainReading = {
    id: 'career',
    title: 'Career, Purpose & Reputation',
    sanskrit: 'What drives your professional growth',
    score: careerPct,
    rating: getRatingFromPct(careerPct),
    keyFactors: [
      `Career planet ${l10.id}: ${l10Eff.label} (${l10Eff.effectiveScore}/10)`,
      `Focuses on ${areaFocus(l10.houseWholeSign)}`,
      `Career sub-chart: ${d10Asc}`,
    ],
    scoreDrivers: careerDrivers,
    summary:
      `Your professional path is shaped by ${SIGNS[h10.signIndex].name} qualities and guided by ${l10.id}, which scores ${l10Eff.effectiveScore}/10 overall (${l10Eff.label.toLowerCase()}) and links your career to ${areaFocus(l10.houseWholeSign)}. ` +
      `${h10.occupants.length ? `Having ${h10.occupants.join(' and ')} directly in your career zone adds visible momentum and distinct strengths to your public role. ` : ''}` +
      `${careerYogas.length > 0 ? `Your chart also activates ${careerYogas[0].name}, elevating long-term leadership potential. ` : ''}` +
      `Your career strength aligns naturally with ${chart.jaiminiKarakas[1].planet} qualities: ${PLANET_META[chart.jaiminiKarakas[1].planet].karakatva.toLowerCase()}.`,
  };

  const h2 = chart.bhavas[1];
  const h11 = chart.bhavas[10];
  const l2 = chart.planets[h2.lord];
  const l11 = chart.planets[h11.lord];
  const jup = chart.planets.Jupiter;
  const l2Eff = computeEffectivePlanetProfile(chart, l2.id);
  const l11Eff = computeEffectivePlanetProfile(chart, l11.id);
  const jupEff = computeEffectivePlanetProfile(chart, 'Jupiter');
  const dhanaYogas = getActiveYogasForPlanets(chart, [l2.id, l11.id, 'Jupiter']).filter(
    (y) => y.category === 'Dhana Yoga' || y.category === 'Raja Yoga'
  );
  const d4Bonus = vargaBonus(l11.id, 'D4');
  const wealthDashaBoost = activeDashaPlanets.has(l2.id) || activeDashaPlanets.has(l11.id) ? 5 : 0;
  const wealthPct = clampPct(
    32 +
      (l2Eff.effectiveScore + l11Eff.effectiveScore) * 2.2 +
      jupEff.effectiveScore * 1.1 +
      (h11.savBindus >= 28 ? 8 : 3) +
      Math.min(10, dhanaYogas.length * 4) +
      d4Bonus.delta +
      wealthDashaBoost
  );
  const wealthDomain: DomainReading = {
    id: 'wealth',
    title: 'Money, Savings & Property',
    sanskrit: 'How you earn, save, and build assets',
    score: wealthPct,
    rating: getRatingFromPct(wealthPct),
    keyFactors: [
      `Savings planet ${l2.id}: ${l2Eff.label} (${l2Eff.effectiveScore}/10)`,
      `Income planet ${l11.id}: ${l11Eff.label} (${l11Eff.effectiveScore}/10)`,
      h11.savBindus >= 30 ? 'Strong natural income flow' : 'Steady income potential',
    ],
    scoreDrivers: [
      `${l2.id} ${l2Eff.effectiveScore}/10 · ${l11.id} ${l11Eff.effectiveScore}/10`,
      `11th SAV ${h11.savBindus} bindus`,
      d4Bonus.note,
      ...(dhanaYogas.length > 0 ? [`${dhanaYogas[0].name}`] : []),
    ],
    summary:
      `Your financial stability comes from how your savings planet (${l2.id}, ${l2Eff.label.toLowerCase()}) works with your income planet (${l11.id}, connected to ${areaFocus(l11.houseWholeSign)}). ` +
      `${h11.savBindus >= 30 ? 'Your chart shows strong natural support for steady earnings and meeting financial goals. ' : ''}` +
      `Jupiter (${jupEff.effectiveScore}/10), the planet of abundance, helps you grow long-term assets best through ${areaFocus(jup.houseWholeSign)}.`,
  };

  const h7 = chart.bhavas[6];
  const l7 = chart.planets[h7.lord];
  const l7Eff = computeEffectivePlanetProfile(chart, l7.id);
  const venEff = computeEffectivePlanetProfile(chart, 'Venus');
  const dk = chart.jaiminiKarakas[6];
  const d9Asc = SIGNS[chart.vargas.D9.ascendantSignIndex].name;
  const d9RelBonus = vargaBonus(l7.id, 'D9');
  const h7Aspect = synthesizeHouseAspectAndYuti(chart, 7);
  const relPct = clampPct(
    34 +
      l7Eff.effectiveScore * 2.5 +
      venEff.effectiveScore * 2.2 +
      (h7.savBindus >= 26 ? 7 : 3) +
      d9RelBonus.delta +
      h7Aspect.netDelta * 3
  );
  const relDomain: DomainReading = {
    id: 'relationships',
    title: 'Marriage, Love & Partnerships',
    sanskrit: 'What you seek and build in close bonds',
    score: relPct,
    rating: getRatingFromPct(relPct),
    keyFactors: [
      `Partnership planet ${l7.id}: ${l7Eff.label} (${l7Eff.effectiveScore}/10)`,
      `Venus (love & harmony): ${venEff.label} (${venEff.effectiveScore}/10)`,
      `Partner style influenced by ${dk.planet}`,
    ],
    scoreDrivers: [
      `${l7.id} effective ${l7Eff.effectiveScore}/10`,
      `Venus ${venEff.effectiveScore}/10 (D-9 ${venEff.d9Dignity})`,
      d9RelBonus.note,
    ],
    summary:
      `In committed relationships, you value ${SIGNS[h7.signIndex].name.toLowerCase()} qualities, with ${l7.id} (${l7Eff.label.toLowerCase()}) connecting partnership to ${areaFocus(l7.houseWholeSign)}. ` +
      `Your long-term marriage pattern (${d9Asc} influence) matures smoothly over time, and you tend to attract partners who express ${dk.planet} traits such as ${PLANET_META[dk.planet].karakatva.split(',')[0].toLowerCase()} and ${PLANET_META[dk.planet].karakatva.split(',')[1]?.trim().toLowerCase() || 'authenticity'}.`,
  };

  const h5 = chart.bhavas[4];
  const l5 = chart.planets[h5.lord];
  const mer = chart.planets.Mercury;
  const l5Eff = computeEffectivePlanetProfile(chart, l5.id);
  const merEff = computeEffectivePlanetProfile(chart, 'Mercury');
  const d24Bonus = vargaBonus('Mercury', 'D24');
  const eduPct = clampPct(
    35 +
      l5Eff.effectiveScore * 2.4 +
      merEff.effectiveScore * 2.4 +
      (chart.shadbala.Mercury.isStrong ? 7 : 3) +
      d24Bonus.delta
  );
  const eduDomain: DomainReading = {
    id: 'education',
    title: 'Learning, Intellect & Creativity',
    sanskrit: 'How you think, study, and create',
    score: eduPct,
    rating: getRatingFromPct(eduPct),
    keyFactors: [
      `Creativity planet ${l5.id}: ${l5Eff.label} (${l5Eff.effectiveScore}/10)`,
      `Mercury (mind & speech): ${merEff.label} (${merEff.effectiveScore}/10)`,
      `Higher study flavor: ${SIGNS[chart.vargas.D24.ascendantSignIndex].name}`,
    ],
    scoreDrivers: [
      `${l5.id} ${l5Eff.effectiveScore}/10 · Mercury ${merEff.effectiveScore}/10`,
      d24Bonus.note,
      chart.shadbala.Mercury.isStrong ? 'Strong Mercury Shadbala' : 'Balanced Mercury Shadbala',
    ],
    summary:
      `Your thinking style blends ${l5.id} (linked to ${areaFocus(l5.houseWholeSign)}) with Mercury’s focus on ${areaFocus(mer.houseWholeSign)}. ` +
      `You learn best when practical, hands-on technique is paired with big-picture meaning.`,
  };

  const h1 = chart.bhavas[0];
  const h6 = chart.bhavas[5];
  const h8 = chart.bhavas[7];
  const lagnaEff = computeEffectivePlanetProfile(chart, lagnaLord.id);
  const sunEff = computeEffectivePlanetProfile(chart, 'Sun');
  const d27Bonus = vargaBonus(lagnaLord.id, 'D27');
  const healthPct = clampPct(
    34 +
      lagnaEff.effectiveScore * 2.8 +
      sunEff.effectiveScore * 1.9 +
      (chart.shadbala.Sun.isStrong ? 6 : 2) +
      (h1.savBindus >= 28 ? 7 : 3) +
      d27Bonus.delta
  );
  const healthDomain: DomainReading = {
    id: 'health',
    title: 'Health, Energy & Resilience',
    sanskrit: 'Physical stamina and wellbeing habits',
    score: healthPct,
    rating: getRatingFromPct(healthPct),
    keyFactors: [
      `Vitality planet ${lagnaLord.id}: ${lagnaEff.label} (${lagnaEff.effectiveScore}/10)`,
      `Sun (core energy): ${sunEff.label} (${sunEff.effectiveScore}/10)`,
      h1.savBindus >= 28 ? 'Strong natural physical resilience' : 'Benefits from steady routines',
    ],
    scoreDrivers: [
      `Lagna lord ${lagnaLord.id} ${lagnaEff.effectiveScore}/10`,
      `Sun ${sunEff.effectiveScore}/10 · 1st SAV ${h1.savBindus}`,
      d27Bonus.note,
    ],
    summary:
      `${lagnaMeta.bodyConstitution} Overall stamina rests on ${lagnaLord.id} (${lagnaEff.label.toLowerCase()}) and the Sun (${sunEff.label.toLowerCase()}). ` +
      `Keeping consistent sleep, hydration, and stress-release habits protects you during busier or more demanding ${h6.lord} and ${h8.lord} periods.`,
  };

  const h9 = chart.bhavas[8];
  const ket = chart.planets.Ketu;
  const l9Eff = computeEffectivePlanetProfile(chart, h9.lord);
  const ketEff = computeEffectivePlanetProfile(chart, 'Ketu');
  const spirPct = clampPct(
    35 +
      l9Eff.effectiveScore * 2.4 +
      jupEff.effectiveScore * 2.2 +
      ([1, 4, 5, 8, 9, 12].includes(ket.houseWholeSign) ? 9 : 4) +
      (ketEff.effectiveScore >= 5.5 ? 4 : 1)
  );
  const spirDomain: DomainReading = {
    id: 'spirituality',
    title: 'Purpose, Wisdom & Inner Peace',
    sanskrit: 'Beliefs, intuition, and spiritual growth',
    score: spirPct,
    rating: getRatingFromPct(spirPct),
    keyFactors: [
      `Wisdom planet ${h9.lord} focuses on ${areaFocus(h9.lordHouse)}`,
      `Intuition guided through ${areaFocus(ket.houseWholeSign)}`,
      `Soul guide: ${ak.planet}`,
    ],
    scoreDrivers: [
      `9th lord ${h9.lord} ${l9Eff.effectiveScore}/10`,
      `Jupiter ${jupEff.effectiveScore}/10 · Ketu H${ket.houseWholeSign}`,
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
