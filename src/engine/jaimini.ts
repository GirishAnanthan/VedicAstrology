import type { KundaliChart, PlanetId } from './types';
import { ALL_PLANETS, SIGNS } from './constants';

export interface ArudhaPadaItem {
  house: number;
  code: string;
  name: string;
  signIndex: number;
  signName: string;
  signSanskrit: string;
  houseFromLagna: number;
  occupants: PlanetId[];
}

export interface ArgalaItem {
  targetHouse: number;
  targetName: string;
  primarySupport: Array<{ fromHouse: number; type: string; planets: PlanetId[] }>;
  obstructions: Array<{ fromHouse: number; type: string; planets: PlanetId[] }>;
  netStatus: 'Unobstructed Argala' | 'Balanced / Obstructed' | 'Neutral';
}

export interface JaiminiAnalysis {
  rashiDrishti: Array<{
    signIndex: number;
    signName: string;
    aspectsSigns: number[];
    aspectingPlanets: PlanetId[];
  }>;
  arudhaPadas: ArudhaPadaItem[];
  argalas: ArgalaItem[];
  ishtaDevata: {
    karakamshaSign: string;
    twelfthFromKarakamsha: string;
    planetsIn12thFromAK: PlanetId[];
    devataGuidance: string;
  };
  palanaDevata: {
    sixthFromAmatyakaraka: string;
    guidance: string;
  };
  karakamshaSutras: string[];
}

/**
 * Classical Jaimini Rashi Drishti (Sign Aspects):
 * - Movable (Chara: 0,3,6,9) aspect all Fixed (1,4,7,10) EXCEPT the adjacent sign.
 * - Fixed (Sthira: 1,4,7,10) aspect all Movable (0,3,6,9) EXCEPT the adjacent sign.
 * - Dual (Dwiswabhava: 2,5,8,11) aspect the other three Dual signs.
 */
export function getJaiminiRashiAspects(signIndex: number): number[] {
  const mod = signIndex % 3;
  if (mod === 0) {
    // Movable -> Fixed except adjacent (+1)
    const adj = (signIndex + 1) % 12;
    return [1, 4, 7, 10].filter((s) => s !== adj);
  }
  if (mod === 1) {
    // Fixed -> Movable except adjacent (-1)
    const adj = (signIndex + 11) % 12;
    return [0, 3, 6, 9].filter((s) => s !== adj);
  }
  // Dual -> other 3 Dual
  return [2, 5, 8, 11].filter((s) => s !== signIndex);
}

const PADA_NAMES: Array<{ code: string; name: string }> = [
  { code: 'AL (A1)', name: 'Arudha Lagna (Public Image)' },
  { code: 'A2', name: 'Dhana Pada (Liquid Wealth)' },
  { code: 'A3', name: 'Vikrama Pada (Courage & Siblings)' },
  { code: 'A4', name: 'Matri Pada (Home & Comforts)' },
  { code: 'A5', name: 'Mantra Pada (Intellect & Creativity)' },
  { code: 'A6', name: 'Roga Pada (Service & Struggles)' },
  { code: 'A7', name: 'Dara Pada (Partners & Clients)' },
  { code: 'A8', name: 'Mrityu Pada (Crisis & Research)' },
  { code: 'A9', name: 'Bhagya Pada (Fortune & Mentors)' },
  { code: 'A10', name: 'Rajya Pada (Career & Authority)' },
  { code: 'A11', name: 'Labha Pada (Gains & Networks)' },
  { code: 'UL (A12)', name: 'Upapada Lagna (Marriage & Sanctuary)' },
];

const DEVATA_BY_PLANET: Record<PlanetId, string> = {
  Sun: 'Lord Shiva / Surya Narayana (Agni & Atman)',
  Moon: 'Devi Gauri / Parvati / Krishna (Shakti & Compassion)',
  Mars: 'Lord Hanuman / Kartikeya / Narasimha (Courage & Protection)',
  Mercury: 'Lord Vishnu / Narayana (Buddhi & Preservation)',
  Jupiter: 'Lord Sada Shiva / Dakshinamurthy / Vamana (Grace & Wisdom)',
  Venus: 'Goddess Mahalakshmi / Annapurna (Abundance & Harmony)',
  Saturn: 'Lord Narayana / Shani / Kala Bhairava (Dharma & Endurance)',
  Rahu: 'Goddess Durga / Chandi (Fierce Protection)',
  Ketu: 'Lord Ganesha / Matsya Avatara (Liberation & Insight)',
};

export function computeJaiminiAnalysis(chart: KundaliChart): JaiminiAnalysis {
  const ascSign = chart.ascendant.signIndex;

  // 1. All 12 Arudha Padas
  const arudhaPadas: ArudhaPadaItem[] = Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const bhavaSign = (ascSign + idx) % 12;
    let lord: PlanetId = SIGNS[bhavaSign].lord;
    if (bhavaSign === 7) {
      lord = chart.planets.Mars.signIndex === 7 ? 'Ketu' : 'Mars';
    } else if (bhavaSign === 10) {
      lord = chart.planets.Saturn.signIndex === 10 ? 'Rahu' : 'Saturn';
    }
    const lordSign = chart.planets[lord].signIndex;
    const dist = (lordSign - bhavaSign + 12) % 12;
    let padaSign = (lordSign + dist) % 12;
    const rel = (padaSign - bhavaSign + 12) % 12;
    if (rel === 0 || rel === 6) {
      padaSign = (padaSign + 9) % 12;
    }

    const occupants = ALL_PLANETS.filter((p) => chart.planets[p].signIndex === padaSign);
    return {
      house,
      code: PADA_NAMES[idx].code,
      name: PADA_NAMES[idx].name,
      signIndex: padaSign,
      signName: SIGNS[padaSign].name,
      signSanskrit: SIGNS[padaSign].sanskrit,
      houseFromLagna: ((padaSign - ascSign + 12) % 12) + 1,
      occupants,
    };
  });

  // 2. Rashi Drishti table
  const rashiDrishti = SIGNS.map((s) => {
    const aspectsSigns = getJaiminiRashiAspects(s.index);
    const aspectingPlanets = ALL_PLANETS.filter((p) =>
      aspectsSigns.includes(chart.planets[p].signIndex)
    );
    return {
      signIndex: s.index,
      signName: s.name,
      aspectsSigns,
      aspectingPlanets,
    };
  });

  // 3. Argala & Virodhargala on key focal points (Lagna H1, 7th H7, 10th H10, Arudha Lagna)
  const evaluateArgala = (baseSign: number, targetHouse: number, targetName: string): ArgalaItem => {
    const argalaPairs = [
      { supOff: 2, obsOff: 12, label: '2nd Dhana Argala (obstructed by 12th)' },
      { supOff: 4, obsOff: 10, label: '4th Sukha Argala (obstructed by 10th)' },
      { supOff: 11, obsOff: 3, label: '11th Labha Argala (obstructed by 3rd)' },
    ];
    const primarySupport: ArgalaItem['primarySupport'] = [];
    const obstructions: ArgalaItem['obstructions'] = [];

    let net = 0;
    for (const pair of argalaPairs) {
      const supSign = (baseSign + pair.supOff - 1) % 12;
      const obsSign = (baseSign + pair.obsOff - 1) % 12;
      const supPlanets = ALL_PLANETS.filter((p) => chart.planets[p].signIndex === supSign);
      const obsPlanets = ALL_PLANETS.filter((p) => chart.planets[p].signIndex === obsSign);
      if (supPlanets.length > 0) {
        primarySupport.push({ fromHouse: pair.supOff, type: pair.label, planets: supPlanets });
      }
      if (obsPlanets.length > 0) {
        obstructions.push({ fromHouse: pair.obsOff, type: pair.label, planets: obsPlanets });
      }
      if (supPlanets.length > obsPlanets.length) net += 1;
      else if (obsPlanets.length > supPlanets.length) net -= 1;
    }

    return {
      targetHouse,
      targetName,
      primarySupport,
      obstructions,
      netStatus: net > 0 ? 'Unobstructed Argala' : net < 0 ? 'Balanced / Obstructed' : 'Neutral',
    };
  };

  const alSign = arudhaPadas[0].signIndex;
  const argalas: ArgalaItem[] = [
    evaluateArgala(ascSign, 1, 'Lagna (Self & Vitality)'),
    evaluateArgala(alSign, 1, 'Arudha Lagna (Public Standing)'),
    evaluateArgala((ascSign + 9) % 12, 10, 'Karma Bhava (10th Career)'),
    evaluateArgala((ascSign + 6) % 12, 7, 'Kalatra Bhava (7th Partnerships)'),
  ];

  // 4. Karakamsha & Ishta Devata (12th from Atmakaraka in D-9 Navamsha)
  const akPlanet = chart.jaiminiKarakas[0].planet;
  const amkPlanet = chart.jaiminiKarakas[1].planet;
  const kSign = chart.specialLagnas.karakamshaSign;
  const twelfthFromK = (kSign + 11) % 12;
  const planetsIn12thFromAK = ALL_PLANETS.filter(
    (p) => chart.vargas.D9.planetSigns[p] === twelfthFromK
  );
  const devataLord =
    planetsIn12thFromAK.length > 0 ? planetsIn12thFromAK[0] : SIGNS[twelfthFromK].lord;

  const amkD9 = chart.vargas.D9.planetSigns[amkPlanet];
  const sixthFromAmk = (amkD9 + 5) % 12;
  const palanaPlanets = ALL_PLANETS.filter((p) => chart.vargas.D9.planetSigns[p] === sixthFromAmk);
  const palanaLord = palanaPlanets.length > 0 ? palanaPlanets[0] : SIGNS[sixthFromAmk].lord;

  // 5. Classical Karakamsha Sutras
  const karakamshaSutras: string[] = [];
  const d9PlanetsInK = ALL_PLANETS.filter((p) => chart.vargas.D9.planetSigns[p] === kSign);
  if (d9PlanetsInK.length > 0) {
    karakamshaSutras.push(
      `Planets in Karakamsha (${SIGNS[kSign].name}): ${d9PlanetsInK.join(', ')} — directly infuse the soul’s vocational and spiritual calling.`
    );
  }
  const fifthFromK = (kSign + 4) % 12;
  const pIn5K = ALL_PLANETS.filter((p) => chart.vargas.D9.planetSigns[p] === fifthFromK);
  if (pIn5K.length > 0) {
    karakamshaSutras.push(
      `${pIn5K.join(', ')} in the 5th from Karakamsha (${SIGNS[fifthFromK].name}) gives natural mantra-siddhi and sharp creative intelligence.`
    );
  }
  const ninthFromK = (kSign + 8) % 12;
  const pIn9K = ALL_PLANETS.filter((p) => chart.vargas.D9.planetSigns[p] === ninthFromK);
  if (pIn9K.length > 0) {
    karakamshaSutras.push(
      `${pIn9K.join(', ')} in the 9th from Karakamsha blesses dharma, mentorship, and righteous fortune.`
    );
  }
  if (karakamshaSutras.length === 0) {
    karakamshaSutras.push(
      `Karakamsha in ${SIGNS[kSign].name} (ruled by ${SIGNS[kSign].lord}) channels ${akPlanet} Atmakaraka’s quest through ${SIGNS[kSign].element.toLowerCase()} discipline.`
    );
  }

  return {
    rashiDrishti,
    arudhaPadas,
    argalas,
    ishtaDevata: {
      karakamshaSign: SIGNS[kSign].name,
      twelfthFromKarakamsha: SIGNS[twelfthFromK].name,
      planetsIn12thFromAK,
      devataGuidance: `Ishta Devata indicated by ${devataLord}: ${DEVATA_BY_PLANET[devataLord]}.`,
    },
    palanaDevata: {
      sixthFromAmatyakaraka: SIGNS[sixthFromAmk].name,
      guidance: `Palana Devata (sustainer of career & livelihood) via ${palanaLord}: ${DEVATA_BY_PLANET[palanaLord]}.`,
    },
    karakamshaSutras,
  };
}
