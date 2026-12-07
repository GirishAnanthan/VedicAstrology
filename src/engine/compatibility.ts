import type { KundaliChart, SevenPlanetId } from './types';
import { NAKSHATRAS, SIGNS } from './constants';
import { getNaturalRelation } from './vargas';

export interface KootaItem {
  name: string;
  sanskrit: string;
  maxPoints: number;
  points: number;
  person1Value: string;
  person2Value: string;
  status: 'Excellent' | 'Good' | 'Neutral' | 'Dosha' | 'Cancelled';
  note: string;
}

export interface DashakootaItem {
  name: string;
  match: boolean;
  detail: string;
}

export interface PapaSamyaResult {
  person1Points: number;
  person2Points: number;
  balanced: boolean;
  note: string;
}

export interface MilanResult {
  totalPoints: number;
  maxPoints: 36;
  verdict: 'Uttama (Highly Compatible)' | 'Madhyama (Good Match)' | 'Samanya (Moderate — Needs Care)' | 'Challenging';
  kootas: KootaItem[];
  dashakoota: {
    score: number;
    maxScore: 10;
    items: DashakootaItem[];
  };
  papaSamya: PapaSamyaResult;
  manglikCheck: {
    person1Manglik: boolean;
    person2Manglik: boolean;
    compatible: boolean;
    note: string;
  };
  overallSummary: string;
}

// Vashya categories per sign (0=Aries..11=Pisces)
const VASHYA_CAT: Record<number, 'Quadruped' | 'Human' | 'Water' | 'Wild' | 'Insect'> = {
  0: 'Quadruped',
  1: 'Quadruped',
  2: 'Human',
  3: 'Water',
  4: 'Wild',
  5: 'Human',
  6: 'Human',
  7: 'Insect',
  8: 'Human', // 1st half Human, 2nd Quadruped — handle by degree
  9: 'Water', // 1st half Quadruped, 2nd Water — handle by degree
  10: 'Human',
  11: 'Water',
};

function getVashyaType(signIndex: number, degree: number): 'Quadruped' | 'Human' | 'Water' | 'Wild' | 'Insect' {
  if (signIndex === 8) return degree < 15 ? 'Human' : 'Quadruped';
  if (signIndex === 9) return degree < 15 ? 'Quadruped' : 'Water';
  return VASHYA_CAT[signIndex];
}

// Yoni compatibility matrix (0..4) for 14 animal types
const YONI_ANIMALS = [
  'Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat',
  'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion',
] as const;

const YONI_ENEMIES: Array<[string, string]> = [
  ['Horse', 'Buffalo'],
  ['Elephant', 'Lion'],
  ['Sheep', 'Monkey'],
  ['Serpent', 'Mongoose'],
  ['Dog', 'Deer'],
  ['Cat', 'Rat'],
  ['Cow', 'Tiger'],
];

const VARNA_RANK: Record<string, number> = {
  Shudra: 1,
  Vaishya: 2,
  Kshatriya: 3,
  Brahmin: 4,
};

function getRashiVarna(signIndex: number): 'Brahmin' | 'Kshatriya' | 'Vaishya' | 'Shudra' {
  if ([3, 7, 11].includes(signIndex)) return 'Brahmin';
  if ([0, 4, 8].includes(signIndex)) return 'Kshatriya';
  if ([1, 5, 9].includes(signIndex)) return 'Vaishya';
  return 'Shudra';
}

export function computeKundaliMilan(
  person1: KundaliChart, // Traditionally Bride / Partner A
  person2: KundaliChart  // Traditionally Groom / Partner B
): MilanResult {
  const m1 = person1.planets.Moon;
  const m2 = person2.planets.Moon;
  const n1 = NAKSHATRAS[m1.nakshatraIndex];
  const n2 = NAKSHATRAS[m2.nakshatraIndex];
  const s1 = m1.signIndex;
  const s2 = m2.signIndex;

  // 1. Varna (1 pt)
  const v1 = getRashiVarna(s1);
  const v2 = getRashiVarna(s2);
  const varnaPts = VARNA_RANK[v2] >= VARNA_RANK[v1] ? 1 : 0;

  // 2. Vashya (2 pts)
  const va1 = getVashyaType(s1, m1.degreeInSign);
  const va2 = getVashyaType(s2, m2.degreeInSign);
  let vashyaPts = 0;
  if (va1 === va2) vashyaPts = 2;
  else if (
    (va1 === 'Human' && (va2 === 'Quadruped' || va2 === 'Water')) ||
    (va2 === 'Human' && (va1 === 'Quadruped' || va1 === 'Water'))
  )
    vashyaPts = 1;
  else if (
    (va1 === 'Wild' && (va2 === 'Human' || va2 === 'Quadruped')) ||
    (va2 === 'Wild' && (va1 === 'Human' || va1 === 'Quadruped'))
  )
    vashyaPts = 0.5;
  else vashyaPts = 1;

  // 3. Tara (3 pts)
  const taraFrom1to2 = (((m2.nakshatraIndex - m1.nakshatraIndex + 27) % 27) % 9) + 1;
  const taraFrom2to1 = (((m1.nakshatraIndex - m2.nakshatraIndex + 27) % 27) % 9) + 1;
  const badTaras = [3, 5, 7];
  const t1Bad = badTaras.includes(taraFrom1to2);
  const t2Bad = badTaras.includes(taraFrom2to1);
  const taraPts = !t1Bad && !t2Bad ? 3 : t1Bad && t2Bad ? 0 : 1.5;

  // 4. Yoni (4 pts)
  let yoniPts = 2;
  if (n1.yoniAnimal === n2.yoniAnimal) {
    yoniPts = n1.yoniGender !== n2.yoniGender ? 4 : 3;
  } else {
    const isEnemy = YONI_ENEMIES.some(
      ([a, b]) =>
        (n1.yoniAnimal === a && n2.yoniAnimal === b) ||
        (n1.yoniAnimal === b && n2.yoniAnimal === a)
    );
    yoniPts = isEnemy ? 0 : 2;
  }

  // 5. Graha Maitri (5 pts)
  const l1 = SIGNS[s1].lord as SevenPlanetId;
  const l2 = SIGNS[s2].lord as SevenPlanetId;
  const r12 = getNaturalRelation(l1, l2);
  const r21 = getNaturalRelation(l2, l1);
  let maitriPts = 0;
  if (l1 === l2) maitriPts = 5;
  else if (r12 === 'Friend' && r21 === 'Friend') maitriPts = 5;
  else if ((r12 === 'Friend' && r21 === 'Neutral') || (r21 === 'Friend' && r12 === 'Neutral'))
    maitriPts = 4;
  else if (r12 === 'Neutral' && r21 === 'Neutral') maitriPts = 3;
  else if ((r12 === 'Friend' && r21 === 'Enemy') || (r21 === 'Friend' && r12 === 'Enemy'))
    maitriPts = 1;
  else if ((r12 === 'Neutral' && r21 === 'Enemy') || (r21 === 'Neutral' && r12 === 'Enemy'))
    maitriPts = 0.5;
  else maitriPts = 0;

  // 6. Gana (6 pts)
  let ganaPts = 0;
  if (n1.gana === n2.gana) ganaPts = 6;
  else if (
    (n1.gana === 'Deva' && n2.gana === 'Manushya') ||
    (n1.gana === 'Manushya' && n2.gana === 'Deva')
  )
    ganaPts = 5;
  else if (n1.gana === 'Rakshasa' && n2.gana === 'Manushya') ganaPts = 1;
  else if (n1.gana === 'Manushya' && n2.gana === 'Rakshasa') ganaPts = 0;
  else ganaPts = 0; // Deva-Rakshasa

  // 7. Bhakoot (7 pts)
  const dist1to2 = ((s2 - s1 + 12) % 12) + 1;
  const isBadBhakoot = [2, 5, 6, 8, 9, 12].includes(dist1to2);
  // Classical cancellation: same Rashi lord or mutual Friends in Graha Maitri
  const bhakootCancelled = isBadBhakoot && (l1 === l2 || maitriPts >= 4);
  const bhakootPts = !isBadBhakoot ? 7 : bhakootCancelled ? 7 : 0;

  // 8. Nadi (8 pts)
  const sameNadi = n1.nadi === n2.nadi;
  // Classical Nadi Dosha cancellation: same Moon sign with different Nakshatras, or same Nakshatra with different Padas/signs
  const nadiCancelled =
    sameNadi &&
    ((s1 === s2 && n1.index !== n2.index) || (n1.index === n2.index && m1.nakshatraPada !== m2.nakshatraPada));
  const nadiPts = !sameNadi ? 8 : nadiCancelled ? 8 : 0;

  const kootas: KootaItem[] = [
    {
      name: 'Varna',
      sanskrit: 'वर्ण (1)',
      maxPoints: 1,
      points: varnaPts,
      person1Value: v1,
      person2Value: v2,
      status: varnaPts === 1 ? 'Good' : 'Neutral',
      note: 'Spiritual & ego alignment.',
    },
    {
      name: 'Vashya',
      sanskrit: 'वश्य (2)',
      maxPoints: 2,
      points: vashyaPts,
      person1Value: va1,
      person2Value: va2,
      status: vashyaPts >= 1.5 ? 'Good' : 'Neutral',
      note: 'Mutual attraction & temperament resonance.',
    },
    {
      name: 'Tara',
      sanskrit: 'तारा (3)',
      maxPoints: 3,
      points: taraPts,
      person1Value: `Tara ${taraFrom1to2}`,
      person2Value: `Tara ${taraFrom2to1}`,
      status: taraPts === 3 ? 'Excellent' : taraPts === 0 ? 'Dosha' : 'Neutral',
      note: 'Destined fortune, health & longevity rhythm.',
    },
    {
      name: 'Yoni',
      sanskrit: 'योनि (4)',
      maxPoints: 4,
      points: yoniPts,
      person1Value: n1.yoni,
      person2Value: n2.yoni,
      status: yoniPts >= 3 ? 'Excellent' : yoniPts === 0 ? 'Dosha' : 'Good',
      note: 'Physical & instinctual intimacy compatibility.',
    },
    {
      name: 'Graha Maitri',
      sanskrit: 'ग्रहमैत्री (5)',
      maxPoints: 5,
      points: maitriPts,
      person1Value: `${SIGNS[s1].name} (${l1})`,
      person2Value: `${SIGNS[s2].name} (${l2})`,
      status: maitriPts >= 4 ? 'Excellent' : maitriPts >= 3 ? 'Good' : 'Dosha',
      note: 'Mental friendship & intellectual harmony between Moon lords.',
    },
    {
      name: 'Gana',
      sanskrit: 'गण (6)',
      maxPoints: 6,
      points: ganaPts,
      person1Value: n1.gana,
      person2Value: n2.gana,
      status: ganaPts >= 5 ? 'Excellent' : ganaPts === 0 ? 'Dosha' : 'Neutral',
      note: 'Core behavioral temperament (Deva, Manushya, Rakshasa).',
    },
    {
      name: 'Bhakoot',
      sanskrit: 'भकूट (7)',
      maxPoints: 7,
      points: bhakootPts,
      person1Value: SIGNS[s1].name,
      person2Value: SIGNS[s2].name,
      status: !isBadBhakoot ? 'Excellent' : bhakootCancelled ? 'Cancelled' : 'Dosha',
      note: bhakootCancelled
        ? `Rashi spacing ${dist1to2} mitigated by strong Rashi-lord friendship (${l1} & ${l2}).`
        : !isBadBhakoot
          ? 'Harmonious emotional and family prosperity axis.'
          : `Challenging Rashi spacing (${dist1to2} axis) requiring conscious alignment.`,
    },
    {
      name: 'Nadi',
      sanskrit: 'नाड़ी (8)',
      maxPoints: 8,
      points: nadiPts,
      person1Value: n1.nadi,
      person2Value: n2.nadi,
      status: !sameNadi ? 'Excellent' : nadiCancelled ? 'Cancelled' : 'Dosha',
      note: !sameNadi
        ? 'Distinct physiological & genetic constitution (Prakriti).'
        : nadiCancelled
          ? 'Same Nadi technically mitigated by distinct Nakshatra/Pada configuration.'
          : 'Same Nadi (Nadi Dosha): indicates very similar constitutional energies; review health/progeny factors carefully.',
    },
  ];

  const totalPoints = Number(kootas.reduce((acc, k) => acc + k.points, 0).toFixed(1));

  // Manglik Check (uncancelled Mangal Dosha)
  const p1Mangal = person1.yogas.find((y) => y.id === 'mangal-dosha');
  const p2Mangal = person2.yogas.find((y) => y.id === 'mangal-dosha');
  const p1ActiveManglik = Boolean(p1Mangal && p1Mangal.polarity === 'Malefic');
  const p2ActiveManglik = Boolean(p2Mangal && p2Mangal.polarity === 'Malefic');
  const manglikCompatible = p1ActiveManglik === p2ActiveManglik;

  const verdict: MilanResult['verdict'] =
    totalPoints >= 27
      ? 'Uttama (Highly Compatible)'
      : totalPoints >= 18
        ? 'Madhyama (Good Match)'
        : totalPoints >= 14
          ? 'Samanya (Moderate — Needs Care)'
          : 'Challenging';

  // South Indian Dashakoota (10 Porutham)
  const nakDist = ((m2.nakshatraIndex - m1.nakshatraIndex + 27) % 27) + 1;
  const dinaOk = ![2, 4, 6, 8, 9, 11, 13, 15, 17, 19, 21, 23, 25].includes(nakDist) || nakDist === 27;
  const mahendraOk = [4, 7, 10, 13, 16, 19, 22, 25].includes(nakDist);
  const streeDeergaOk = nakDist > 13;
  const rajjuSame = n1.index % 3 === n2.index % 3;
  const vedhaPairs: Array<[number, number]> = [
    [0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20], [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
  ];
  const hasVedha = vedhaPairs.some(
    ([a, b]) => (m1.nakshatraIndex === a && m2.nakshatraIndex === b) || (m1.nakshatraIndex === b && m2.nakshatraIndex === a)
  );

  const dashaItems: DashakootaItem[] = [
    { name: 'Dina (Health & Longevity)', match: dinaOk, detail: dinaOk ? 'Supportive daily harmony' : 'Moderate daily rhythm' },
    { name: 'Gana (Temperament)', match: ganaPts >= 5, detail: `${n1.gana} & ${n2.gana}` },
    { name: 'Mahendra (Progeny & Wealth)', match: mahendraOk, detail: mahendraOk ? 'Supports family growth' : 'Neutral progeny spacing' },
    { name: 'Stree Deergha (Prosperity)', match: streeDeergaOk, detail: `Star distance ${nakDist}/27` },
    { name: 'Yoni (Intimacy)', match: yoniPts >= 2, detail: `${n1.yoni} & ${n2.yoni}` },
    { name: 'Rashi (Moon Sign)', match: bhakootPts > 0, detail: `${SIGNS[s1].name} & ${SIGNS[s2].name}` },
    { name: 'Rashi Adhipati (Mind Sync)', match: maitriPts >= 3, detail: `${l1} & ${l2}` },
    { name: 'Vashya (Attraction)', match: vashyaPts >= 1, detail: `${va1} & ${va2}` },
    { name: 'Rajju (Longevity Bond)', match: !rajjuSame, detail: !rajjuSame ? 'No Rajju Dosha' : 'Same Rajju group — review 7th lord' },
    { name: 'Vedha (Obstacle Check)', match: !hasVedha, detail: !hasVedha ? 'Free from Nakshatra Vedha' : 'Nakshatra Vedha noted' },
  ];
  const dashaScore = dashaItems.filter((d) => d.match).length;

  // Papa Samya (Malefic Balance across Lagna, Moon, Venus for Sun, Mars, Saturn, Rahu/Ketu)
  const calcPapa = (ch: KundaliChart): number => {
    const papaHouses = new Set([1, 2, 4, 7, 8, 12]);
    let pts = 0;
    const refs = [ch.ascendant.signIndex, ch.planets.Moon.signIndex, ch.planets.Venus.signIndex];
    const malefics: Array<'Sun' | 'Mars' | 'Saturn' | 'Rahu'> = ['Sun', 'Mars', 'Saturn', 'Rahu'];
    for (const r of refs) {
      for (const m of malefics) {
        const h = ((ch.planets[m].signIndex - r + 12) % 12) + 1;
        if (papaHouses.has(h)) pts += m === 'Mars' ? 2 : 1;
      }
    }
    return pts;
  };
  const p1Papa = calcPapa(person1);
  const p2Papa = calcPapa(person2);
  const papaBalanced = Math.abs(p1Papa - p2Papa) <= 3;

  const overallSummary =
    `Total Ashtakoota score is ${totalPoints} / 36 (${verdict}), with South Indian Dashakoota ${dashaScore}/10. ` +
    `Mental resonance (Graha Maitri) scores ${maitriPts}/5, Papa Samya malefic balance is ${papaBalanced ? 'well balanced' : 'slightly uneven'} (${p1Papa} vs ${p2Papa}), and Kuja/Mangal balance is ${manglikCompatible ? 'harmonized' : 'asymmetric'}.`;

  return {
    totalPoints,
    maxPoints: 36,
    verdict,
    kootas,
    dashakoota: {
      score: dashaScore,
      maxScore: 10,
      items: dashaItems,
    },
    papaSamya: {
      person1Points: p1Papa,
      person2Points: p2Papa,
      balanced: papaBalanced,
      note: papaBalanced
        ? `Well-balanced malefic weight (${p1Papa} vs ${p2Papa} Papa points across Lagna, Moon & Venus).`
        : `Malefic weight differs (${p1Papa} vs ${p2Papa}); inspect 7th house & D-9 Navamsha strength.`,
    },
    manglikCheck: {
      person1Manglik: p1ActiveManglik,
      person2Manglik: p2ActiveManglik,
      compatible: manglikCompatible,
      note: manglikCompatible
        ? p1ActiveManglik
          ? 'Both charts carry active Mars placement, balancing each other.'
          : 'Neither chart has uncancelled Mangal Dosha.'
        : 'Asymmetric Mangal Dosha detected — compare 7th lord & Navamsha (D-9) strength closely.',
    },
    overallSummary,
  };
}

export { YONI_ANIMALS };
