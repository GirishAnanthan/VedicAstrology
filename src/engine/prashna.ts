import type { KundaliChart, PlanetId } from './types';
import { ALL_PLANETS, PLANET_META, SIGNS } from './constants';
import { norm360 } from './ephemeris';

export interface AshtamangalaInput {
  kavadiStacks: [number, number, number]; // 3 numbers 1..8 (derived from 108 cowrie shell draw)
  goldCoinHouse?: number; // 1..12 Swarna Arudha override (defaults to Kavadi stack 1)
}

export interface KeraleeyaSphuta {
  name: string;
  sanskrit: string;
  formula: string;
  longitude: number;
  signIndex: number;
  signName: string;
  degreeInSign: number;
  meaning: string;
}

export interface AshtamangalaPrashnaResult {
  kavadiDigits: [number, number, number]; // Past, Present, Future (1..8)
  ashtamangalaSum: number;
  ashtamangalaCategory: 'Dhatu (Material / Wealth)' | 'Moola (Roots / Home / Land)' | 'Jeeva (Health / People / Relationships)';
  udayaLagnaSign: number;
  udayaLagnaName: string;
  arudhaSign: number;
  arudhaName: string;
  chhatraSign: number;
  chhatraName: string;
  gulikaSign: number;
  gulikaName: string;
  sphutas: KeraleeyaSphuta[];
  mookaPrashnaInference: string;
  karyaSiddhi: {
    score: number; // 0..100
    verdict: 'Shubha Siddhi (Strong Success)' | 'Madhyama (Requires Effort / Parihara)' | 'Kashta / Badha (Obstacles Indicated)';
    factors: string[];
  };
  devaprasnaDiagnostics: Array<{
    indicator: string;
    present: boolean;
    detail: string;
    parihara: string;
  }>;
}

function reduceKavadi(n: number): number {
  const m = Math.abs(Math.floor(n)) % 8;
  return m === 0 ? 8 : m;
}

function makeSphuta(
  name: string,
  sanskrit: string,
  formula: string,
  lon: number,
  meaning: string
): KeraleeyaSphuta {
  const n = norm360(lon);
  const signIndex = Math.floor(n / 30);
  return {
    name,
    sanskrit,
    formula,
    longitude: n,
    signIndex,
    signName: SIGNS[signIndex].name,
    degreeInSign: n % 30,
    meaning,
  };
}

/**
 * Generates an authentic random 108-cowrie shell 3-stack Ashtamangala draw.
 */
export function drawAshtamangalaKavadi(): [number, number, number] {
  // Split 108 cowries into 3 random groups, reduce each mod 8 (1..8)
  const a = Math.floor(Math.random() * 36) + 12;
  const b = Math.floor(Math.random() * 36) + 12;
  const c = 108 - a - b;
  return [reduceKavadi(a), reduceKavadi(b), reduceKavadi(c)];
}

export function computeAshtamangalaPrashna(
  prashnaChart: KundaliChart,
  input: AshtamangalaInput
): AshtamangalaPrashnaResult {
  const d1 = reduceKavadi(input.kavadiStacks[0]);
  const d2 = reduceKavadi(input.kavadiStacks[1]);
  const d3 = reduceKavadi(input.kavadiStacks[2]);
  const kavadiDigits: [number, number, number] = [d1, d2, d3];

  const udayaSign = prashnaChart.ascendant.signIndex;
  const udayaLon = prashnaChart.ascendant.siderealLongitude;
  const moonLon = prashnaChart.planets.Moon.siderealLongitude;
  const sunLon = prashnaChart.planets.Sun.siderealLongitude;
  const rahuLon = prashnaChart.planets.Rahu.siderealLongitude;
  const gulikaObj = prashnaChart.upagrahas.find((u) => u.name.startsWith('Gulika'));
  const gulikaLon = gulikaObj ? gulikaObj.longitude : norm360(udayaLon + 120);
  const gulikaSign = Math.floor(gulikaLon / 30);

  // Arudha Rashi: Traditional Kerala Kavadi / Swarna Arudha
  // Maps the first Ashtamangala count (or goldCoinHouse 1..12) from Aries or Udaya:
  // In Prashna Marga, 8 Ashtamangala directions (1..8) map to signs or house offsets (1..12).
  // Here if goldCoinHouse (1..12) is specified, Arudha = (udayaSign + goldCoinHouse - 1) % 12;
  // otherwise derive Arudha sign from (d1 + d2 + d3) mod 12 (0->12) counted from Udaya!
  const rawOffset = input.goldCoinHouse
    ? ((input.goldCoinHouse - 1) % 12)
    : (((d1 + d2 + d3 - 1) % 12) + 12) % 12;
  const arudhaSign = (udayaSign + rawOffset) % 12;

  // Chhatra Rashi (Prashna Marga): (2 * Arudha - Sun) or count from Sun to Arudha added to Udaya
  const sunToArudha = (arudhaSign - prashnaChart.planets.Sun.signIndex + 12) % 12;
  const chhatraSign = (udayaSign + sunToArudha) % 12;

  // Ashtamangala Dhatu-Moola-Jeeva classification (1,4,7 -> Dhatu; 2,5,8 -> Moola; 3,6 -> Jeeva)
  const mod3 = (d1 + d2 + d3) % 3;
  const ashtamangalaCategory: AshtamangalaPrashnaResult['ashtamangalaCategory'] =
    mod3 === 1
      ? 'Dhatu (Material / Wealth)'
      : mod3 === 2
        ? 'Moola (Roots / Home / Land)'
        : 'Jeeva (Health / People / Relationships)';

  // Keraleeya Sphutas (Prashna Marga)
  const trisputaLon = norm360(udayaLon + moonLon + gulikaLon);
  const chatusputaLon = norm360(trisputaLon + sunLon);
  const panchasputaLon = norm360(chatusputaLon + rahuLon);
  const pranaLon = norm360(5 * udayaLon + gulikaLon);
  const dehaLon = norm360(8 * moonLon + gulikaLon);
  const mrityuLon = norm360(8 * gulikaLon + sunLon);

  const sphutas: KeraleeyaSphuta[] = [
    makeSphuta(
      'Trisputa',
      'त्रिस्फुट',
      'Lagna + Moon + Gulika',
      trisputaLon,
      'Master vital pulse of the Keraleeya Prashna; benefics aspecting Trisputa confirm grace and recovery.'
    ),
    makeSphuta(
      'Chatusputa',
      'चतुःस्फुट',
      'Trisputa + Sun',
      chatusputaLon,
      'Shows authority, paternal grace, and vitality of the enterprise.'
    ),
    makeSphuta(
      'Panchasputa',
      'पञ्चस्फुट',
      'Chatusputa + Rahu',
      panchasputaLon,
      'Reveals hidden obstacles, unconventional turns, or Naga/karmic currents.'
    ),
    makeSphuta(
      'Prana Sphuta',
      'प्राण स्फुट',
      '5 × Lagna + Gulika',
      pranaLon,
      'Life-force and momentum behind the question.'
    ),
    makeSphuta(
      'Deha Sphuta',
      'देह स्फुट',
      '8 × Moon + Gulika',
      dehaLon,
      'Physical body, health resilience, and tangible manifestation.'
    ),
    makeSphuta(
      'Mrityu Sphuta',
      'मृत्यु स्फुट',
      '8 × Gulika + Sun',
      mrityuLon,
      'Vulnerable zone; avoid major commitments when Moon transits this sign.'
    ),
  ];

  // Mooka Prashna (Inferring silent question from Arudha house from Udaya)
  const arudhaHouseFromUdaya = ((arudhaSign - udayaSign + 12) % 12) + 1;
  const mookaTopics: Record<number, string> = {
    1: 'Health, personal identity, or a pivotal life decision.',
    2: 'Family harmony, finances, wealth preservation, or speech/contracts.',
    3: 'Siblings, courage, short travel, or communication/negotiation.',
    4: 'Home, real estate, mother, vehicles, or peace of mind.',
    5: 'Children, creative projects, education, or romance.',
    6: 'Health recovery, debt, litigation, workplace rivalry, or daily service.',
    7: 'Marriage, spouse, business partnership, or lost items/travel return.',
    8: 'Hidden anxiety, chronic issues, inheritance, or sudden transformation.',
    9: 'Dharma, father, spiritual guidance, higher studies, or long-distance fortune.',
    10: 'Career, promotion, reputation, business direction, or leadership.',
    11: 'Expected gains, income, elder friends, or fulfillment of a long-held wish.',
    12: 'Foreign travel, expenses, sleep/rest, spiritual release, or hidden losses.',
  };
  const mookaPrashnaInference =
    `Arudha falls in ${SIGNS[arudhaSign].name} (House ${arudhaHouseFromUdaya} from Udaya Lagna ${SIGNS[udayaSign].name}) with ${ashtamangalaCategory} resonance: ` +
    `the unspoken core inquiry centers on ${mookaTopics[arudhaHouseFromUdaya].toLowerCase()}`;

  // Karya Siddhi (Success evaluation per Prashna Marga)
  let score = 55;
  const factors: string[] = [];

  if ([1, 3, 4, 5, 9, 10, 11].includes(arudhaHouseFromUdaya)) {
    score += 18;
    factors.push(`Arudha in House ${arudhaHouseFromUdaya} from Udaya (favorable Siddhi geometry).`);
  } else if ([6, 8, 12].includes(arudhaHouseFromUdaya)) {
    score -= 18;
    factors.push(`Arudha in House ${arudhaHouseFromUdaya} from Udaya (Dusthana Badha — requires patience & remedy).`);
  }

  const benefics: PlanetId[] = ['Jupiter', 'Venus', 'Mercury'];
  const malefics: PlanetId[] = ['Saturn', 'Mars', 'Rahu', 'Ketu'];

  const kendraBenefics = benefics.filter((b) =>
    [1, 4, 7, 10].includes(prashnaChart.planets[b].houseWholeSign)
  );
  const kendraMalefics = malefics.filter((m) =>
    [1, 4, 7, 10].includes(prashnaChart.planets[m].houseWholeSign)
  );
  if (kendraBenefics.length > 0) {
    score += 12;
    factors.push(`Natural benefics in Kendra (${kendraBenefics.join(', ')}) protect the outcome.`);
  }
  if (kendraMalefics.length >= 2) {
    score -= 12;
    factors.push(`Multiple malefics in Kendra (${kendraMalefics.join(', ')}) indicate friction to clear first.`);
  }

  // Trisputa vs Jupiter/Gulika
  const trisputaSign = Math.floor(trisputaLon / 30);
  if (prashnaChart.planets.Jupiter.signIndex === trisputaSign || prashnaChart.planets.Jupiter.aspectsPlanets.length > 0) {
    const jupAspectsTrisputa = [0, 4, 6, 8].some(
      (off) => (prashnaChart.planets.Jupiter.signIndex + off) % 12 === trisputaSign
    );
    if (jupAspectsTrisputa) {
      score += 14;
      factors.push(`Jupiter blesses Trisputa (${SIGNS[trisputaSign].name}) — classic Keraleeya assurance of grace.`);
    }
  }

  if (gulikaSign === udayaSign || gulikaSign === arudhaSign) {
    score -= 12;
    factors.push(`Gulika occupies ${gulikaSign === udayaSign ? 'Udaya Lagna' : 'Arudha Rashi'} — purify via Parihara before acting.`);
  }

  // Lagna lord & Arudha lord relationship
  const udayaLord = SIGNS[udayaSign].lord;
  const arudhaLord = SIGNS[arudhaSign].lord;
  if (udayaLord === arudhaLord || prashnaChart.planets[udayaLord].signIndex === arudhaSign) {
    score += 10;
    factors.push(`Udaya lord (${udayaLord}) connects directly with Arudha (${SIGNS[arudhaSign].name}).`);
  }

  score = Math.max(10, Math.min(98, score));
  const verdict: AshtamangalaPrashnaResult['karyaSiddhi']['verdict'] =
    score >= 68
      ? 'Shubha Siddhi (Strong Success)'
      : score >= 45
        ? 'Madhyama (Requires Effort / Parihara)'
        : 'Kashta / Badha (Obstacles Indicated)';

  // Devaprasna / Keraleeya Parihara Diagnostics
  const rahuInKendra = [1, 4, 7, 10].includes(prashnaChart.planets.Rahu.houseWholeSign);
  const sarpaPresent =
    rahuInKendra ||
    prashnaChart.planets.Rahu.signIndex === arudhaSign ||
    prashnaChart.planets.Rahu.signIndex === prashnaChart.planets.Moon.signIndex;

  const pitruPresent =
    prashnaChart.planets.Sun.signIndex === prashnaChart.planets.Rahu.signIndex ||
    prashnaChart.planets.Sun.signIndex === prashnaChart.planets.Saturn.signIndex ||
    prashnaChart.planets.Sun.houseWholeSign === 8 ||
    prashnaChart.planets.Sun.houseWholeSign === 12;

  const badhakaSign = [0, 3, 6, 9].includes(udayaSign)
    ? (udayaSign + 10) % 12
    : [1, 4, 7, 10].includes(udayaSign)
      ? (udayaSign + 8) % 12
      : (udayaSign + 6) % 12;
  const badhakaLord = SIGNS[badhakaSign].lord;
  const badhaOccupied = ALL_PLANETS.filter((p) => prashnaChart.planets[p].signIndex === badhakaSign);

  const devaprasnaDiagnostics: AshtamangalaPrashnaResult['devaprasnaDiagnostics'] = [
    {
      indicator: 'Sarpa / Naga Dosha Check',
      present: sarpaPresent,
      detail: sarpaPresent
        ? `Rahu influences ${rahuInKendra ? `Kendra H${prashnaChart.planets.Rahu.houseWholeSign}` : 'Arudha/Moon axis'}.`
        : 'Rahu does not afflict primary Prashna Kendras or Moon.',
      parihara: 'Sarpa Suktam / Subramanya or Nagadevata Archana; avoid disturbing natural water/grove habitats.',
    },
    {
      indicator: 'Pitru / Ancestral Karma Check',
      present: pitruPresent,
      detail: pitruPresent
        ? `Sun sits in H${prashnaChart.planets.Sun.houseWholeSign} or conjoins Saturn/Rahu.`
        : 'Luminaries are clear of ancestral affliction in the Prashna chart.',
      parihara: 'Tilatarpanam / Pitru prayers on Amavasya and honoring elders.',
    },
    {
      indicator: 'Badhaka & Gulika Check',
      present: badhaOccupied.length > 0 || gulikaSign === udayaSign,
      detail: `Badhaka Rashi is ${SIGNS[badhakaSign].name} (lord ${badhakaLord})${badhaOccupied.length ? `, occupied by ${badhaOccupied.join(', ')}` : ''}. Gulika is in ${SIGNS[gulikaSign].name}.`,
      parihara: `Propitiate ${badhakaLord}'s Devata (${PLANET_META[badhakaLord].sanskrit}) and recite Mrityunjaya/Sudarshana mantra for obstacle removal.`,
    },
  ];

  return {
    kavadiDigits,
    ashtamangalaSum: d1 + d2 + d3,
    ashtamangalaCategory,
    udayaLagnaSign: udayaSign,
    udayaLagnaName: SIGNS[udayaSign].name,
    arudhaSign,
    arudhaName: SIGNS[arudhaSign].name,
    chhatraSign,
    chhatraName: SIGNS[chhatraSign].name,
    gulikaSign,
    gulikaName: SIGNS[gulikaSign].name,
    sphutas,
    mookaPrashnaInference,
    karyaSiddhi: { score, verdict, factors },
    devaprasnaDiagnostics,
  };
}
