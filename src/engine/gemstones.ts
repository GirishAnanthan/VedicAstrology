import type { KundaliChart, PlanetId } from './types';
import { PLANET_REMEDIES } from '../knowledge/interpretations';

export type GemstoneSafetyStatus =
  | 'Safe & Recommended'
  | 'Wear After 3-Day Trial'
  | 'Avoid Wearing — Use Daan & Mantra';

export interface GemstoneRecommendation {
  role: 'Life Stone (Lagna Lord)' | 'Lucky Stone (9th Lord)' | 'Chapter / Dasha Stone';
  planet: PlanetId;
  primaryGem: string;
  uparatna: string;
  status: GemstoneSafetyStatus;
  reason: string;
  wearingGuide: {
    metal: string;
    finger: string;
    dayAndTiming: string;
    mantra: string;
    weightNote: string;
  };
}

export interface AvoidedGemstone {
  planet: PlanetId;
  gemstone: string;
  reason: string;
}

export interface GemstoneAdvisorReport {
  lagnaSign: string;
  recommendations: GemstoneRecommendation[];
  avoidGemstones: AvoidedGemstone[];
  generalDisclaimer: string;
}

const UPATRNA_MAP: Record<PlanetId, string> = {
  Sun: 'Red Garnet or Red Spinel',
  Moon: 'White Moonstone',
  Mars: 'Red Carnelian or Bloodstone',
  Mercury: 'Peridot or Green Tourmaline',
  Jupiter: 'Yellow Topaz or Citrine',
  Venus: 'White Zircon or Fire Opal',
  Saturn: 'Amethyst or Iolite (Neeli)',
  Rahu: 'Orange Zircon (Spessartite)',
  Ketu: 'Tiger’s Eye or Chrysoberyl',
};

const WEIGHT_NOTE: Record<PlanetId, string> = {
  Sun: '3–5 carats (3.25–5.5 ratti), clean natural stone',
  Moon: '4–7 carats (5–8 ratti), milky-lustre south-sea pearl',
  Mars: '5–8 carats (6–9 ratti), smooth triangular or oval coral',
  Mercury: '3–5 carats (3.5–5.5 ratti), transparent green emerald',
  Jupiter: '4–6 carats (4.5–6.5 ratti), bright golden-yellow sapphire',
  Venus: '0.5–1.5 carats diamond or 4–6 carats white sapphire',
  Saturn: '3–5 carats; always test under pillow/pocket for 3–7 days first',
  Rahu: '4–6 carats; wear only with guidance if Rahu is well-placed',
  Ketu: '3–5 carats; wear only after testing during active Ketu period',
};

function buildWearingGuide(planet: PlanetId) {
  const rem = PLANET_REMEDIES[planet];
  return {
    metal: rem.metal,
    finger: rem.finger,
    dayAndTiming: `${rem.day} during Shukla Paksha (waxing Moon)`,
    mantra: rem.beejMantra,
    weightNote: WEIGHT_NOTE[planet],
  };
}

function cleanGemName(raw: string): string {
  return raw.replace(/\s*\(only after careful trial\)/i, '').trim();
}

/**
 * Computes classical Ratna Shastra recommendations (Life Stone, Lucky Stone, Active Chapter Stone)
 * strictly checking functional beneficence so Trika (H6/H8/H12) lords are never blindly prescribed.
 */
export function computeGemstoneAdvisor(chart: KundaliChart): GemstoneAdvisorReport {
  const ascSign = chart.ascendant.signName;
  const lagnaLord = chart.bhavas[0].lord;
  const lord9 = chart.bhavas[8].lord;
  const lord5 = chart.bhavas[4].lord;

  const lagnaPos = chart.planets[lagnaLord];
  const l9Pos = chart.planets[lord9];

  const recommendations: GemstoneRecommendation[] = [];

  // 1. Life Stone (1st Lord — personal vitality, health, resilience)
  const lagnaNeedsTrial =
    lagnaLord === 'Saturn' ||
    lagnaLord === 'Mars' ||
    lagnaPos.dignity === 'Debilitated';

  recommendations.push({
    role: 'Life Stone (Lagna Lord)',
    planet: lagnaLord,
    primaryGem: cleanGemName(PLANET_REMEDIES[lagnaLord].gemstone),
    uparatna: UPATRNA_MAP[lagnaLord],
    status: lagnaNeedsTrial ? 'Wear After 3-Day Trial' : 'Safe & Recommended',
    reason:
      `As ruler of your ${ascSign} rising sign, ${lagnaLord} governs your core vitality, confidence, and life direction.` +
      (lagnaPos.dignity === 'Debilitated'
        ? ` Because ${lagnaLord} is gentle in strength here, test gently for 3 days first or focus on its daily prayer.`
        : ` Strengthening your Life Stone planet directly supports steady health and clarity.`),
    wearingGuide: buildWearingGuide(lagnaLord),
  });

  // 2. Lucky Stone / Bhagya Ratna (9th Lord — fortune, wisdom, support)
  const l9Dusthana = l9Pos.housesRuled.some((h) => [6, 8, 12].includes(h));
  const l9Status: GemstoneSafetyStatus =
    lord9 === lagnaLord || l9Pos.functionalNature === 'Yogakaraka' || (l9Pos.functionalNature === 'Benefic' && !l9Dusthana)
      ? 'Safe & Recommended'
      : l9Pos.functionalNature === 'Malefic'
        ? 'Avoid Wearing — Use Daan & Mantra'
        : 'Wear After 3-Day Trial';

  recommendations.push({
    role: 'Lucky Stone (9th Lord)',
    planet: lord9,
    primaryGem: cleanGemName(PLANET_REMEDIES[lord9].gemstone),
    uparatna: UPATRNA_MAP[lord9],
    status: l9Status,
    reason:
      lord9 === lagnaLord
        ? `${lord9} rules both your rising sign and your 9th house of fortune — its Life Stone also serves as your Lucky Stone.`
        : l9Status === 'Safe & Recommended'
          ? `${lord9} rules your 9th house of fortune, mentors, and long-term grace without carrying heavy obstacle lordships.`
          : l9Status === 'Wear After 3-Day Trial'
            ? `${lord9} guides fortune (9th house) while also touching another house theme — try the Uparatna first or test for 3–7 days.`
            : `${lord9} acts as a functional challenge for ${ascSign} rising, so strengthen fortune via charity and mantra rather than a gemstone.`,
    wearingGuide: buildWearingGuide(lord9),
  });

  // 3. Active Chapter / 5th-Lord Stone
  const activeMD = chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0];
  const candidate3: PlanetId =
    activeMD && activeMD.planet !== lagnaLord && activeMD.planet !== lord9
      ? activeMD.planet
      : lord5 !== lagnaLord && lord5 !== lord9
        ? lord5
        : 'Jupiter';

  const c3Pos = chart.planets[candidate3];
  const isNode = candidate3 === 'Rahu' || candidate3 === 'Ketu';
  const c3Safe =
    !isNode &&
    (c3Pos.functionalNature === 'Yogakaraka' || c3Pos.functionalNature === 'Benefic') &&
    !c3Pos.housesRuled.some((h) => h === 6 || h === 8);

  const c3Status: GemstoneSafetyStatus = c3Safe
    ? candidate3 === 'Saturn'
      ? 'Wear After 3-Day Trial'
      : 'Safe & Recommended'
    : 'Avoid Wearing — Use Daan & Mantra';

  const c3Basis =
    activeMD && activeMD.planet === candidate3
      ? `currently running ${candidate3} Mahadasha`
      : `your 5th house of creativity and judgment (${candidate3})`;

  recommendations.push({
    role: 'Chapter / Dasha Stone',
    planet: candidate3,
    primaryGem: cleanGemName(PLANET_REMEDIES[candidate3].gemstone),
    uparatna: UPATRNA_MAP[candidate3],
    status: c3Status,
    reason: c3Safe
      ? `${candidate3} represents ${c3Basis} and is functionally supportive for ${ascSign} rising.`
      : `${candidate3} (${c3Basis}) is a complex or nodal influence for ${ascSign} rising — magnifying it with a gemstone can feel restless, so rely on ${PLANET_REMEDIES[candidate3].daan.toLowerCase()} instead.`,
    wearingGuide: buildWearingGuide(candidate3),
  });

  // Unsafe / Avoid list (strictly Trika/Malefic functional lords not recommended as rings)
  const avoidGemstones: AvoidedGemstone[] = [];
  for (const p of chart.planetList) {
    if (p.id === lagnaLord) continue;
    const isStrongMalefic =
      p.functionalNature === 'Malefic' ||
      (p.housesRuled.length > 0 && p.housesRuled.every((h) => [3, 6, 8, 12].includes(h)));
    if (isStrongMalefic || p.id === 'Rahu' || p.id === 'Ketu') {
      const ruledTxt =
        p.id === 'Rahu' || p.id === 'Ketu'
          ? `shadow node in House ${p.houseWholeSign}`
          : `rules challenging House${p.housesRuled.length > 1 ? 's' : ''} ${p.housesRuled.join(' & ')} for ${ascSign} rising`;
      avoidGemstones.push({
        planet: p.id,
        gemstone: cleanGemName(PLANET_REMEDIES[p.id].gemstone),
        reason: `Avoid unguided wearing because ${p.id} (${ruledTxt}) can amplify stress or obstacles.`,
      });
    }
  }

  return {
    lagnaSign: ascSign,
    recommendations,
    avoidGemstones: avoidGemstones.slice(0, 4),
    generalDisclaimer:
      'In classical Ratna Shastra, gemstones act like amplifiers. Only wear natural untreated stones for functionally supportive planets (1st, 5th, 9th, or Yogakaraka), and always treat habits, charity (Daan), and mantras as primary.',
  };
}
