import type {
  DignityType,
  PlanetId,
  SevenPlanetId,
  VargaChart,
  VargaId,
  VimshopakaScore,
} from './types';
import {
  ALL_PLANETS,
  NATURAL_RELATIONSHIP,
  PLANET_META,
  PUSHKARA_BHAGA,
  PUSHKARA_NAVAMSHA_RANGES,
  SEVEN_PLANETS,
  SIGNS,
  VARGA_META,
} from './constants';
import { norm360 } from './ephemeris';

export function getVargaSign(siderealLon: number, varga: VargaId): number {
  const lon = norm360(siderealLon);
  const sign = Math.floor(lon / 30); // 0..11
  const deg = lon % 30;
  const isOdd = sign % 2 === 0; // Aries(0) is 1st sign = Odd
  const modality = sign % 3; // 0=Movable, 1=Fixed, 2=Dual
  const element = sign % 4; // 0=Fire, 1=Earth, 2=Air, 3=Water

  switch (varga) {
    case 'D1':
      return sign;
    case 'D2': {
      // Parashari Hora: Sun's Hora = Leo(4), Moon's Hora = Cancer(3)
      const firstHalf = deg < 15;
      if (isOdd) return firstHalf ? 4 : 3;
      return firstHalf ? 3 : 4;
    }
    case 'D3': {
      const part = Math.min(2, Math.floor(deg / 10));
      return (sign + part * 4) % 12;
    }
    case 'D4': {
      const part = Math.min(3, Math.floor(deg / 7.5));
      return (sign + part * 3) % 12;
    }
    case 'D7': {
      const part = Math.min(6, Math.floor(deg / (30 / 7)));
      const start = isOdd ? sign : (sign + 6) % 12;
      return (start + part) % 12;
    }
    case 'D9': {
      return Math.floor(lon / (30 / 9)) % 12;
    }
    case 'D10': {
      const part = Math.min(9, Math.floor(deg / 3));
      const start = isOdd ? sign : (sign + 8) % 12;
      return (start + part) % 12;
    }
    case 'D12': {
      const part = Math.min(11, Math.floor(deg / 2.5));
      return (sign + part) % 12;
    }
    case 'D16': {
      const part = Math.min(15, Math.floor(deg / (30 / 16)));
      const start = modality === 0 ? 0 : modality === 1 ? 4 : 8;
      return (start + part) % 12;
    }
    case 'D20': {
      const part = Math.min(19, Math.floor(deg / 1.5));
      const start = modality === 0 ? 0 : modality === 1 ? 8 : 4;
      return (start + part) % 12;
    }
    case 'D24': {
      const part = Math.min(23, Math.floor(deg / 1.25));
      const start = isOdd ? 4 : 3;
      return (start + part) % 12;
    }
    case 'D27': {
      const part = Math.min(26, Math.floor(deg / (30 / 27)));
      const start = element === 0 ? 0 : element === 1 ? 3 : element === 2 ? 6 : 9;
      return (start + part) % 12;
    }
    case 'D30': {
      if (isOdd) {
        if (deg < 5) return 0; // Aries (Mars)
        if (deg < 10) return 10; // Aquarius (Saturn)
        if (deg < 18) return 8; // Sagittarius (Jupiter)
        if (deg < 25) return 2; // Gemini (Mercury)
        return 6; // Libra (Venus)
      } else {
        if (deg < 5) return 1; // Taurus (Venus)
        if (deg < 12) return 5; // Virgo (Mercury)
        if (deg < 20) return 11; // Pisces (Jupiter)
        if (deg < 25) return 9; // Capricorn (Saturn)
        return 7; // Scorpio (Mars)
      }
    }
    case 'D40': {
      const part = Math.min(39, Math.floor(deg / 0.75));
      const start = isOdd ? 0 : 6;
      return (start + part) % 12;
    }
    case 'D45': {
      const part = Math.min(44, Math.floor(deg / (30 / 45)));
      const start = modality === 0 ? 0 : modality === 1 ? 4 : 8;
      return (start + part) % 12;
    }
    case 'D60': {
      const part = Math.min(59, Math.floor(deg / 0.5));
      return (sign + part) % 12;
    }
  }
}

export function computeAllVargas(
  ascLon: number,
  planetLons: Record<PlanetId, number>
): Record<VargaId, VargaChart> {
  const result = {} as Record<VargaId, VargaChart>;
  for (const meta of VARGA_META) {
    const planetSigns = {} as Record<PlanetId, number>;
    for (const p of ALL_PLANETS) {
      planetSigns[p] = getVargaSign(planetLons[p], meta.id);
    }
    const factor = Number(meta.id.slice(1));
    result[meta.id] = {
      id: meta.id,
      name: meta.name,
      sanskritName: meta.sanskrit,
      domain: meta.domain,
      ascendantSignIndex: getVargaSign(ascLon, meta.id),
      ascendantDegree: (norm360(ascLon) * factor) % 30,
      planetSigns,
    };
  }
  return result;
}

export function getNaturalRelation(
  planet: SevenPlanetId,
  otherLord: SevenPlanetId
): 'Own' | 'Friend' | 'Neutral' | 'Enemy' {
  if (planet === otherLord) return 'Own';
  const mat = NATURAL_RELATIONSHIP[planet];
  if (mat.friends.includes(otherLord)) return 'Friend';
  if (mat.enemies.includes(otherLord)) return 'Enemy';
  return 'Neutral';
}

/**
 * Temporal (Tatkalika) Friendship: planets in 2, 3, 4, 10, 11, 12 from planet are temporal friends.
 */
export function getTemporalRelation(
  planetSign: number,
  otherSign: number,
  isSamePlanet = false
): 'Own' | 'Friend' | 'Enemy' {
  if (isSamePlanet) return 'Own';
  const houseFrom = ((otherSign - planetSign + 12) % 12) + 1;
  if ([2, 3, 4, 10, 11, 12].includes(houseFrom)) return 'Friend';
  return 'Enemy';
}

/**
 * Panchadha Maitri (5-fold compound relationship) Dignity in any sign.
 */
export function getDignityInSign(
  planet: PlanetId,
  signIndex: number,
  degreeInSign: number | null,
  d1PlanetSigns: Record<PlanetId, number>
): {
  dignity: DignityType;
  naturalRelation: 'Own' | 'Friend' | 'Neutral' | 'Enemy';
  temporalRelation: 'Own' | 'Friend' | 'Enemy';
} {
  const meta = PLANET_META[planet];

  if (signIndex === meta.exaltedSign) {
    return { dignity: 'Exalted', naturalRelation: 'Own', temporalRelation: 'Own' };
  }
  if (signIndex === meta.debilitatedSign) {
    return { dignity: 'Debilitated', naturalRelation: 'Enemy', temporalRelation: 'Enemy' };
  }
  if (
    degreeInSign !== null &&
    signIndex === meta.moolatrikonaSign &&
    degreeInSign >= meta.moolatrikonaRange[0] &&
    degreeInSign < meta.moolatrikonaRange[1]
  ) {
    return { dignity: 'Moolatrikona', naturalRelation: 'Own', temporalRelation: 'Own' };
  }
  if (meta.ownSigns.includes(signIndex)) {
    return { dignity: 'Own Sign', naturalRelation: 'Own', temporalRelation: 'Own' };
  }

  const signLord = SIGNS[signIndex].lord;
  // For Rahu/Ketu, treat sign lord relationship using Saturn/Mars proxy for natural
  const pForNat: SevenPlanetId =
    planet === 'Rahu' ? 'Saturn' : planet === 'Ketu' ? 'Mars' : planet;
  const lordForNat: SevenPlanetId =
    signLord === 'Rahu' ? 'Saturn' : signLord === 'Ketu' ? 'Mars' : signLord;

  const nat = getNaturalRelation(pForNat, lordForNat);
  const temp = getTemporalRelation(
    d1PlanetSigns[planet],
    d1PlanetSigns[signLord],
    planet === signLord
  );

  if (nat === 'Own' || temp === 'Own') {
    return { dignity: 'Own Sign', naturalRelation: nat, temporalRelation: temp };
  }

  let dignity: DignityType = 'Neutral';
  if (nat === 'Friend' && temp === 'Friend') dignity = 'Great Friend';
  else if ((nat === 'Friend' && temp === 'Enemy') || (nat === 'Enemy' && temp === 'Friend'))
    dignity = 'Neutral';
  else if (nat === 'Neutral' && temp === 'Friend') dignity = 'Friend';
  else if (nat === 'Neutral' && temp === 'Enemy') dignity = 'Enemy';
  else if (nat === 'Enemy' && temp === 'Enemy') dignity = 'Great Enemy';

  return { dignity, naturalRelation: nat, temporalRelation: temp };
}

/**
 * Saptavargaja / Vimshopaka dignity points out of 20.
 */
function vargaDignityPoints(dignity: DignityType): number {
  switch (dignity) {
    case 'Exalted':
    case 'Moolatrikona':
    case 'Own Sign':
      return 20;
    case 'Great Friend':
      return 18;
    case 'Friend':
      return 15;
    case 'Neutral':
      return 10;
    case 'Enemy':
      return 7;
    case 'Great Enemy':
    case 'Debilitated':
      return 5;
  }
}

export function computeVimshopaka(
  vargas: Record<VargaId, VargaChart>
): Record<SevenPlanetId, VimshopakaScore> {
  const d1Signs = vargas.D1.planetSigns;
  const scoreFor = (planet: SevenPlanetId, weights: Array<[VargaId, number]>): number => {
    let total = 0;
    for (const [vid, w] of weights) {
      const sign = vargas[vid].planetSigns[planet];
      const { dignity } = getDignityInSign(planet, sign, null, d1Signs);
      total += (vargaDignityPoints(dignity) * w) / 20;
    }
    return Number(total.toFixed(2));
  };

  const shadvargaW: Array<[VargaId, number]> = [
    ['D1', 6], ['D2', 2], ['D3', 4], ['D9', 5], ['D12', 2], ['D30', 1],
  ];
  const saptavargaW: Array<[VargaId, number]> = [
    ['D1', 5], ['D2', 2], ['D3', 3], ['D7', 2.5], ['D9', 4.5], ['D12', 2], ['D30', 1],
  ];
  const dashavargaW: Array<[VargaId, number]> = [
    ['D1', 3], ['D2', 1.5], ['D3', 1.5], ['D7', 1.5], ['D9', 1.5],
    ['D10', 1.5], ['D12', 1.5], ['D16', 1.5], ['D30', 1.5], ['D60', 5],
  ];
  const shodashW: Array<[VargaId, number]> = [
    ['D1', 3.5], ['D2', 1], ['D3', 1], ['D4', 0.5], ['D7', 0.5], ['D9', 3],
    ['D10', 0.5], ['D12', 0.5], ['D16', 2], ['D20', 0.5], ['D24', 0.5],
    ['D27', 0.5], ['D30', 1], ['D40', 0.5], ['D45', 0.5], ['D60', 4],
  ];

  const out = {} as Record<SevenPlanetId, VimshopakaScore>;
  for (const p of SEVEN_PLANETS) {
    out[p] = {
      planet: p,
      shadvarga: scoreFor(p, shadvargaW),
      saptavarga: scoreFor(p, saptavargaW),
      dashavarga: scoreFor(p, dashavargaW),
      shodashvarga: scoreFor(p, shodashW),
    };
  }
  return out;
}

export function isPushkaraNavamsha(signIndex: number, degreeInSign: number): boolean {
  const ranges = PUSHKARA_NAVAMSHA_RANGES[signIndex] || [];
  return ranges.some(([lo, hi]) => degreeInSign >= lo && degreeInSign < hi);
}

export function isPushkaraBhaga(signIndex: number, degreeInSign: number): boolean {
  const [lo, hi] = PUSHKARA_BHAGA[signIndex] || [99, 99];
  return degreeInSign >= lo && degreeInSign < hi;
}

export function isGandanta(siderealLon: number): boolean {
  const lon = norm360(siderealLon);
  // Junctions of Water -> Fire: Pisces/Aries (356°40' - 3°20'), Cancer/Leo (116°40' - 123°20'), Scorpio/Sagittarius (236°40' - 243°20')
  const junctions = [0, 120, 240];
  return junctions.some((j) => {
    const diff = Math.abs(((lon - j + 540) % 360) - 180);
    return diff <= 3.333333;
  });
}
