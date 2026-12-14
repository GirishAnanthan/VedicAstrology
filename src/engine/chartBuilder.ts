import * as Astronomy from 'astronomy-engine';
import type {
  BaladiAvastha,
  BhavaCusp,
  BirthInput,
  JagradadiAvastha,
  KundaliChart,
  PlanetId,
  PlanetPosition,
  SevenPlanetId,
} from './types';
import {
  ALL_PLANETS,
  PLANET_META,
  SEVEN_PLANETS,
  SIGNS,
} from './constants';
import {
  birthInputToUTCDate,
  computeAscendantAndMC,
  computeKrantisamyaAspects,
  computePanchang,
  computeSripatiCusps,
  computeUpagrahas,
  getAllRawBodies,
  getAyanamsha,
  getNakshatraAndKP,
  isAngleInArc,
  norm360,
  shortestAngleDiff,
} from './ephemeris';
import {
  computeAllVargas,
  computeVimshopaka,
  getDignityInSign,
  isGandanta,
  isPushkaraBhaga,
  isPushkaraNavamsha,
} from './vargas';
import { computeAshtakavarga } from './ashtakavarga';
import { computeShadbalaAndBhavabala } from './shadbala';
import {
  computeCharaDashas,
  computeJaiminiKarakas,
  computeVimshottariDashas,
  computeYoginiDashas,
} from './dashas';
import { detectAllYogas } from './yogas';

/**
 * Determines Parashari functional nature of each planet for a given Lagna (BPHS Ch. 34).
 */
export function getFunctionalNature(
  planet: PlanetId,
  ascSign: number,
  housesRuled: number[],
  isWaxingMoon: boolean
): 'Yogakaraka' | 'Benefic' | 'Neutral' | 'Malefic' | 'Maraka' {
  if (planet === 'Rahu' || planet === 'Ketu') return 'Malefic';

  const rulesKendra = housesRuled.some((h) => [4, 7, 10].includes(h));
  const rules1 = housesRuled.includes(1);
  const rules5or9 = housesRuled.includes(5) || housesRuled.includes(9);
  const rulesDusthana = housesRuled.some((h) => [6, 8, 12].includes(h));
  const rules3or11 = housesRuled.includes(3) || housesRuled.includes(11);
  const rules2or7 = housesRuled.includes(2) || housesRuled.includes(7);

  // Classic Yogakarakas: Cancer/Leo(Mars), Taurus/Libra(Saturn), Capricorn/Aquarius(Venus)
  if ((rulesKendra && rules5or9) || (ascSign === 3 && planet === 'Mars') || (ascSign === 4 && planet === 'Mars')) {
    return 'Yogakaraka';
  }
  if (rules1) return 'Benefic';
  if (rules5or9 && !housesRuled.includes(8) && !housesRuled.includes(12)) return 'Benefic';
  if (rules5or9) return 'Benefic';

  // Kendradhipati Dosha for natural benefics ruling only Kendras (4,7,10)
  const isNatBenefic =
    planet === 'Jupiter' || planet === 'Venus' || planet === 'Mercury' || (planet === 'Moon' && isWaxingMoon);

  if (rules2or7 && !rules5or9 && !rules1 && (planet === 'Mars' || planet === 'Saturn' || planet === 'Venus' || planet === 'Mercury')) {
    if (housesRuled.includes(7) && !rulesKendra) return 'Maraka';
  }

  if (rulesDusthana && !rules5or9 && !rules1) {
    if (planet === 'Sun' && housesRuled.includes(8)) return 'Neutral'; // Sun/Moon exempt from 8th lord blemish
    if (planet === 'Moon' && housesRuled.includes(8)) return 'Neutral';
    return 'Malefic';
  }

  if (rules3or11 && !rules5or9) return 'Malefic';
  if (rulesKendra && !isNatBenefic) return 'Neutral';
  if (rulesKendra && isNatBenefic) return 'Neutral';

  return rules2or7 ? 'Maraka' : 'Neutral';
}

function getBaladiAvastha(signIndex: number, degreeInSign: number): BaladiAvastha {
  const isOdd = signIndex % 2 === 0;
  const seg = Math.min(4, Math.floor(degreeInSign / 6)); // 0..4
  const oddOrder: BaladiAvastha[] = ['Bala', 'Kumara', 'Yuva', 'Vriddha', 'Mrita'];
  const evenOrder: BaladiAvastha[] = ['Mrita', 'Vriddha', 'Yuva', 'Kumara', 'Bala'];
  return isOdd ? oddOrder[seg] : evenOrder[seg];
}

function getJagradadiAvastha(dignity: PlanetPosition['dignity']): JagradadiAvastha {
  if (dignity === 'Exalted' || dignity === 'Moolatrikona' || dignity === 'Own Sign') return 'Jagrat';
  if (dignity === 'Great Friend' || dignity === 'Friend' || dignity === 'Neutral') return 'Swapna';
  return 'Sushupti';
}

function getAspectOffsets(planet: PlanetId): number[] {
  switch (planet) {
    case 'Mars':
      return [4, 7, 8];
    case 'Jupiter':
    case 'Rahu':
    case 'Ketu':
      return [5, 7, 9];
    case 'Saturn':
      return [3, 7, 10];
    default:
      return [7];
  }
}

export function buildKundaliChart(
  input: BirthInput,
  referenceDate: Date = new Date()
): KundaliChart {
  const ayanamshaType = input.ayanamsha ?? 'lahiri';
  const useTrueNode = input.useTrueNode ?? true;
  const elevationMeters = input.elevationMeters ?? 0;
  const utcDate = birthInputToUTCDate(input);
  const time = Astronomy.MakeTime(utcDate);
  const julianDayUT = time.ut + 2451545.0;

  const ayanamsha = getAyanamsha(time, ayanamshaType);
  const topoObserver = input.useTopocentricMoon
    ? new Astronomy.Observer(input.latitude, input.longitude, Math.max(0, elevationMeters))
    : undefined;
  const rawBodies = getAllRawBodies(time, useTrueNode, topoObserver);
  const { tropicalAscendant, tropicalMC, localSiderealTimeHours } = computeAscendantAndMC(
    time,
    input.latitude,
    input.longitude
  );

  const siderealAsc = norm360(tropicalAscendant - ayanamsha.value);
  const siderealMC = norm360(tropicalMC - ayanamsha.value);
  const ascSignIndex = Math.floor(siderealAsc / 30);
  const ascMeta = SIGNS[ascSignIndex];
  const ascNak = getNakshatraAndKP(siderealAsc);

  const sripati = computeSripatiCusps(siderealAsc, siderealMC);

  const siderealLons = {} as Record<PlanetId, number>;
  const signIndices = {} as Record<PlanetId, number>;
  const sevenLons = {} as Record<SevenPlanetId, number>;
  const sevenSpeeds = {} as Record<SevenPlanetId, number>;
  const sevenDecls = {} as Record<SevenPlanetId, number>;
  const sevenHouses = {} as Record<SevenPlanetId, number>;
  const sevenSigns = {} as Record<SevenPlanetId, number>;

  for (const p of ALL_PLANETS) {
    const sLon = norm360(rawBodies[p].tropicalLongitude - ayanamsha.value);
    siderealLons[p] = sLon;
    signIndices[p] = Math.floor(sLon / 30);
  }

  for (const p of SEVEN_PLANETS) {
    sevenLons[p] = siderealLons[p];
    sevenSpeeds[p] = rawBodies[p].speed;
    sevenDecls[p] = rawBodies[p].declination;
    sevenSigns[p] = signIndices[p];
    sevenHouses[p] = ((signIndices[p] - ascSignIndex + 12) % 12) + 1;
  }

  // Panchang & Upagrahas
  const { panchang, sunriseDate, sunsetDate, nextSunriseDate, weekdayIndex } = computePanchang(
    siderealLons.Sun,
    siderealLons.Moon,
    utcDate,
    input.latitude,
    input.longitude,
    input.timezoneOffsetMinutes,
    elevationMeters
  );

  const upagrahas = computeUpagrahas(
    siderealLons.Sun,
    utcDate,
    sunriseDate,
    sunsetDate,
    nextSunriseDate,
    weekdayIndex,
    input.latitude,
    input.longitude,
    ayanamsha.value,
    ascSignIndex
  );

  // All 16 Vargas + Vimshopaka
  const vargas = computeAllVargas(siderealAsc, siderealLons);
  const vimshopaka = computeVimshopaka(vargas);

  // Ashtakavarga
  const ashtakavarga = computeAshtakavarga(ascSignIndex, sevenSigns);

  // Shadbala & Bhavabala
  const { shadbala, bhavabala } = computeShadbalaAndBhavabala({
    planetLons: sevenLons,
    planetSpeeds: sevenSpeeds,
    planetDecls: sevenDecls,
    planetHouses: sevenHouses,
    vargas,
    bhavaCusps: sripati.map((c) => c.cusp),
    utcDate,
    sunriseDate,
    sunsetDate,
    nextSunriseDate,
    varaLord: panchang.vara.lord,
    horaLord: panchang.horaLord,
    localOffsetMinutes: input.timezoneOffsetMinutes,
    longitude: input.longitude,
  });

  // House lords map
  const houseLords: Record<number, PlanetId> = {};
  for (let h = 1; h <= 12; h++) {
    const sIdx = (ascSignIndex + h - 1) % 12;
    houseLords[h] = SIGNS[sIdx].lord;
  }

  // Jaimini Karakas
  const jaiminiKarakas = computeJaiminiKarakas(siderealLons);
  const karakaMap = new Map<PlanetId, string>();
  jaiminiKarakas.forEach((k) => karakaMap.set(k.planet, k.karaka));

  const moonSunDiff = norm360(siderealLons.Moon - siderealLons.Sun);
  const isWaxingMoon = moonSunDiff <= 180;

  // Graha Yuddha check (Tara Grahas within 1 deg)
  const taraGrahas: SevenPlanetId[] = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const warWinners = new Map<PlanetId, PlanetId>();
  const warLosers = new Map<PlanetId, PlanetId>();
  for (let i = 0; i < taraGrahas.length; i++) {
    for (let j = i + 1; j < taraGrahas.length; j++) {
      const a = taraGrahas[i];
      const b = taraGrahas[j];
      if (Math.abs(shortestAngleDiff(siderealLons[a], siderealLons[b])) <= 1.0) {
        // Winner has higher northern latitude (or higher brightness; Venus always wins in classical exceptions)
        const aWins =
          a === 'Venus'
            ? true
            : b === 'Venus'
              ? false
              : rawBodies[a].latitude >= rawBodies[b].latitude;
        const winner = aWins ? a : b;
        const loser = aWins ? b : a;
        warWinners.set(winner, loser);
        warLosers.set(loser, winner);
      }
    }
  }

  // Build PlanetPositions
  const planets = {} as Record<PlanetId, PlanetPosition>;
  for (const p of ALL_PLANETS) {
    const meta = PLANET_META[p];
    const sLon = siderealLons[p];
    const signIndex = signIndices[p];
    const signMeta = SIGNS[signIndex];
    const degreeInSign = sLon % 30;
    const houseWholeSign = ((signIndex - ascSignIndex + 12) % 12) + 1;
    const bhavaObj = sripati.find((b) => isAngleInArc(sLon, b.start, b.end));
    const houseBhavaChalit = bhavaObj ? bhavaObj.house : houseWholeSign;

    const kp = getNakshatraAndKP(sLon);
    const { dignity, naturalRelation, temporalRelation } = getDignityInSign(
      p,
      signIndex,
      degreeInSign,
      signIndices
    );

    const isRetrograde = p === 'Rahu' || p === 'Ketu' ? true : rawBodies[p].speed < 0;
    let isCombust = false;
    let combustOrb: number | null = null;
    if (p !== 'Sun' && meta.combustOrb !== null) {
      const orbLimit = isRetrograde && meta.combustRetroOrb ? meta.combustRetroOrb : meta.combustOrb;
      const diffSun = Math.abs(shortestAngleDiff(sLon, siderealLons.Sun));
      combustOrb = Number(diffSun.toFixed(2));
      isCombust = diffSun <= orbLimit;
    }

    const housesRuled: number[] = [];
    for (let h = 1; h <= 12; h++) {
      if (houseLords[h] === p) housesRuled.push(h);
    }

    const aspectsHouses = getAspectOffsets(p).map((off) => ((houseWholeSign + off - 2) % 12) + 1);
    const aspectedSigns = new Set(getAspectOffsets(p).map((off) => (signIndex + off - 1) % 12));
    const aspectsPlanets = ALL_PLANETS.filter(
      (other) => other !== p && aspectedSigns.has(signIndices[other])
    );

    planets[p] = {
      id: p,
      sanskritName: meta.sanskrit,
      abbr: meta.abbr,
      tropicalLongitude: rawBodies[p].tropicalLongitude,
      siderealLongitude: sLon,
      latitude: rawBodies[p].latitude,
      speed: rawBodies[p].speed,
      declination: rawBodies[p].declination,
      isRetrograde,
      isCombust,
      combustOrb,
      signIndex,
      signName: signMeta.name,
      signSanskrit: signMeta.sanskrit,
      degreeInSign,
      houseWholeSign,
      houseBhavaChalit,
      nakshatraIndex: kp.nakshatraIndex,
      nakshatraName: kp.nakshatraName,
      nakshatraLord: kp.nakshatraLord,
      nakshatraPada: kp.nakshatraPada,
      subLord: kp.subLord,
      subSubLord: kp.subSubLord,
      dignity,
      naturalRelation,
      temporalRelation,
      baladiAvastha: getBaladiAvastha(signIndex, degreeInSign),
      jagradadiAvastha: getJagradadiAvastha(dignity),
      isVargottama: vargas.D9.planetSigns[p] === signIndex,
      isPushkaraNavamsha: isPushkaraNavamsha(signIndex, degreeInSign),
      isPushkaraBhaga: isPushkaraBhaga(signIndex, degreeInSign),
      isGandanta: isGandanta(sLon),
      planetWarWinner: warWinners.has(p) ? p : undefined,
      planetWarLoser: warLosers.has(p) ? p : undefined,
      housesRuled,
      functionalNature: getFunctionalNature(p, ascSignIndex, housesRuled, isWaxingMoon),
      aspectsHouses,
      aspectsPlanets,
      jaiminiKaraka: karakaMap.get(p),
    };
  }

  // Bhava Cusps (1..12)
  const useSripatiHouses = input.houseSystem === 'sripati';
  const bhavas: BhavaCusp[] = sripati.map((c, idx) => {
    const house = idx + 1;
    const signIndex = (ascSignIndex + idx) % 12;
    const lord = SIGNS[signIndex].lord;
    const occupants = ALL_PLANETS.filter((p) =>
      useSripatiHouses ? planets[p].houseBhavaChalit === house : planets[p].houseWholeSign === house
    );
    const aspectingPlanets = ALL_PLANETS.filter((p) => planets[p].aspectsHouses.includes(house));
    return {
      house,
      signIndex,
      cuspLongitude: c.cusp,
      startLongitude: c.start,
      endLongitude: c.end,
      lord,
      lordSignIndex: planets[lord].signIndex,
      lordHouse: useSripatiHouses ? planets[lord].houseBhavaChalit : planets[lord].houseWholeSign,
      occupants,
      aspectingPlanets,
      savBindus: ashtakavarga.sarva[signIndex],
    };
  });

  // Special Lagnas (Arudha Lagna, Upapada Lagna, Hora Lagna, Ghati Lagna, Karakamsha)
  const computeArudha = (houseNum: number): number => {
    const bhavaSign = (ascSignIndex + houseNum - 1) % 12;
    const lord = SIGNS[bhavaSign].lord;
    const lordSign = signIndices[lord];
    const dist = (lordSign - bhavaSign + 12) % 12;
    let arudha = (lordSign + dist) % 12;
    // Parashari exception: Arudha cannot fall in 1st or 7th from the Bhava itself; shift 10th from it
    const rel = (arudha - bhavaSign + 12) % 12;
    if (rel === 0 || rel === 6) {
      arudha = (arudha + 9) % 12;
    }
    return arudha;
  };

  let minutesSinceSunrise = 0;
  if (sunriseDate) {
    minutesSinceSunrise = (utcDate.getTime() - sunriseDate.getTime()) / 60000;
    if (minutesSinceSunrise < 0) minutesSinceSunrise += 1440;
  }
  const horaLagna = norm360(siderealLons.Sun + (minutesSinceSunrise / 60) * 15);
  const ghatiLagna = norm360(siderealLons.Sun + (minutesSinceSunrise / 24) * 30);
  const akPlanet = jaiminiKarakas[0].planet;
  const karakamshaSign = vargas.D9.planetSigns[akPlanet];

  // Dashas
  const dashaYearDays = input.dashaYearDays ?? 365.2425;
  const vimshottariDashas = computeVimshottariDashas(siderealLons.Moon, utcDate, referenceDate, dashaYearDays);
  const yoginiDashas = computeYoginiDashas(siderealLons.Moon, utcDate, referenceDate, dashaYearDays);
  const charaDashas = computeCharaDashas(ascSignIndex, signIndices, utcDate, referenceDate, dashaYearDays);

  // Yogas & Declination Parallels (Krantisamya)
  const krantisamya = computeKrantisamyaAspects(planets, 1.0);
  const yogas = detectAllYogas({
    ascSign: ascSignIndex,
    planets,
    shadbala,
    houseLords,
    isWaxingMoon,
  });

  // Current Saturn Transit for Sade Sati
  const refTime = Astronomy.MakeTime(referenceDate);
  const refAya = getAyanamsha(refTime, ayanamshaType).value;
  const refBodies = getAllRawBodies(refTime, useTrueNode);
  const saturnTransitLon = norm360(refBodies.Saturn.tropicalLongitude - refAya);
  const saturnTransitSignIdx = Math.floor(saturnTransitLon / 30);
  const saturnFromMoon = ((saturnTransitSignIdx - signIndices.Moon + 12) % 12) + 1;

  let sadePhase: KundaliChart['sadeSati']['phase'] = 'None';
  let sadeDesc = `Transit Saturn in ${SIGNS[saturnTransitSignIdx].name} (House ${saturnFromMoon} from natal Moon) is outside Sade Sati and Dhaiya.`;
  if (saturnFromMoon === 12) {
    sadePhase = 'Rising (12th)';
    sadeDesc = 'First phase of Sade Sati (12th from Moon): increased reflection, restructuring of expenses, and karmic clearing.';
  } else if (saturnFromMoon === 1) {
    sadePhase = 'Peak (1st)';
    sadeDesc = 'Peak phase of Sade Sati (over natal Moon): heightened responsibility, emotional maturity, and foundational re-alignment.';
  } else if (saturnFromMoon === 2) {
    sadePhase = 'Setting (2nd)';
    sadeDesc = 'Final phase of Sade Sati (2nd from Moon): consolidation of hard-won wisdom, financial discipline, and gradual relief.';
  } else if (saturnFromMoon === 4) {
    sadePhase = 'Kantaka Shani (4th)';
    sadeDesc = 'Ardha-Ashtama (Kantaka) Shani (4th from Moon): domestic or career workload testing patience and foundations.';
  } else if (saturnFromMoon === 8) {
    sadePhase = 'Ashtama Shani (8th)';
    sadeDesc = 'Ashtama Shani (8th from Moon): calls for steady health care, measured pace, and avoiding impulsive risks.';
  }

  return {
    input,
    julianDayUT,
    ayanamshaName: ayanamsha.name,
    ayanamshaValue: ayanamsha.value,
    siderealTimeHours: localSiderealTimeHours,
    ascendant: {
      tropicalLongitude: tropicalAscendant,
      siderealLongitude: siderealAsc,
      signIndex: ascSignIndex,
      signName: ascMeta.name,
      signSanskrit: ascMeta.sanskrit,
      degreeInSign: siderealAsc % 30,
      nakshatraIndex: ascNak.nakshatraIndex,
      nakshatraName: ascNak.nakshatraName,
      nakshatraLord: ascNak.nakshatraLord,
      nakshatraPada: ascNak.nakshatraPada,
      lord: ascMeta.lord,
    },
    mcLongitude: siderealMC,
    planets,
    planetList: ALL_PLANETS.map((p) => planets[p]),
    bhavas,
    upagrahas,
    specialLagnas: {
      arudhaLagna: computeArudha(1),
      upapadaLagna: computeArudha(12),
      horaLagna,
      ghatiLagna,
      karakamshaSign,
    },
    panchang,
    vargas,
    vimshopaka,
    shadbala,
    bhavabala,
    ashtakavarga,
    vimshottariDashas,
    yoginiDashas,
    charaDashas,
    yogas,
    krantisamya,
    jaiminiKarakas,
    sadeSati: {
      active: saturnFromMoon === 12 || saturnFromMoon === 1 || saturnFromMoon === 2,
      phase: sadePhase,
      saturnTransitSign: SIGNS[saturnTransitSignIdx].name,
      interpretation: sadeDesc,
    },
  };
}
