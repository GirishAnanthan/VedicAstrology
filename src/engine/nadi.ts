import type { KundaliChart, PlanetId } from './types';
import { ALL_PLANETS, PLANET_META, SIGNS } from './constants';
import { norm360 } from './ephemeris';

export interface BNNTrineGroup {
  direction: 'East (Dharma · 1-5-9)' | 'South (Artha · 2-6-10)' | 'West (Kama · 3-7-11)' | 'North (Moksha · 4-8-12)';
  signs: number[];
  signNames: string[];
  planetsOrderedByDegree: Array<{
    planet: PlanetId;
    signName: string;
    degreeInSign: number;
    role: string;
  }>;
  synthesis: string;
}

export interface BNNYogaLink {
  title: string;
  planets: [PlanetId, PlanetId];
  relation: 'Conjunction' | 'Trine (1-5-9)' | '2nd / Next Step' | '7th Opposite';
  sequenceNote: string;
  interpretation: string;
}

export interface BCPAgeActivation {
  age: number;
  house: number;
  signIndex: number;
  signName: string;
  lord: PlanetId;
  lordHouse: number;
  occupants: PlanetId[];
  aspectingPlanets: PlanetId[];
  savBindus: number;
  theme: string;
}

export interface NadiAmsaInfo {
  point: 'Ascendant' | 'Moon' | 'Sun';
  signName: string;
  degreeInSign: number;
  amsaNumber: number; // 1..150
  amsaName: string;
  elementalQuality: string;
}

export interface NadiAnalysis {
  trineGroups: BNNTrineGroup[];
  bnnLinks: BNNYogaLink[];
  jeevaSequence: string;
  karmaSequence: string;
  currentBCP: BCPAgeActivation;
  bcpWheel: BCPAgeActivation[];
  nadiAmsas: NadiAmsaInfo[];
}

const BNN_PLANET_KARAKA: Record<PlanetId, string> = {
  Jupiter: 'Jeeva (Self / Wisdom / Expansion)',
  Saturn: 'Karma (Profession / Duty / Longevity)',
  Venus: 'Lakshmi / Spouse (Wealth / Harmony / Arts)',
  Mars: 'Bhratru / Shakti (Courage / Husband / Engineering)',
  Mercury: 'Buddhi / Vidya (Education / Commerce / Speech)',
  Moon: 'Manas / Matru (Mind / Travel / Public)',
  Sun: 'Atma / Pitru (Authority / Father / Reputation)',
  Rahu: 'Maya / Videsh (Innovation / Foreign / Amplification)',
  Ketu: 'Moksha / Jnana (Detachment / Research / Healing)',
};

const BNN_PAIR_MEANINGS: Record<string, string> = {
  'Jupiter-Saturn': 'Dharma–Karma Nadi Yoga: Strong ethical vocation, respected mastery, and enduring professional dignity.',
  'Jupiter-Mercury': 'Guru–Buddhi Yoga: Sharp scholarship, teaching/advisory gift, and articulate wisdom.',
  'Jupiter-Venus': 'Dual-Guru Yoga: Generous refinement, spiritual-material balance, and cultural or educational prosperity.',
  'Jupiter-Mars': 'Guru–Mangala Yoga: Righteous action, courageous leadership, and success in law, engineering, or governance.',
  'Jupiter-Sun': 'Surya–Guru Yoga: Noble character, administrative recognition, and strong paternal/mentor blessings.',
  'Jupiter-Moon': 'Gajakesari Nadi Flow: Warm intuition, public goodwill, and emotional wisdom.',
  'Jupiter-Ketu': 'Jnana–Moksha Yoga: Natural healer, mystic, astrologer, or deep researcher drawn to truth.',
  'Jupiter-Rahu': 'Chandal / Expansive Vision: Unconventional global vision; flourishes when ambition remains anchored in ethics.',
  'Saturn-Mercury': 'Karma–Buddhi Yoga: Commercial precision, writing/accounting/technical systems mastery, and steady trade.',
  'Saturn-Venus': 'Karma–Lakshmi Yoga: Prosperity through disciplined craft, design, finance, or enduring partnerships.',
  'Saturn-Mars': 'Shani–Mangala Friction/Mastery: Mechanical/surgical/engineering grit; success comes via patient tactical discipline.',
  'Saturn-Rahu': 'Tech / Foreign Karma Link: High capacity for modern technology, global work, or non-traditional careers.',
  'Saturn-Ketu': 'Tapasya / Specialized Karma: Solitary mastery, spiritual discipline, or highly specialized technical/medical work.',
  'Mercury-Venus': 'Lakshmi–Narayana Yoga: Artistic commerce, charming communication, financial skill, and literary grace.',
  'Mars-Venus': 'Shakti–Shukra Yoga: Passionate creativity, magnetic partnerships, and dynamic design/enterprise.',
  'Moon-Mercury': 'Chandra–Budha Link: Agile imagination, literary fluency, counseling/analytical communication.',
  'Moon-Venus': 'Chandra–Shukra Link: Artistic sensitivity, hospitality, luxury affinity, and emotional charm.',
  'Moon-Rahu': 'Maya–Manas Link: Vivid imagination, unconventional psychology, foreign resonance; needs grounding.',
  'Sun-Mercury': 'Budhaditya Nadi Link: Bright administrative intelligence, articulate authority, and intellectual clarity.',
  'Sun-Saturn': 'Pitru–Karma Link: Heavy responsibility toward lineage/institutions; steady late-blooming authority.',
};

// Classical Nadi Amsa representative names (cycling through 150 divisions per sign)
const NADI_AMSA_NAMES = [
  'Vasudha', 'Vaishnavi', 'Brahmi', 'Kalakuta', 'Shankari', 'Sudhakara', 'Saumya', 'Sura', 'Maya', 'Manohara',
  'Madhavi', 'Manjuswana', 'Ghora', 'Kumbhini', 'Kutila', 'Prabha', 'Para', 'Payaswini', 'Mala', 'Jagati',
  'Jarjhara', 'Dhruva', 'Musala', 'Mudgara', 'Pasha', 'Champak', 'Damini', 'Mahi', 'Kalusha', 'Kamalakara',
];

export function computeNadiAmsa(
  point: 'Ascendant' | 'Moon' | 'Sun',
  siderealLon: number
): NadiAmsaInfo {
  const lon = norm360(siderealLon);
  const signIdx = Math.floor(lon / 30);
  const deg = lon % 30;
  const rawIdx = Math.min(149, Math.floor(deg / 0.2)); // 0..149 (12 arcmin each)
  const mod = signIdx % 3;
  let amsaNumber: number;
  if (mod === 0) {
    // Movable: 1..150 forward
    amsaNumber = rawIdx + 1;
  } else if (mod === 1) {
    // Fixed: 150..1 reverse
    amsaNumber = 150 - rawIdx;
  } else {
    // Dual: starts from 76th and wraps
    amsaNumber = ((75 + rawIdx) % 150) + 1;
  }
  const amsaName = NADI_AMSA_NAMES[(amsaNumber - 1) % NADI_AMSA_NAMES.length];
  return {
    point,
    signName: SIGNS[signIdx].name,
    degreeInSign: deg,
    amsaNumber,
    amsaName,
    elementalQuality: `${SIGNS[signIdx].sanskritModality} / ${SIGNS[signIdx].tatva}`,
  };
}

export function computeBCPAge(chart: KundaliChart, age: number): BCPAgeActivation {
  const safeAge = Math.max(1, Math.floor(age));
  const house = ((safeAge - 1) % 12) + 1;
  const bhava = chart.bhavas[house - 1];
  const themes: Record<number, string> = {
    1: 'Self-renewal, health focus, identity shifts, and new personal initiatives.',
    2: 'Family matters, liquid income, speech, and financial consolidation.',
    3: 'Courageous effort, communication, short journeys, and sibling dynamics.',
    4: 'Home, property, vehicles, mother, and emotional foundations.',
    5: 'Creativity, education, children, romance, and speculative intuition.',
    6: 'Work routines, health adjustments, service, and overcoming competitors.',
    7: 'Partnerships, marriage milestones, business alliances, and public visibility.',
    8: 'Deep transformation, research, joint finances, and karmic clearing.',
    9: 'Dharma, mentors, higher learning, travel, and fortunate breakthroughs.',
    10: 'Career peak, authority, public status, and decisive karmic action.',
    11: 'Financial gains, social expansion, elder allies, and fulfilled goals.',
    12: 'Solitude, foreign links, spiritual retreat, expenses, and inner release.',
  };

  return {
    age: safeAge,
    house,
    signIndex: bhava.signIndex,
    signName: SIGNS[bhava.signIndex].name,
    lord: bhava.lord,
    lordHouse: bhava.lordHouse,
    occupants: bhava.occupants,
    aspectingPlanets: bhava.aspectingPlanets,
    savBindus: bhava.savBindus,
    theme: themes[house],
  };
}

export function computeNadiAnalysis(
  chart: KundaliChart,
  currentAge?: number
): NadiAnalysis {
  // Calculate approximate native age if not passed
  const birthYear = Number(chart.input.date.split('-')[0]) || 2000;
  const nowYear = new Date().getFullYear();
  const inferredAge = currentAge ?? Math.max(1, nowYear - birthYear + 1);

  const directions: Array<{
    direction: BNNTrineGroup['direction'];
    signs: number[];
  }> = [
    { direction: 'East (Dharma · 1-5-9)', signs: [0, 4, 8] },
    { direction: 'South (Artha · 2-6-10)', signs: [1, 5, 9] },
    { direction: 'West (Kama · 3-7-11)', signs: [2, 6, 10] },
    { direction: 'North (Moksha · 4-8-12)', signs: [3, 7, 11] },
  ];

  const trineGroups: BNNTrineGroup[] = directions.map((dir) => {
    const occupants = ALL_PLANETS.filter((p) => dir.signs.includes(chart.planets[p].signIndex))
      .map((p) => ({
        planet: p,
        signName: chart.planets[p].signName,
        degreeInSign: chart.planets[p].degreeInSign,
        role: BNN_PLANET_KARAKA[p],
      }))
      .sort((a, b) => a.degreeInSign - b.degreeInSign);

    const synthesis =
      occupants.length >= 2
        ? `Degree flow: ${occupants.map((o) => `${o.planet} (${o.degreeInSign.toFixed(1)}°)`).join(' → ')}. Early influence of ${occupants[0].planet} evolves into ${occupants[occupants.length - 1].planet}.`
        : occupants.length === 1
          ? `${occupants[0].planet} operates independently in ${dir.direction.split(' ')[0]} trine.`
          : 'No natal Grahas placed in this directional trine.';

    return {
      direction: dir.direction,
      signs: dir.signs,
      signNames: dir.signs.map((s) => SIGNS[s].name),
      planetsOrderedByDegree: occupants,
      synthesis,
    };
  });

  // BNN Pairwise Links (Conjunction, 1-5-9 Trine, 2nd step, 7th opposite)
  const bnnLinks: BNNYogaLink[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < ALL_PLANETS.length; i++) {
    for (let j = i + 1; j < ALL_PLANETS.length; j++) {
      const p1 = ALL_PLANETS[i];
      const p2 = ALL_PLANETS[j];
      const s1 = chart.planets[p1].signIndex;
      const s2 = chart.planets[p2].signIndex;
      const d1 = chart.planets[p1].degreeInSign;
      const d2 = chart.planets[p2].degreeInSign;

      const diff = (s2 - s1 + 12) % 12;
      let relation: BNNYogaLink['relation'] | null = null;
      if (diff === 0) relation = 'Conjunction';
      else if (diff === 4 || diff === 8) relation = 'Trine (1-5-9)';
      else if (diff === 6) relation = '7th Opposite';
      else if (diff === 1 || diff === 11) relation = '2nd / Next Step';

      if (!relation) continue;
      // Focus on primary BNN karmic/life pairs or same-sign/trine links
      if (relation === '2nd / Next Step' && p1 !== 'Jupiter' && p1 !== 'Saturn' && p2 !== 'Jupiter' && p2 !== 'Saturn') {
        continue;
      }

      const key = `${p1}-${p2}`;
      const revKey = `${p2}-${p1}`;
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);

      const lower = d1 <= d2 ? p1 : p2;
      const higher = d1 <= d2 ? p2 : p1;
      const interp =
        BNN_PAIR_MEANINGS[key] ||
        BNN_PAIR_MEANINGS[revKey] ||
        `${p1} (${PLANET_META[p1].sanskrit}) links with ${p2} (${PLANET_META[p2].sanskrit}), weaving ${BNN_PLANET_KARAKA[p1].split(' ')[0]} and ${BNN_PLANET_KARAKA[p2].split(' ')[0]} themes.`;

      bnnLinks.push({
        title: `${p1} + ${p2}`,
        planets: [p1, p2],
        relation,
        sequenceNote: `${lower} (${Math.min(d1, d2).toFixed(1)}°) progresses into ${higher} (${Math.max(d1, d2).toFixed(1)}°)`,
        interpretation: interp,
      });
    }
  }

  // Jeeva (Jupiter) & Karma (Saturn) Nadi progression summary
  const describeKarakaProgression = (focus: PlanetId) => {
    const fPos = chart.planets[focus];
    const trine = trineGroups.find((g) => g.signs.includes(fPos.signIndex));
    const behind = ALL_PLANETS.filter(
      (p) => p !== focus && (chart.planets[p].signIndex === (fPos.signIndex + 11) % 12)
    );
    const ahead = ALL_PLANETS.filter(
      (p) => p !== focus && (chart.planets[p].signIndex === (fPos.signIndex + 1) % 12)
    );
    const sameTrine = trine?.planetsOrderedByDegree.filter((x) => x.planet !== focus) ?? [];
    return (
      `${focus} in ${fPos.signName} (${fPos.degreeInSign.toFixed(1)}°): ` +
      `Trine companions [${sameTrine.map((x) => `${x.planet} ${x.degreeInSign.toFixed(1)}°`).join(', ') || 'none'}]; ` +
      `2nd-ahead drivers [${ahead.join(', ') || 'none'}]; 12th-prior roots [${behind.join(', ') || 'none'}].`
    );
  };

  const bcpWheel = Array.from({ length: 12 }, (_, idx) => {
    const cycleStart = Math.floor((inferredAge - 1) / 12) * 12;
    return computeBCPAge(chart, cycleStart + idx + 1);
  });

  const nadiAmsas: NadiAmsaInfo[] = [
    computeNadiAmsa('Ascendant', chart.ascendant.siderealLongitude),
    computeNadiAmsa('Moon', chart.planets.Moon.siderealLongitude),
    computeNadiAmsa('Sun', chart.planets.Sun.siderealLongitude),
  ];

  return {
    trineGroups,
    bnnLinks: bnnLinks.slice(0, 14),
    jeevaSequence: describeKarakaProgression('Jupiter'),
    karmaSequence: describeKarakaProgression('Saturn'),
    currentBCP: computeBCPAge(chart, inferredAge),
    bcpWheel,
    nadiAmsas,
  };
}
