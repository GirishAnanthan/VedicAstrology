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

const DAYS_PER_YEAR = 365.2425;
const MS_PER_YEAR = DAYS_PER_YEAR * 24 * 60 * 60 * 1000;

function addYears(date: Date, years: number): Date {
  return new Date(date.getTime() + years * MS_PER_YEAR);
}

/**
 * Generates Vimshottari Mahadasha -> Antardasha -> Pratyantardasha tree (level 1..3; level 4 computed on demand).
 */
export function computeVimshottariDashas(
  moonSiderealLon: number,
  birthUtcDate: Date,
  referenceDate: Date = new Date()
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
  const birthMdTheoreticalStart = addYears(birthUtcDate, -totalBirthMdYears * fractionElapsed);

  const nowMs = referenceDate.getTime();
  const mahadashas: DashaNode[] = [];

  let cursorStart = birthMdTheoreticalStart;
  for (let i = 0; i < 9; i++) {
    const mdPlanet = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const mdYears = VIMSHOTTARI_YEARS[mdPlanet];
    const mdEnd = addYears(cursorStart, mdYears);
    const effectiveStart = i === 0 ? birthUtcDate : cursorStart;

    const adNodes: DashaNode[] = [];
    const adStartIdx = VIMSHOTTARI_ORDER.indexOf(mdPlanet);
    let adCursor = cursorStart;

    for (let j = 0; j < 9; j++) {
      const adPlanet = VIMSHOTTARI_ORDER[(adStartIdx + j) % 9];
      const adYears = (mdYears * VIMSHOTTARI_YEARS[adPlanet]) / 120;
      const adEnd = addYears(adCursor, adYears);

      // Only keep Antardashas that end after birth
      if (adEnd.getTime() > birthUtcDate.getTime()) {
        const effAdStart = adCursor.getTime() < birthUtcDate.getTime() ? birthUtcDate : adCursor;
        const pdNodes: DashaNode[] = [];
        const pdStartIdx = VIMSHOTTARI_ORDER.indexOf(adPlanet);
        let pdCursor = adCursor;

        for (let k = 0; k < 9; k++) {
          const pdPlanet = VIMSHOTTARI_ORDER[(pdStartIdx + k) % 9];
          const pdYears = (adYears * VIMSHOTTARI_YEARS[pdPlanet]) / 120;
          const pdEnd = addYears(pdCursor, pdYears);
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
  referenceDate: Date = new Date()
): YoginiDashaNode[] {
  const lon = norm360(moonSiderealLon);
  const nakSpan = 360 / 27;
  const nakIdx0 = Math.min(26, Math.floor(lon / nakSpan));
  const fracElapsed = (lon % nakSpan) / nakSpan;

  // Classic formula: (NakNum(1..27) + 3) mod 8; 1=Mangala(idx 0), ..., 0=Sankata(idx 7)
  const startYoginiIdx = (nakIdx0 + 1 + 3 - 1) % 8;
  const firstYogini = YOGINI_ORDER[startYoginiIdx];
  const theoreticalStart = addYears(birthUtcDate, -firstYogini.years * fracElapsed);

  const nowMs = referenceDate.getTime();
  const list: YoginiDashaNode[] = [];
  let cursor = theoreticalStart;

  // 2.5 cycles (~90-108 years)
  for (let i = 0; i < 24; i++) {
    const y = YOGINI_ORDER[(startYoginiIdx + i) % 8];
    const end = addYears(cursor, y.years);
    const effStart = i === 0 ? birthUtcDate : cursor;

    const children: YoginiDashaNode[] = [];
    let subCursor = cursor;
    for (let j = 0; j < 8; j++) {
      const subY = YOGINI_ORDER[(startYoginiIdx + i + j) % 8];
      const subYears = (y.years * subY.years) / 36;
      const subEnd = addYears(subCursor, subYears);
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
  referenceDate: Date = new Date()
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

    const end = addYears(cursor, years);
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
