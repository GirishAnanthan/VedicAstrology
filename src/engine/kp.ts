import * as Astronomy from 'astronomy-engine';
import type { KundaliChart, PlanetId } from './types';
import { ALL_PLANETS, NAKSHATRAS, SIGNS, VIMSHOTTARI_ORDER, VIMSHOTTARI_YEARS } from './constants';
import {
  birthInputToUTCDate,
  computeAscendantAndMC,
  getAyanamsha,
  getNakshatraAndKP,
  isAngleInArc,
  norm360,
} from './ephemeris';

export interface KPCusp {
  house: number;
  siderealLongitude: number;
  signIndex: number;
  signName: string;
  signLord: PlanetId;
  degreeInSign: number;
  nakshatraName: string;
  starLord: PlanetId;
  subLord: PlanetId;
  subSubLord: PlanetId;
}

export interface KPPlanetSignificator {
  planet: PlanetId;
  starLord: PlanetId;
  subLord: PlanetId;
  kpHouse: number; // Placidus cusp house
  untenanted: boolean; // True if no planet sits in this planet's Nakshatra
  isRetrograde: boolean;
  // 4-step KP ABCD significator houses
  levelA: number[]; // Houses occupied by starLord
  levelB: number[]; // House occupied by planet
  levelC: number[]; // Houses owned by starLord
  levelD: number[]; // Houses owned by planet
  allSignifiedHouses: number[];
}

export interface KPHouseSignificator {
  house: number;
  cuspSubLord: PlanetId;
  levelA: PlanetId[]; // Planets in star of occupants
  levelB: PlanetId[]; // Occupants of house
  levelC: PlanetId[]; // Planets in star of house lord
  levelD: PlanetId[]; // House lord
  allSignificators: PlanetId[];
}

export interface KPEventAssessment {
  topic: string;
  primaryCusp: number;
  favorableHouses: number[];
  cuspSubLord: PlanetId;
  subLordSignifies: number[];
  verdict: 'Strong Promise' | 'Moderate / Conditional' | 'Delayed or Challenging';
  explanation: string;
}

export interface KPAnalysis {
  cusps: KPCusp[];
  planetSignificators: KPPlanetSignificator[];
  houseSignificators: KPHouseSignificator[];
  rulingPlanets: {
    dayLord: PlanetId;
    lagnaSignLord: PlanetId;
    lagnaStarLord: PlanetId;
    lagnaSubLord: PlanetId;
    moonSignLord: PlanetId;
    moonStarLord: PlanetId;
    moonSubLord: PlanetId;
    uniqueStrongRPs: PlanetId[];
  };
  eventAssessments: KPEventAssessment[];
}

/**
 * Computes exact Placidus semi-arc house cusps (tropical), then subtracts ayanamsha.
 */
export function computePlacidusCuspsSidereal(
  utcDate: Date,
  latitude: number,
  longitude: number,
  ayanamshaValue: number
): number[] {
  const time = Astronomy.MakeTime(utcDate);
  const { tropicalAscendant, tropicalMC, localSiderealTimeHours } = computeAscendantAndMC(
    time,
    latitude,
    longitude
  );

  // Clamp latitude slightly inside polar circle for Placidus iterative convergence
  const safeLat = Math.max(-65.5, Math.min(65.5, latitude));
  const phi = (safeLat * Math.PI) / 180;
  const eps = (Astronomy.e_tilt(time).tobl * Math.PI) / 180;
  const ramcDeg = localSiderealTimeHours * 15;

  const solveCusp = (f: number, quadrant: '11' | '12' | '2' | '3'): number => {
    // Placidus iterative semi-arc formula:
    // Upper houses (11: f=1/3, 12: f=2/3): RA_target = RAMC + f * DSA
    // Lower houses (2: f=1/3 from Asc, 3: f=2/3 from Asc -> 1/3, 2/3 of NSA from IC):
    const offset =
      quadrant === '11' ? 30 : quadrant === '12' ? 60 : quadrant === '2' ? 120 : 150;
    let raDeg = norm360(ramcDeg + offset);

    for (let iter = 0; iter < 18; iter++) {
      const raRad = (raDeg * Math.PI) / 180;
      // Ecliptic declination at this RA: tan(dec) = tan(eps) * sin(RA)
      const tanDec = Math.tan(eps) * Math.sin(raRad);
      const dec = Math.atan(tanDec);
      const arg = Math.max(-0.999, Math.min(0.999, Math.tan(phi) * Math.tan(dec)));
      const ad = Math.asin(arg); // Ascensional difference in radians
      const dsa = Math.PI / 2 + ad; // Diurnal semi-arc
      const nsa = Math.PI / 2 - ad; // Nocturnal semi-arc

      let nextRaRad: number;
      const ramcRad = (ramcDeg * Math.PI) / 180;
      if (quadrant === '11') {
        nextRaRad = ramcRad + (1 / 3) * dsa;
      } else if (quadrant === '12') {
        nextRaRad = ramcRad + (2 / 3) * dsa;
      } else if (quadrant === '2') {
        nextRaRad = ramcRad + Math.PI - (2 / 3) * nsa;
      } else {
        nextRaRad = ramcRad + Math.PI - (1 / 3) * nsa;
      }
      const nextRaDeg = norm360((nextRaRad * 180) / Math.PI);
      if (Math.abs(nextRaDeg - raDeg) < 1e-6) {
        raDeg = nextRaDeg;
        break;
      }
      raDeg = nextRaDeg;
      void f;
    }

    const raRad = (raDeg * Math.PI) / 180;
    const lonRad = Math.atan2(Math.sin(raRad), Math.cos(raRad) * Math.cos(eps));
    return norm360((lonRad * 180) / Math.PI);
  };

  const c1 = tropicalAscendant;
  const c10 = tropicalMC;
  const c11 = solveCusp(1 / 3, '11');
  const c12 = solveCusp(2 / 3, '12');
  const c2 = solveCusp(1 / 3, '2');
  const c3 = solveCusp(2 / 3, '3');

  const tropical = [
    c1,
    c2,
    c3,
    norm360(c10 + 180),
    norm360(c11 + 180),
    norm360(c12 + 180),
    norm360(c1 + 180),
    norm360(c2 + 180),
    norm360(c3 + 180),
    c10,
    c11,
    c12,
  ];

  return tropical.map((t) => norm360(t - ayanamshaValue));
}

/**
 * Generates the exact 249 KP Horary Number longitude table (249 sub-divisions across 360°).
 * Each number 1..249 corresponds to a specific Sign + Nakshatra + Sub boundary!
 */
export function getKPHorary249Longitude(horaryNum: number): {
  number: number;
  startLongitude: number;
  signIndex: number;
  signName: string;
  nakshatraName: string;
  starLord: PlanetId;
  subLord: PlanetId;
} {
  const num = Math.max(1, Math.min(249, Math.floor(horaryNum)));
  const entries: Array<{
    startLongitude: number;
    signIndex: number;
    nakshatraName: string;
    starLord: PlanetId;
    subLord: PlanetId;
  }> = [];

  const nakSpan = 360 / 27;
  for (let nakIdx = 0; nakIdx < 27; nakIdx++) {
    const nak = NAKSHATRAS[nakIdx];
    const nakStart = nakIdx * nakSpan;
    const startIdx = VIMSHOTTARI_ORDER.indexOf(nak.lord);
    let cursor = nakStart;
    for (let i = 0; i < 9; i++) {
      const subLord = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
      const subSpan = (nakSpan * VIMSHOTTARI_YEARS[subLord]) / 120;
      const subEnd = cursor + subSpan;
      // Check if a 30-degree sign boundary splits this sub inside the nakshatra
      const sStart = Math.floor((cursor + 1e-9) / 30);
      const sEnd = Math.floor((subEnd - 1e-9) / 30);
      if (sStart !== sEnd) {
        const boundary = sEnd * 30;
        entries.push({
          startLongitude: cursor,
          signIndex: sStart % 12,
          nakshatraName: nak.name,
          starLord: nak.lord,
          subLord,
        });
        entries.push({
          startLongitude: boundary,
          signIndex: sEnd % 12,
          nakshatraName: nak.name,
          starLord: nak.lord,
          subLord,
        });
      } else {
        entries.push({
          startLongitude: cursor,
          signIndex: sStart % 12,
          nakshatraName: nak.name,
          starLord: nak.lord,
          subLord,
        });
      }
      cursor = subEnd;
    }
  }

  const entry = entries[num - 1] || entries[0];
  return {
    number: num,
    startLongitude: entry.startLongitude,
    signIndex: entry.signIndex,
    signName: SIGNS[entry.signIndex].name,
    nakshatraName: entry.nakshatraName,
    starLord: entry.starLord,
    subLord: entry.subLord,
  };
}

export function computeKPAnalysis(
  chart: KundaliChart,
  horaryNumber?: number
): KPAnalysis {
  const utcDate = birthInputToUTCDate(chart.input);
  const time = Astronomy.MakeTime(utcDate);
  // KP strictly uses KP Ayanamsha if not already selected, or we compute Placidus cusps with chart's ayanamsha
  const ayaVal =
    chart.input.ayanamsha === 'kp'
      ? chart.ayanamshaValue
      : getAyanamsha(time, 'kp').value;

  const cuspLons = computePlacidusCuspsSidereal(
    utcDate,
    chart.input.latitude,
    chart.input.longitude,
    ayaVal
  );

  // If Horary number 1..249 provided, override Ascendant cusp to the Horary longitude
  if (horaryNumber && horaryNumber >= 1 && horaryNumber <= 249) {
    const hInfo = getKPHorary249Longitude(horaryNumber);
    const shift = norm360(hInfo.startLongitude - cuspLons[0]);
    for (let i = 0; i < 12; i++) {
      cuspLons[i] = norm360(cuspLons[i] + shift);
    }
  }

  const cusps: KPCusp[] = cuspLons.map((lon, idx) => {
    const signIndex = Math.floor(lon / 30);
    const kp = getNakshatraAndKP(lon);
    return {
      house: idx + 1,
      siderealLongitude: lon,
      signIndex,
      signName: SIGNS[signIndex].name,
      signLord: SIGNS[signIndex].lord,
      degreeInSign: lon % 30,
      nakshatraName: kp.nakshatraName,
      starLord: kp.nakshatraLord,
      subLord: kp.subLord,
      subSubLord: kp.subSubLord,
    };
  });

  // Determine KP Placidus house of each planet (using KP ayanamsha adjusted longitude if needed)
  const kpShift = chart.input.ayanamsha === 'kp' ? 0 : chart.ayanamshaValue - ayaVal;
  const planetKPHouse: Record<PlanetId, number> = {} as Record<PlanetId, number>;
  const planetKPInfo: Record<PlanetId, ReturnType<typeof getNakshatraAndKP>> = {} as Record<
    PlanetId,
    ReturnType<typeof getNakshatraAndKP>
  >;

  for (const pid of ALL_PLANETS) {
    const kpLon = norm360(chart.planets[pid].siderealLongitude + kpShift);
    planetKPInfo[pid] = getNakshatraAndKP(kpLon);
    let foundHouse = 1;
    for (let i = 0; i < 12; i++) {
      const start = cuspLons[i];
      const end = cuspLons[(i + 1) % 12];
      if (isAngleInArc(kpLon, start, end)) {
        foundHouse = i + 1;
        break;
      }
    }
    planetKPHouse[pid] = foundHouse;
  }

  // Houses owned by each planet based on Placidus cusp signs (note: Rahu/Ketu act as agents of their sign dispositor + aspected/conjoined planets)
  const housesOwned = {} as Record<PlanetId, number[]>;
  for (const pid of ALL_PLANETS) housesOwned[pid] = [];
  for (const c of cusps) {
    housesOwned[c.signLord].push(c.house);
  }
  // Rahu/Ketu represent their sign dispositor's house ownership + occupancy in KP
  for (const node of ['Rahu', 'Ketu'] as const) {
    const signLord = SIGNS[chart.planets[node].signIndex].lord;
    housesOwned[node] = [...new Set([...housesOwned[signLord], planetKPHouse[signLord]])];
  }

  // Build Planet Significators (ABCD) + Untenanted check
  const occupiedStars = new Set(ALL_PLANETS.map((p) => planetKPInfo[p].nakshatraLord));
  const planetSignificators: KPPlanetSignificator[] = ALL_PLANETS.map((pid) => {
    const starLord = planetKPInfo[pid].nakshatraLord;
    const subLord = planetKPInfo[pid].subLord;
    const levelA = [planetKPHouse[starLord]];
    const levelB = [planetKPHouse[pid]];
    const levelC = [...housesOwned[starLord]];
    const levelD = [...housesOwned[pid]];
    const allSignifiedHouses = Array.from(
      new Set([...levelA, ...levelB, ...levelC, ...levelD])
    ).sort((a, b) => a - b);

    return {
      planet: pid,
      starLord,
      subLord,
      kpHouse: planetKPHouse[pid],
      untenanted: !occupiedStars.has(pid),
      isRetrograde: pid !== 'Rahu' && pid !== 'Ketu' && chart.planets[pid].isRetrograde,
      levelA,
      levelB,
      levelC,
      levelD,
      allSignifiedHouses,
    };
  });

  const pSigMap = new Map(planetSignificators.map((ps) => [ps.planet, ps]));

  // Build House Significators (ABCD)
  const houseSignificators: KPHouseSignificator[] = cusps.map((c) => {
    const occupants = ALL_PLANETS.filter((p) => planetKPHouse[p] === c.house);
    const lord = c.signLord;
    const levelA = ALL_PLANETS.filter((p) => occupants.includes(planetKPInfo[p].nakshatraLord));
    const levelB = occupants;
    const levelC = ALL_PLANETS.filter((p) => planetKPInfo[p].nakshatraLord === lord);
    const levelD = [lord];
    const allSignificators = Array.from(new Set([...levelA, ...levelB, ...levelC, ...levelD]));

    return {
      house: c.house,
      cuspSubLord: c.subLord,
      levelA,
      levelB,
      levelC,
      levelD,
      allSignificators,
    };
  });

  // Ruling Planets (RP)
  const lagnaCusp = cusps[0];
  const moonInfo = planetKPInfo.Moon;
  const moonSign = Math.floor(norm360(chart.planets.Moon.siderealLongitude + kpShift) / 30);
  const dayLord = chart.panchang.vara.lord;
  const lagnaSignLord = lagnaCusp.signLord;
  const lagnaStarLord = lagnaCusp.starLord;
  const lagnaSubLord = lagnaCusp.subLord;
  const moonSignLord = SIGNS[moonSign].lord;
  const moonStarLord = moonInfo.nakshatraLord;
  const moonSubLord = moonInfo.subLord;

  const uniqueStrongRPs = Array.from(
    new Set([
      dayLord,
      lagnaSignLord,
      lagnaStarLord,
      lagnaSubLord,
      moonSignLord,
      moonStarLord,
      moonSubLord,
    ])
  );

  // KP Event Promises via 3-Layer Nakshatra Nadi & Cuspal Sub-Lord (CSL) analysis
  const assessTopic = (
    topic: string,
    primaryCusp: number,
    favorableHouses: number[],
    negatingHouses: number[]
  ): KPEventAssessment => {
    const csl = cusps[primaryCusp - 1].subLord;
    const cslProfile = pSigMap.get(csl);
    const cslStar = cslProfile?.starLord;
    const cslSub = cslProfile?.subLord;
    const cslSig = cslProfile?.allSignifiedHouses ?? [];
    const subCommitSig = cslSub ? pSigMap.get(cslSub)?.allSignifiedHouses ?? [] : [];

    const hitsFav = favorableHouses.filter((h) => cslSig.includes(h));
    const hitsNeg = negatingHouses.filter((h) => cslSig.includes(h));
    const subConfirmsFav = favorableHouses.some((h) => subCommitSig.includes(h));
    const subBlocksFav =
      negatingHouses.filter((h) => subCommitSig.includes(h)).length >= 2 && !subConfirmsFav;

    const cslRetro = csl !== 'Rahu' && csl !== 'Ketu' && chart.planets[csl].isRetrograde;
    const starRetro =
      cslStar && cslStar !== 'Rahu' && cslStar !== 'Ketu' && chart.planets[cslStar].isRetrograde;

    let verdict: KPEventAssessment['verdict'] = 'Moderate / Conditional';
    if (hitsFav.length >= 2 && hitsNeg.length === 0 && !subBlocksFav) verdict = 'Strong Promise';
    else if (hitsFav.length === 0 || (hitsNeg.length >= 2 && hitsFav.length <= 1) || subBlocksFav)
      verdict = 'Delayed or Challenging';

    if (verdict === 'Strong Promise' && (starRetro || cslRetro)) {
      verdict = 'Moderate / Conditional';
    }

    const untenantedNote = cslProfile?.untenanted
      ? ` ${csl} is untenanted, making its own house (${cslProfile.kpHouse}) and ownership direct and decisive.`
      : '';
    const subLayerNote = cslSub
      ? ` Sub-layer commitment (${csl} → ${cslStar} → ${cslSub}) ${subConfirmsFav ? 're-confirms favorable promise' : subBlocksFav ? 'introduces opposing delay' : 'remains neutral'}.`
      : '';
    const retroNote = cslRetro || starRetro
      ? ` ${cslRetro ? `CSL (${csl})` : `Star Lord (${cslStar})`} is retrograde (Vakri) — classically indicates success via patience, revisions, or second attempts.`
      : '';

    const explanation =
      `${primaryCusp}th Cusp Sub-Lord is ${csl}, which signifies houses [${cslSig.join(', ')}] through its star lord (${cslStar}) and placement. ` +
      `${hitsFav.length > 0 ? `Supports favorable houses [${hitsFav.join(', ')}]. ` : 'Lacks direct primary favorable hits. '}` +
      `${hitsNeg.length > 0 ? `Also touches opposing houses [${hitsNeg.join(', ')}], introducing timing conditions.` : ''}` +
      untenantedNote +
      subLayerNote +
      retroNote;

    return {
      topic,
      primaryCusp,
      favorableHouses,
      cuspSubLord: csl,
      subLordSignifies: cslSig,
      verdict,
      explanation,
    };
  };

  const eventAssessments: KPEventAssessment[] = [
    assessTopic('Career & Promotion', 10, [2, 6, 10, 11], [5, 8, 12]),
    assessTopic('Wealth & Financial Gains', 11, [2, 6, 11], [5, 8, 12]),
    assessTopic('Marriage & Partnership', 7, [2, 7, 11], [1, 6, 10]),
    assessTopic('Property & Vehicles', 4, [4, 11, 12], [3, 8]),
    assessTopic('Higher Education', 9, [4, 9, 11], [3, 8]),
    assessTopic('Foreign Travel & Settlement', 12, [3, 9, 12], [2, 4, 11]),
  ];

  return {
    cusps,
    planetSignificators,
    houseSignificators,
    rulingPlanets: {
      dayLord,
      lagnaSignLord,
      lagnaStarLord,
      lagnaSubLord,
      moonSignLord,
      moonStarLord,
      moonSubLord,
      uniqueStrongRPs,
    },
    eventAssessments,
  };
}
