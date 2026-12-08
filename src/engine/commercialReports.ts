import type { KundaliChart, PlanetId, PlanetPosition } from './types';
import { NAKSHATRAS, PLANET_META, SIGNS } from './constants';
import { BHAVA_METADATA, LAGNA_PROFILES, getPlanetInHouseReading } from '../knowledge/interpretations';
import { getHouseLordPlacementReading, getMDADPairReading } from '../knowledge/rulebooks';
import {
  computeEffectivePlanetProfile,
  getActiveYogasForPlanets,
} from './accuracyModifiers';

export interface AscendantFullReport {
  headline: string;
  personalityParagraph: string;
  workAndAmbitionParagraph: string;
  loveAndFamilyParagraph: string;
  healthAndWellbeingParagraph: string;
}

export interface MoonAndStarReport {
  headline: string;
  emotionalNatureParagraph: string;
  birthStarParagraph: string;
  padaInsightParagraph: string;
}

export interface PlanetaryConsideration {
  planet: PlanetId;
  headline: string;
  statusTag: 'Very Strong' | 'Supportive' | 'Balanced' | 'Needs Care';
  signAndArea: string;
  narrative: string;
}

export interface CommercialDomainReport {
  id: string;
  title: string;
  subtitle: string;
  rating: 'Exceptional' | 'Strong' | 'Balanced' | 'Developing';
  paragraphs: string[];
  highlights: string[];
}

export interface DashaNarrativeReport {
  currentChapterHeadline: string;
  mahadashaParagraph: string;
  antardashaParagraph: string;
  pratyantardashaParagraph: string;
  practicalTakeaway: string;
}

export interface CommercialHoroscopeReport {
  ascendantReport: AscendantFullReport;
  moonAndStarReport: MoonAndStarReport;
  planetaryConsiderations: PlanetaryConsideration[];
  domainReports: CommercialDomainReport[];
  dashaReport: DashaNarrativeReport;
}

function areaText(house: number): string {
  return BHAVA_METADATA[house].themes.slice(0, 2).join(' and ').toLowerCase();
}

function strengthTag(p: PlanetPosition): PlanetaryConsideration['statusTag'] {
  if (p.dignity === 'Exalted' || p.dignity === 'Moolatrikona' || p.dignity === 'Own Sign') {
    return 'Very Strong';
  }
  if (p.dignity === 'Great Friend' || p.dignity === 'Friend') return 'Supportive';
  if (p.dignity === 'Neutral') return 'Balanced';
  return 'Needs Care';
}

function signFlavor(signIndex: number): string {
  const flavors: Record<number, string> = {
    0: 'bold, pioneering, and direct energy',
    1: 'patient, practical, and value-focused steadiness',
    2: 'curious, communicative, and adaptable wit',
    3: 'caring, intuitive, and protective warmth',
    4: 'confident, warm-hearted, and expressive leadership',
    5: 'analytical, detail-oriented, and helpful precision',
    6: 'diplomatic, fair-minded, and relationship-oriented grace',
    7: 'deep, investigative, and emotionally resilient intensity',
    8: 'optimistic, principled, and big-picture idealism',
    9: 'disciplined, realistic, and long-term strategic focus',
    10: 'original, independent, and community-minded vision',
    11: 'compassionate, imaginative, and deeply intuitive sensitivity',
  };
  return flavors[signIndex] ?? 'balanced energy';
}

export function buildCommercialHoroscopeReport(chart: KundaliChart): CommercialHoroscopeReport {
  const asc = chart.ascendant;
  const lagnaMeta = LAGNA_PROFILES[asc.signIndex];
  const lagnaLord = chart.planets[asc.lord];
  const moon = chart.planets.Moon;
  const sun = chart.planets.Sun;
  const moonNak = NAKSHATRAS[moon.nakshatraIndex];
  const ascNak = NAKSHATRAS[asc.nakshatraIndex];

  // 1. Ascendant Full Report (AstroSage / AstroVed style)
  const ascendantReport: AscendantFullReport = {
    headline: `${lagnaMeta.title} — ${lagnaMeta.archetype}`,
    personalityParagraph:
      `Because ${asc.signName} was rising on the eastern horizon at your birth, your natural outlook on life is shaped by ${signFlavor(asc.signIndex)}. ` +
      `People often notice your ${lagnaMeta.strengths.toLowerCase()} Your rising star (${ascNak.name}) adds a distinct undertone of ${ascNak.essence.toLowerCase()}`,
    workAndAmbitionParagraph:
      `Your chart’s main guiding planet, ${lagnaLord.id}, sits in your ${BHAVA_METADATA[lagnaLord.houseWholeSign].name.toLowerCase()} area with ${signFlavor(lagnaLord.signIndex)}. ` +
      `This means you feel most fulfilled professionally when your work connects to ${areaText(lagnaLord.houseWholeSign)}. ` +
      `${getPlanetInHouseReading(lagnaLord.id, lagnaLord.houseWholeSign)}`,
    loveAndFamilyParagraph:
      `In close relationships and family life, you appreciate loyalty, emotional honesty, and mutual respect. ` +
      `Your core growth edge to watch is ${lagnaMeta.watchouts.toLowerCase()} When you stay mindful of this tendency, your relationships grow noticeably warmer and steadier.`,
    healthAndWellbeingParagraph:
      `${lagnaMeta.bodyConstitution} Keeping a steady daily rhythm — especially regular sleep, balanced meals, and a physical outlet suited to your ${SIGNS[asc.signIndex].element.toLowerCase()} temperament — keeps your energy resilient.`,
  };

  // 2. Moon Sign & Birth Star (Nakshatra) Report (Drik Panchang / AstroSage style)
  const moonAndStarReport: MoonAndStarReport = {
    headline: `${moon.signName} Moon · ${moonNak.name} Birth Star (Quarter ${moon.nakshatraPada})`,
    emotionalNatureParagraph:
      `Your Moon in ${moon.signName} reveals how your mind processes feelings, comfort, and daily decisions. ` +
      `You naturally respond to the world with ${signFlavor(moon.signIndex)}. ` +
      `${getPlanetInHouseReading('Moon', moon.houseWholeSign)}`,
    birthStarParagraph:
      `Being born under the ${moonNak.name} star (ruled by ${moonNak.lord}, symbolized by the ${moonNak.symbol.toLowerCase()}) gives you an inner temperament rooted in ${moonNak.essence.toLowerCase()} ` +
      `In traditional compatibility and personality matching, your ${moonNak.gana} nature and ${moonNak.nadi} constitution reflect how you handle stress and harmonize with others.`,
    padaInsightParagraph:
      `Your Moon falls in Quarter (Pada) ${moon.nakshatraPada} of ${moonNak.name}, which blends your birth star’s core gifts with ${SIGNS[moonNak.padas[moon.nakshatraPada - 1]].name} focus — adding practical expression to your emotional instincts.`,
  };

  // 3. All 9 Planetary Considerations (AstroSage / Jagannatha Hora style)
  const planetaryConsiderations: PlanetaryConsideration[] = chart.planetList.map((p) => {
    const houseMeta = BHAVA_METADATA[p.houseWholeSign];
    const eff = computeEffectivePlanetProfile(chart, p.id);
    const tag: PlanetaryConsideration['statusTag'] =
      eff.effectiveScore >= 7.6
        ? 'Very Strong'
        : eff.effectiveScore >= 5.8
          ? 'Supportive'
          : eff.effectiveScore >= 4.2
            ? 'Balanced'
            : 'Needs Care';
    const notes: string[] = [];

    notes.push(
      `${p.id} is placed in ${p.signName} (${eff.effectiveScore.toFixed(1)}/10 effective strength; D-9 Navamsha: ${eff.d9Dignity}), expressing through ${signFlavor(p.signIndex)} in your ${houseMeta.name.toLowerCase()} sector.`
    );
    notes.push(getPlanetInHouseReading(p.id, p.houseWholeSign));
    notes.push(eff.modifierNote);

    return {
      planet: p.id,
      headline: `${p.id} in ${p.signName} · ${houseMeta.name}`,
      statusTag: tag,
      signAndArea: `${p.signName} · ${houseMeta.themes[0]}`,
      narrative: notes.join(' '),
    };
  });

  // 4. Multi-Paragraph Commercial Domain Reports
  const h10 = chart.bhavas[9];
  const l10 = chart.planets[h10.lord];
  const h2 = chart.bhavas[1];
  const h11 = chart.bhavas[10];
  const l2 = chart.planets[h2.lord];
  const l11 = chart.planets[h11.lord];
  const h7 = chart.bhavas[6];
  const l7 = chart.planets[h7.lord];
  const ven = chart.planets.Venus;
  const jup = chart.planets.Jupiter;
  const h5 = chart.bhavas[4];
  const l5 = chart.planets[h5.lord];
  const mer = chart.planets.Mercury;
  const h4 = chart.bhavas[3];
  const l4 = chart.planets[h4.lord];
  const h9 = chart.bhavas[8];
  const h12 = chart.bhavas[11];

  const careerOcc = h10.occupants.length
    ? `${h10.occupants.join(' and ')} sit directly in your career sector, shaping your public image and daily work style. ${h10.occupants.map((o) => getPlanetInHouseReading(o, 10)).join(' ')}`
    : `With no planets sitting directly in your career sector, your professional trajectory is steered primarily by ${l10.id} and the opportunities emerging around ${areaText(l10.houseWholeSign)}.`;

  const domainReports: CommercialDomainReport[] = [
    {
      id: 'career',
      title: 'Career, Business & Public Success',
      subtitle: 'Your vocational strengths, leadership style, and professional rise',
      rating: h10.savBindus >= 30 || strengthTag(l10) === 'Very Strong' ? 'Exceptional' : 'Strong',
      paragraphs: [
        `Your career house carries the steady signature of ${SIGNS[h10.signIndex].name}, guided by ${l10.id}. ${getHouseLordPlacementReading(10, l10.houseWholeSign, l10.id)}`,
        careerOcc,
        `Your supporting career chart points to ${SIGNS[chart.vargas.D10.ascendantSignIndex].name} work environments — roles that reward ${signFlavor(chart.vargas.D10.ascendantSignIndex)}. ${chart.jaiminiKarakas[1].planet} acts as your key career driver, highlighting ${PLANET_META[chart.jaiminiKarakas[1].planet].karakatva.toLowerCase()}.`,
      ],
      highlights: [
        `Career ruler: ${l10.id} (${strengthTag(l10)})`,
        `Key driver: ${chart.jaiminiKarakas[1].planet}`,
        h10.savBindus >= 29 ? 'Strong natural career backing' : 'Rewards steady long-term building',
      ],
    },
    {
      id: 'wealth',
      title: 'Wealth, Savings & Real Estate',
      subtitle: 'Income flow, asset accumulation, and property prospects',
      rating: h11.savBindus >= 30 || h2.savBindus >= 30 ? 'Exceptional' : 'Strong',
      paragraphs: [
        `Your earning capacity and ability to build lasting savings depend on the partnership between ${l2.id} (savings and family resources) and ${l11.id} (income and long-term gains). ${getHouseLordPlacementReading(11, l11.houseWholeSign, l11.id)} ${getPlanetInHouseReading(l11.id, l11.houseWholeSign)}`,
        `Property, vehicles, and home comforts are guided by ${l4.id}, which points toward ${areaText(l4.houseWholeSign)}. ${h4.occupants.length ? getPlanetInHouseReading(h4.occupants[0], 4) : 'Patient, well-researched property decisions tend to appreciate steadily for you.'}`,
        `Jupiter — the natural planet of abundance — sits in your ${BHAVA_METADATA[jup.houseWholeSign].name.toLowerCase()} area, showing that ethical choices, smart mentorship, and long-horizon planning multiply your financial security.`,
      ],
      highlights: [
        `Savings ruler: ${l2.id} (${strengthTag(l2)})`,
        `Income ruler: ${l11.id} (${strengthTag(l11)})`,
        `Property ruler: ${l4.id}`,
      ],
    },
    {
      id: 'marriage',
      title: 'Love, Marriage & Partnerships',
      subtitle: 'Relationship chemistry, partner qualities, and long-term harmony',
      rating: strengthTag(l7) === 'Very Strong' || strengthTag(ven) === 'Very Strong' ? 'Exceptional' : 'Balanced',
      paragraphs: [
        `In committed partnerships, your 7th house in ${SIGNS[h7.signIndex].name} shows you are drawn to partners who bring ${signFlavor(h7.signIndex)}. ${getHouseLordPlacementReading(7, l7.houseWholeSign, l7.id)}`,
        `${getPlanetInHouseReading('Venus', ven.houseWholeSign)} Meanwhile, your partner-style indicator (${chart.jaiminiKarakas[6].planet}) suggests a spouse or life partner who naturally carries ${PLANET_META[chart.jaiminiKarakas[6].planet].karakatva.split(',').slice(0, 2).join(' and ').toLowerCase()} qualities.`,
        `Looking deeper into your marriage chart (${SIGNS[chart.vargas.D9.ascendantSignIndex].name}), relationship satisfaction deepens markedly as both partners communicate openly and give each other room to grow.`,
      ],
      highlights: [
        `Partnership ruler: ${l7.id} (${strengthTag(l7)})`,
        `Venus: ${strengthTag(ven)}`,
        `Partner traits: ${chart.jaiminiKarakas[6].planet}`,
      ],
    },
    {
      id: 'education',
      title: 'Education, Children & Creativity',
      subtitle: 'Learning style, intellectual gifts, and creative legacy',
      rating: chart.shadbala.Mercury.isStrong || strengthTag(l5) === 'Very Strong' ? 'Strong' : 'Balanced',
      paragraphs: [
        `Your natural curiosity and creative intelligence flow through ${l5.id} and Mercury. ${getPlanetInHouseReading('Mercury', mer.houseWholeSign)}`,
        `Whether pursuing higher degrees, technical mastery, or creative hobbies, your chart favors structured learning paired with original curiosity. With Jupiter in ${jup.signName}, teaching, mentoring, and bonds with children bring genuine joy and growth.`,
      ],
      highlights: [
        `Creativity ruler: ${l5.id}`,
        `Mercury: ${chart.shadbala.Mercury.isStrong ? 'Sharp & Strong' : 'Balanced'}`,
        `Higher study style: ${SIGNS[chart.vargas.D24.ascendantSignIndex].name}`,
      ],
    },
    {
      id: 'health',
      title: 'Health, Stamina & Longevity',
      subtitle: 'Constitutional tendencies and protective wellness habits',
      rating: chart.bhavas[0].savBindus >= 29 && strengthTag(sun) !== 'Needs Care' ? 'Strong' : 'Balanced',
      paragraphs: [
        `${lagnaMeta.bodyConstitution} Your overall physical resilience is anchored by ${lagnaLord.id} (${strengthTag(lagnaLord).toLowerCase()}) and the Sun (${strengthTag(sun).toLowerCase()}).`,
        `When work stress builds up, listening early to rest signals and keeping consistent sleep and hydration habits protects your vitality. ${chart.sadeSati.active ? 'Because Saturn is currently passing near your birth Moon, keeping calm daily routines and avoiding burnout is especially helpful right now.' : 'Your current planetary backdrop supports steady physical recovery when routines remain balanced.'}`,
      ],
      highlights: [
        `Core vitality: ${lagnaLord.id}`,
        `Immunity (Sun): ${strengthTag(sun)}`,
        chart.sadeSati.active ? 'Extra rest advised' : 'Steady vitality backdrop',
      ],
    },
    {
      id: 'spirituality',
      title: 'Foreign Travel, Luck & Inner Peace',
      subtitle: 'Long journeys, life philosophy, and spiritual grounding',
      rating: strengthTag(chart.planets[h9.lord]) === 'Very Strong' ? 'Exceptional' : 'Balanced',
      paragraphs: [
        `Good fortune and long-distance horizons are shaped by your 9th house (${SIGNS[h9.signIndex].name}) and 12th house (${SIGNS[h12.signIndex].name}). Your chart opens meaningful doors through travel, cross-cultural connections, and broad philosophical curiosity.`,
        `On the inner level, Ketu in your ${BHAVA_METADATA[chart.planets.Ketu.houseWholeSign].name.toLowerCase()} sector gives natural intuition around ${areaText(chart.planets.Ketu.houseWholeSign)}, reminding you that calm detachment and quiet reflection unlock your clearest answers.`,
      ],
      highlights: [
        `Luck ruler: ${h9.lord}`,
        `Travel/Rest ruler: ${h12.lord}`,
        `Soul guide: ${chart.jaiminiKarakas[0].planet}`,
      ],
    },
  ];

  // 5. Detailed Dasha Narrative Report (AstroSage / Jagannatha Hora style)
  const activeMD = chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0];
  const activeAD = activeMD?.children?.find((d) => d.isCurrent) ?? activeMD?.children?.[0] ?? null;
  const activePD = activeAD?.children?.find((d) => d.isCurrent) ?? activeAD?.children?.[0] ?? null;

  const mdPos = chart.planets[activeMD.planet];
  const adPos = activeAD ? chart.planets[activeAD.planet] : mdPos;
  const pdPos = activePD ? chart.planets[activePD.planet] : adPos;

  const dashaPair = activeAD
    ? getMDADPairReading(activeMD.planet, activeAD.planet)
    : getMDADPairReading(activeMD.planet, activeMD.planet);

  const unlockedYogas = getActiveYogasForPlanets(
    chart,
    activeAD ? [activeMD.planet, activeAD.planet] : [activeMD.planet]
  );
  const yogaNote =
    unlockedYogas.length > 0
      ? ` This planetary pairing directly awakens ${unlockedYogas
          .slice(0, 3)
          .map((y) => y.name)
          .join(', ')} in your birth chart.`
      : '';

  const dashaReport: DashaNarrativeReport = {
    currentChapterHeadline: `${activeMD.planet} Major Chapter${activeAD ? ` · ${activeAD.planet} Sub-Chapter` : ''}${activePD ? ` · ${activePD.planet} Short Phase` : ''}`,
    mahadashaParagraph:
      `You are currently moving through your ${activeMD.planet} Mahadasha (${activeMD.startDate.toISOString().slice(0, 10)} to ${activeMD.endDate.toISOString().slice(0, 10)}). ` +
      `In your birth chart, ${activeMD.planet} is ${strengthTag(mdPos).toLowerCase()} in ${mdPos.signName} and shapes ${areaText(mdPos.houseWholeSign)}. ` +
      `${getPlanetInHouseReading(activeMD.planet, mdPos.houseWholeSign)}${yogaNote}`,
    antardashaParagraph: activeAD
      ? `Inside this chapter, the active ${activeAD.planet} Antardasha (${activeAD.startDate.toISOString().slice(0, 10)} to ${activeAD.endDate.toISOString().slice(0, 10)}) turns your day-to-day attention toward ${areaText(adPos.houseWholeSign)}. ` +
        `${dashaPair.narrative} ${getPlanetInHouseReading(activeAD.planet, adPos.houseWholeSign)}`
      : '',
    pratyantardashaParagraph: activePD
      ? `At the short-term level (${activePD.startDate.toISOString().slice(0, 10)} to ${activePD.endDate.toISOString().slice(0, 10)}), ${activePD.planet} highlights quick developments around ${areaText(pdPos.houseWholeSign)}.`
      : '',
    practicalTakeaway:
      strengthTag(adPos) === 'Very Strong' || strengthTag(adPos) === 'Supportive'
        ? `This ${dashaPair.tone.toLowerCase()} combination carries supportive momentum. Lean into opportunities around ${areaText(adPos.houseWholeSign)} and take confident, structured steps forward.`
        : `This ${dashaPair.tone.toLowerCase()} combination rewards patience and steady groundwork. Focus on clarity, organization, and protecting your energy as things unfold step by step.`,
  };

  return {
    ascendantReport,
    moonAndStarReport,
    planetaryConsiderations,
    domainReports,
    dashaReport,
  };
}
