import type {
  CharaDashaNode,
  DashaNode,
  PlanetId,
  YoginiDashaNode,
} from './types';
import {
  NAKSHATRAS,
  PLANET_META,
  SIGNS,
  VIMSHOTTARI_ORDER,
  VIMSHOTTARI_YEARS,
  YOGINI_ORDER,
} from './constants';
import { norm360 } from './ephemeris';

export interface AshtottariDashaNode {
  planet: PlanetId;
  startDate: Date;
  endDate: Date;
  years: number;
  isCurrent: boolean;
}

export interface KalachakraDashaNode {
  signIndex: number;
  signName: string;
  startDate: Date;
  endDate: Date;
  years: number;
  group: 'Savya' | 'Apasavya';
  isCurrent: boolean;
}

export interface NarayanaDashaNode {
  signIndex: number;
  signName: string;
  signSanskrit: string;
  startDate: Date;
  endDate: Date;
  years: number;
  isCurrent: boolean;
}

const DAYS_PER_YEAR = 365.2425;

function addYears(date: Date, years: number, daysPerYear = DAYS_PER_YEAR): Date {
  return new Date(date.getTime() + years * daysPerYear * 24 * 60 * 60 * 1000);
}

/**
 * Generates Vimshottari Mahadasha -> Antardasha -> Pratyantardasha tree (level 1..3; level 4 computed on demand).
 */
export function computeVimshottariDashas(
  moonSiderealLon: number,
  birthUtcDate: Date,
  referenceDate: Date = new Date(),
  daysPerYear: number = DAYS_PER_YEAR
): DashaNode[] {
  const lon = norm360(moonSiderealLon);
  const nakSpan = 360 / 27; // 13.3333333...
  const nakIndex = Math.min(26, Math.floor(lon / nakSpan));
  const nakLord = NAKSHATRAS[nakIndex].lord;

  const fractionElapsed = (lon % nakSpan) / nakSpan;
  const fractionRemaining = 1 - fractionElapsed;

  const startIdx = VIMSHOTTARI_ORDER.indexOf(nakLord);
  const totalBirthMdYears = VIMSHOTTARI_YEARS[nakLord];
  const balanceYears = totalBirthMdYears * fractionRemaining;
  // Exact theoretical start of the birth Mahadasha (before birth)
  const birthMdTheoreticalStart = addYears(birthUtcDate, -totalBirthMdYears * fractionElapsed, daysPerYear);

  const nowMs = referenceDate.getTime();
  const mahadashas: DashaNode[] = [];

  let cursorStart = birthMdTheoreticalStart;
  for (let i = 0; i < 9; i++) {
    const mdPlanet = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const mdYears = VIMSHOTTARI_YEARS[mdPlanet];
    const mdEnd = addYears(cursorStart, mdYears, daysPerYear);
    const effectiveStart = i === 0 ? birthUtcDate : cursorStart;

    const adNodes: DashaNode[] = [];
    const adStartIdx = VIMSHOTTARI_ORDER.indexOf(mdPlanet);
    let adCursor = cursorStart;

    for (let j = 0; j < 9; j++) {
      const adPlanet = VIMSHOTTARI_ORDER[(adStartIdx + j) % 9];
      const adYears = (mdYears * VIMSHOTTARI_YEARS[adPlanet]) / 120;
      const adEnd = addYears(adCursor, adYears, daysPerYear);

      // Only keep Antardashas that end after birth
      if (adEnd.getTime() > birthUtcDate.getTime()) {
        const effAdStart = adCursor.getTime() < birthUtcDate.getTime() ? birthUtcDate : adCursor;
        const pdNodes: DashaNode[] = [];
        const pdStartIdx = VIMSHOTTARI_ORDER.indexOf(adPlanet);
        let pdCursor = adCursor;

        for (let k = 0; k < 9; k++) {
          const pdPlanet = VIMSHOTTARI_ORDER[(pdStartIdx + k) % 9];
          const pdYears = (adYears * VIMSHOTTARI_YEARS[pdPlanet]) / 120;
          const pdEnd = addYears(pdCursor, pdYears, daysPerYear);
          if (pdEnd.getTime() > birthUtcDate.getTime()) {
            const effPdStart =
              pdCursor.getTime() < birthUtcDate.getTime() ? birthUtcDate : pdCursor;
            pdNodes.push({
              planet: pdPlanet,
              level: 3,
              startDate: effPdStart,
              endDate: pdEnd,
              years: pdYears,
              isCurrent: nowMs >= effPdStart.getTime() && nowMs < pdEnd.getTime(),
            });
          }
          pdCursor = pdEnd;
        }

        adNodes.push({
          planet: adPlanet,
          level: 2,
          startDate: effAdStart,
          endDate: adEnd,
          years: adYears,
          isCurrent: nowMs >= effAdStart.getTime() && nowMs < adEnd.getTime(),
          children: pdNodes,
        });
      }
      adCursor = adEnd;
    }

    mahadashas.push({
      planet: mdPlanet,
      level: 1,
      startDate: effectiveStart,
      endDate: mdEnd,
      years: i === 0 ? balanceYears : mdYears,
      isCurrent: nowMs >= effectiveStart.getTime() && nowMs < mdEnd.getTime(),
      children: adNodes,
    });

    cursorStart = mdEnd;
  }

  return mahadashas;
}

/**
 * Generates Sookshma (Level 4) Dashas on demand for any Pratyantardasha node.
 */
export function computeSookshmaDashas(
  pdNode: DashaNode,
  referenceDate: Date = new Date()
): DashaNode[] {
  const startIdx = VIMSHOTTARI_ORDER.indexOf(pdNode.planet);
  const totalMs = pdNode.endDate.getTime() - pdNode.startDate.getTime();
  const nowMs = referenceDate.getTime();
  const nodes: DashaNode[] = [];
  let cursor = pdNode.startDate.getTime();

  for (let i = 0; i < 9; i++) {
    const p = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const spanMs = (totalMs * VIMSHOTTARI_YEARS[p]) / 120;
    const endMs = cursor + spanMs;
    nodes.push({
      planet: p,
      level: 4,
      startDate: new Date(cursor),
      endDate: new Date(endMs),
      years: (pdNode.years * VIMSHOTTARI_YEARS[p]) / 120,
      isCurrent: nowMs >= cursor && nowMs < endMs,
    });
    cursor = endMs;
  }
  return nodes;
}

/**
 * Yogini Dasha (36-year cycle, 3 cycles = 108 years).
 */
export function computeYoginiDashas(
  moonSiderealLon: number,
  birthUtcDate: Date,
  referenceDate: Date = new Date(),
  daysPerYear: number = DAYS_PER_YEAR
): YoginiDashaNode[] {
  const lon = norm360(moonSiderealLon);
  const nakSpan = 360 / 27;
  const nakIdx0 = Math.min(26, Math.floor(lon / nakSpan));
  const fracElapsed = (lon % nakSpan) / nakSpan;

  // Classic formula: (NakNum(1..27) + 3) mod 8; 1=Mangala(idx 0), ..., 0=Sankata(idx 7)
  const startYoginiIdx = (nakIdx0 + 1 + 3 - 1) % 8;
  const firstYogini = YOGINI_ORDER[startYoginiIdx];
  const theoreticalStart = addYears(birthUtcDate, -firstYogini.years * fracElapsed, daysPerYear);

  const nowMs = referenceDate.getTime();
  const list: YoginiDashaNode[] = [];
  let cursor = theoreticalStart;

  // 2.5 cycles (~90-108 years)
  for (let i = 0; i < 24; i++) {
    const y = YOGINI_ORDER[(startYoginiIdx + i) % 8];
    const end = addYears(cursor, y.years, daysPerYear);
    const effStart = i === 0 ? birthUtcDate : cursor;

    const children: YoginiDashaNode[] = [];
    let subCursor = cursor;
    for (let j = 0; j < 8; j++) {
      const subY = YOGINI_ORDER[(startYoginiIdx + i + j) % 8];
      const subYears = (y.years * subY.years) / 36;
      const subEnd = addYears(subCursor, subYears, daysPerYear);
      if (subEnd.getTime() > birthUtcDate.getTime()) {
        const effSubStart = subCursor.getTime() < birthUtcDate.getTime() ? birthUtcDate : subCursor;
        children.push({
          yogini: subY.name,
          planet: subY.planet,
          startDate: effSubStart,
          endDate: subEnd,
          years: subYears,
          isCurrent: nowMs >= effSubStart.getTime() && nowMs < subEnd.getTime(),
        });
      }
      subCursor = subEnd;
    }

    list.push({
      yogini: y.name,
      planet: y.planet,
      startDate: effStart,
      endDate: end,
      years: i === 0 ? y.years * (1 - fracElapsed) : y.years,
      isCurrent: nowMs >= effStart.getTime() && nowMs < end.getTime(),
      children,
    });
    cursor = end;
  }

  return list;
}

/**
 * Jaimini Chara Karakas (7-karaka scheme: Sun through Saturn sorted descending by degree in sign).
 */
export function computeJaiminiKarakas(planetLons: Record<PlanetId, number>): Array<{
  karaka: string;
  fullName: string;
  planet: PlanetId;
  degreeInSign: number;
  meaning: string;
}> {
  const defs = [
    { karaka: 'AK', fullName: 'Atmakaraka', meaning: 'Soul significator, core life purpose & spiritual desire' },
    { karaka: 'AmK', fullName: 'Amatyakaraka', meaning: 'Career, advisors, status & executive accomplishment' },
    { karaka: 'BK', fullName: 'Bhratrukaraka', meaning: 'Siblings, mentors, courage & initiative' },
    { karaka: 'MK', fullName: 'Matrukaraka', meaning: 'Mother, emotional security, home & property' },
    { karaka: 'PK', fullName: 'Putrakaraka', meaning: 'Children, creativity, intelligence & followers' },
    { karaka: 'GK', fullName: 'Gnatikaraka', meaning: 'Obstacles, competitors, health challenges & service' },
    { karaka: 'DK', fullName: 'Darakaraka', meaning: 'Spouse, committed partnerships & complementary traits' },
  ];

  const seven: PlanetId[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const sorted = seven
    .map((planet) => ({
      planet,
      degreeInSign: norm360(planetLons[planet]) % 30,
    }))
    .sort((a, b) => b.degreeInSign - a.degreeInSign);

  return sorted.map((item, idx) => ({
    ...defs[idx],
    planet: item.planet,
    degreeInSign: item.degreeInSign,
  }));
}

/**
 * Jaimini Chara Dasha (K.N. Rao system).
 */
export function computeCharaDashas(
  ascSign: number,
  planetSigns: Record<PlanetId, number>,
  birthUtcDate: Date,
  referenceDate: Date = new Date(),
  daysPerYear: number = DAYS_PER_YEAR
): CharaDashaNode[] {
  // Direction of progression based on 9th house from Lagna:
  // Odd-footed signs (0,1,2, 6,7,8 -> Aries,Taurus,Gemini,Libra,Scorpio,Sagittarius) count forward;
  // Even-footed signs (3,4,5, 9,10,11 -> Cancer,Leo,Virgo,Capricorn,Aquarius,Pisces) count backward.
  const ninthSign = (ascSign + 8) % 12;
  const isDirect = [0, 1, 2, 6, 7, 8].includes(ninthSign);

  const nodes: CharaDashaNode[] = [];
  let cursor = birthUtcDate;
  const nowMs = referenceDate.getTime();

  for (let i = 0; i < 12; i++) {
    const signIndex = isDirect ? (ascSign + i) % 12 : (ascSign - i + 12) % 12;
    const signMeta = SIGNS[signIndex];

    // Determine effective lord (dual lordship for Scorpio: Mars/Ketu, Aquarius: Saturn/Rahu)
    let lord: PlanetId = signMeta.lord;
    if (signIndex === 7) {
      // Scorpio: Mars vs Ketu (pick whichever is not in Scorpio, or stronger/more planets with it)
      lord = planetSigns.Mars === 7 ? 'Ketu' : 'Mars';
    } else if (signIndex === 10) {
      lord = planetSigns.Saturn === 10 ? 'Rahu' : 'Saturn';
    }
    const lordSign = planetSigns[lord];

    // Signs counted forward for odd-footed, backward for even-footed
    const countDirect = [0, 1, 2, 6, 7, 8].includes(signIndex);
    let years: number;
    if (lordSign === signIndex) {
      years = 12;
    } else {
      const steps = countDirect
        ? (lordSign - signIndex + 12) % 12
        : (signIndex - lordSign + 12) % 12;
      years = steps; // classical K.N. Rao: distance - 1? Wait: counting inclusively from sign to lord, minus 1 = steps!
      // Exaltation (+1) / Debilitation (-1)
      const pMeta = PLANET_META[lord];
      if (lordSign === pMeta.exaltedSign) years += 1;
      else if (lordSign === pMeta.debilitatedSign) years = Math.max(1, years - 1);
    }
    years = Math.max(1, Math.min(12, years));

    const end = addYears(cursor, years, daysPerYear);
    nodes.push({
      signIndex,
      signName: signMeta.name,
      signSanskrit: signMeta.sanskrit,
      startDate: cursor,
      endDate: end,
      years,
      isCurrent: nowMs >= cursor.getTime() && nowMs < end.getTime(),
    });
    cursor = end;
  }

  return nodes;
}

/**
 * Ashtottari Dasha (108-year cycle: Sun 6, Moon 15, Mars 8, Mercury 17, Saturn 10, Jupiter 19, Rahu 12, Venus 21).
 * Uses 28 Nakshatra mapping starting from Ardra(5) in groups of 4/3 per BPHS.
 */
export function computeAshtottariDashas(
  moonSiderealLon: number,
  birthUtcDate: Date,
  referenceDate: Date = new Date(),
  daysPerYear: number = DAYS_PER_YEAR
): AshtottariDashaNode[] {
  const order: Array<{ planet: PlanetId; years: number }> = [
    { planet: 'Sun', years: 6 },
    { planet: 'Moon', years: 15 },
    { planet: 'Mars', years: 8 },
    { planet: 'Mercury', years: 17 },
    { planet: 'Saturn', years: 10 },
    { planet: 'Jupiter', years: 19 },
    { planet: 'Rahu', years: 12 },
    { planet: 'Venus', years: 21 },
  ];

  // Classic BPHS Ashtottari Nakshatra groups (27 nakshatras + Abhijit mapped cleanly by index from Ardra=5)
  const lon = norm360(moonSiderealLon);
  const nakSpan = 360 / 27;
  const nakIdx = Math.min(26, Math.floor(lon / nakSpan));
  const fracElapsed = (lon % nakSpan) / nakSpan;

  // Map 27 nakshatras to the 8 Ashtottari lords (starting Ardra=5 -> Sun(0) cycling groups of 4,3,4,3,4,3,4,3)
  const nakToLordIdx: number[] = new Array(27).fill(0);
  const counts = [4, 3, 4, 3, 4, 3, 3, 3]; // sums to 27
  let cursorNak = 5; // Ardra
  for (let lordIdx = 0; lordIdx < 8; lordIdx++) {
    for (let c = 0; c < counts[lordIdx]; c++) {
      nakToLordIdx[cursorNak % 27] = lordIdx;
      cursorNak++;
    }
  }

  const startIdx = nakToLordIdx[nakIdx];
  const firstYears = order[startIdx].years;
  const theoreticalStart = addYears(birthUtcDate, -firstYears * fracElapsed, daysPerYear);

  const nowMs = referenceDate.getTime();
  const list: AshtottariDashaNode[] = [];
  let cursor = theoreticalStart;

  for (let i = 0; i < 8; i++) {
    const entry = order[(startIdx + i) % 8];
    const end = addYears(cursor, entry.years, daysPerYear);
    const effStart = i === 0 ? birthUtcDate : cursor;
    list.push({
      planet: entry.planet,
      startDate: effStart,
      endDate: end,
      years: i === 0 ? entry.years * (1 - fracElapsed) : entry.years,
      isCurrent: nowMs >= effStart.getTime() && nowMs < end.getTime(),
    });
    cursor = end;
  }

  return list;
}

/**
 * Kalachakra Dasha (Savya / Apasavya Navamsha-based 9-sign cycle).
 */
export function computeKalachakraDashas(
  moonSiderealLon: number,
  birthUtcDate: Date,
  referenceDate: Date = new Date(),
  daysPerYear: number = DAYS_PER_YEAR
): KalachakraDashaNode[] {
  const SIGN_YEARS: Record<number, number> = {
    0: 7, 1: 16, 2: 9, 3: 21, 4: 5, 5: 9,
    6: 16, 7: 7, 8: 10, 9: 4, 10: 4, 11: 10,
  };

  // Savya Nakshatras (0-indexed): Ashwini(0), Bharani(1), Krittika(2), Punarvasu(6), Pushya(7), Ashlesha(8), Hasta(12), Chitra(13), Swati(14), Mula(18), P.Ashadha(19), U.Ashadha(20), P.Bhadra(24), U.Bhadra(25), Revati(26)
  const SAVYA_NAKS = new Set([0, 1, 2, 6, 7, 8, 12, 13, 14, 18, 19, 20, 24, 25, 26]);
  const lon = norm360(moonSiderealLon);
  const nakSpan = 360 / 27;
  const padaSpan = nakSpan / 4;
  const nakIdx = Math.min(26, Math.floor(lon / nakSpan));
  const pada = Math.min(3, Math.floor((lon % nakSpan) / padaSpan)); // 0..3
  const fracInPada = ((lon % nakSpan) % padaSpan) / padaSpan;

  const isSavya = SAVYA_NAKS.has(nakIdx);
  // Savya 4 pada sequence starts (BPHS Ch. 46):
  const savyaSeqs: number[][] = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8],    // Pada 1
    [9, 10, 11, 7, 6, 5, 3, 4, 2],  // Pada 2
    [1, 0, 11, 10, 9, 8, 0, 1, 2],  // Pada 3
    [3, 4, 5, 6, 7, 8, 9, 10, 11],  // Pada 4
  ];
  const apasavyaSeqs: number[][] = [
    [11, 10, 9, 8, 7, 6, 5, 4, 3],
    [2, 1, 0, 4, 5, 6, 8, 7, 9],
    [10, 11, 0, 1, 2, 3, 11, 10, 9],
    [8, 7, 6, 5, 4, 3, 2, 1, 0],
  ];

  const seq = isSavya ? savyaSeqs[pada] : apasavyaSeqs[pada];
  const totalParamayush = seq.reduce((acc, s) => acc + SIGN_YEARS[s], 0);
  const elapsedYears = totalParamayush * fracInPada;

  let accYears = 0;
  let startIdx = 0;
  let usedInFirst = 0;
  for (let i = 0; i < seq.length; i++) {
    const sy = SIGN_YEARS[seq[i]];
    if (accYears + sy > elapsedYears) {
      startIdx = i;
      usedInFirst = elapsedYears - accYears;
      break;
    }
    accYears += sy;
  }

  const nowMs = referenceDate.getTime();
  const nodes: KalachakraDashaNode[] = [];
  let cursor = addYears(birthUtcDate, -usedInFirst, daysPerYear);

  for (let k = 0; k < 9; k++) {
    const sIdx = seq[(startIdx + k) % 9];
    const sy = SIGN_YEARS[sIdx];
    const end = addYears(cursor, sy, daysPerYear);
    const effStart = k === 0 ? birthUtcDate : cursor;
    nodes.push({
      signIndex: sIdx,
      signName: SIGNS[sIdx].name,
      startDate: effStart,
      endDate: end,
      years: k === 0 ? sy - usedInFirst : sy,
      group: isSavya ? 'Savya' : 'Apasavya',
      isCurrent: nowMs >= effStart.getTime() && nowMs < end.getTime(),
    });
    cursor = end;
  }

  return nodes;
}

/**
 * Narayana Dasha (Jaimini Padakrama Phalita Rashi Dasha).
 */
export function computeNarayanaDashas(
  ascSign: number,
  planetSigns: Record<PlanetId, number>,
  birthUtcDate: Date,
  referenceDate: Date = new Date(),
  daysPerYear: number = DAYS_PER_YEAR
): NarayanaDashaNode[] {
  const seventhSign = (ascSign + 6) % 12;
  // Determine starting sign: stronger of Lagna or 7th (by occupant count, fallback to Lagna)
  const countIn = (s: number) =>
    Object.values(planetSigns).filter((ps) => ps === s).length;
  const startSign = countIn(seventhSign) > countIn(ascSign) ? seventhSign : ascSign;

  const isOddFooted = [0, 1, 2, 6, 7, 8].includes(startSign);
  const isMovable = startSign % 3 === 0;
  const isFixed = startSign % 3 === 1;
  const step = isMovable ? 1 : isFixed ? 5 : 4; // Movable: consecutive; Fixed: 6th/trine jump; Dual: kendra jump

  const nodes: NarayanaDashaNode[] = [];
  const used = new Set<number>();
  let curSign = startSign;
  let cursor = birthUtcDate;
  const nowMs = referenceDate.getTime();

  for (let i = 0; i < 12; i++) {
    while (used.has(curSign)) curSign = (curSign + 1) % 12;
    used.add(curSign);

    const signMeta = SIGNS[curSign];
    let lord: PlanetId = signMeta.lord;
    if (curSign === 7) lord = planetSigns.Mars === 7 ? 'Ketu' : 'Mars';
    else if (curSign === 10) lord = planetSigns.Saturn === 10 ? 'Rahu' : 'Saturn';

    const lordSign = planetSigns[lord];
    const dirForward = [0, 1, 2, 6, 7, 8].includes(curSign);
    let years =
      lordSign === curSign
        ? 12
        : dirForward
          ? (lordSign - curSign + 12) % 12
          : (curSign - lordSign + 12) % 12;
    if (lordSign === PLANET_META[lord].exaltedSign) years = Math.min(12, years + 1);
    else if (lordSign === PLANET_META[lord].debilitatedSign) years = Math.max(1, years - 1);
    years = Math.max(1, Math.min(12, years));

    const end = addYears(cursor, years, daysPerYear);
    nodes.push({
      signIndex: curSign,
      signName: signMeta.name,
      signSanskrit: signMeta.sanskrit,
      startDate: cursor,
      endDate: end,
      years,
      isCurrent: nowMs >= cursor.getTime() && nowMs < end.getTime(),
    });
    cursor = end;
    curSign = isOddFooted ? (curSign + step) % 12 : (curSign - step + 12) % 12;
  }

  return nodes;
}

export interface DashaSandhiInfo {
  inSandhi: boolean;
  edge: 'Opening Transition' | 'Closing Transition' | 'Steady Core';
  progressPct: number;
  note: string;
}

/**
 * Checks whether a referenceDate falls inside the opening or closing 6% Dasha Sandhi
 * transition zone where themes noticeably shift between planetary rulers.
 */
export function computeDashaSandhiStatus(
  node: DashaNode,
  referenceDate: Date = new Date()
): DashaSandhiInfo {
  const start = node.startDate.getTime();
  const end = node.endDate.getTime();
  const span = Math.max(1, end - start);
  const progress = Math.max(0, Math.min(1, (referenceDate.getTime() - start) / span));
  const pct = Math.round(progress * 100);

  if (progress <= 0.06) {
    return {
      inSandhi: true,
      edge: 'Opening Transition',
      progressPct: pct,
      note: `${node.planet} chapter just opened (${pct}% elapsed) — themes are recalibrating.`,
    };
  }
  if (progress >= 0.94) {
    return {
      inSandhi: true,
      edge: 'Closing Transition',
      progressPct: pct,
      note: `${node.planet} chapter is in closing Sandhi (${pct}% elapsed) — wrap up pending matters before the next shift.`,
    };
  }
  return {
    inSandhi: false,
    edge: 'Steady Core',
    progressPct: pct,
    note: `${node.planet} chapter is in steady flow (${pct}% elapsed).`,
  };
}

/**
 * Scores MD + AD harmony using 6/8 & 2/12 relational geometry and natal planetary positions.
 */
export function scoreDashaHarmony(
  planetSigns: Record<PlanetId, number>,
  mdPlanet: PlanetId,
  adPlanet: PlanetId
): { score: number; relationHouse: number; tone: 'Harmonious' | 'Active' | 'Challenging' } {
  const mdSign = planetSigns[mdPlanet];
  const adSign = planetSigns[adPlanet];
  const rel = ((adSign - mdSign + 12) % 12) + 1;
  if ([1, 5, 9, 4, 7, 10, 11].includes(rel)) {
    return { score: rel === 1 || rel === 5 || rel === 9 ? 84 : 74, relationHouse: rel, tone: 'Harmonious' };
  }
  if ([2, 3].includes(rel)) {
    return { score: 62, relationHouse: rel, tone: 'Active' };
  }
  return { score: 44, relationHouse: rel, tone: 'Challenging' };
}
