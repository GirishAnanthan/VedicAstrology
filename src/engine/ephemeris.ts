import * as Astronomy from 'astronomy-engine';
import type {
  AyanamshaType,
  BirthInput,
  KrantisamyaPair,
  PanchangInfo,
  PlanetId,
  UpagrahaPosition,
} from './types';
import {
  NAKSHATRAS,
  NITYA_YOGA_DATA,
  PLANET_META,
  SIGNS,
  TITHI_NAMES,
  VARA_DATA,
} from './constants';

export function norm360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

export function shortestAngleDiff(a: number, b: number): number {
  let diff = norm360(a - b);
  if (diff > 180) diff -= 360;
  return diff;
}

export function formatDMS(deg: number, includeSeconds = true): string {
  const signDeg = norm360(deg) % 30;
  let d = Math.floor(signDeg);
  const mFloat = (signDeg - d) * 60;
  let m = Math.floor(mFloat);
  let s = Math.round((mFloat - m) * 60);
  if (s === 60) {
    s = 0;
    m += 1;
  }
  if (m === 60) {
    m = 0;
    d += 1;
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return includeSeconds ? `${pad(d)}°${pad(m)}'${pad(s)}"` : `${pad(d)}°${pad(m)}'`;
}

export function formatFullDMS(deg: number): string {
  const n = norm360(deg);
  let d = Math.floor(n);
  const mFloat = (n - d) * 60;
  let m = Math.floor(mFloat);
  let s = Math.round((mFloat - m) * 60);
  if (s === 60) {
    s = 0;
    m += 1;
  }
  if (m === 60) {
    m = 0;
    d += 1;
  }
  return `${d}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}

/**
 * Parses BirthInput local date/time + timezoneOffsetMinutes into a UTC Date.
 */
export function birthInputToUTCDate(input: BirthInput): Date {
  const [y, m, d] = input.date.split('-').map(Number);
  const parts = input.time.split(':').map(Number);
  const hh = parts[0] || 0;
  const mm = parts[1] || 0;
  const ss = parts[2] || 0;
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, ss) - input.timezoneOffsetMinutes * 60 * 1000;
  return new Date(utcMs);
}

/**
 * Formats a UTC Date into local HH:MM string using timezoneOffsetMinutes.
 */
export function formatLocalTime(utcDate: Date | null, offsetMinutes: number): string | null {
  if (!utcDate) return null;
  const localMs = utcDate.getTime() + offsetMinutes * 60 * 1000;
  const d = new Date(localMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function computeStarAyanamsha(
  time: Astronomy.AstroTime,
  raHours: number,
  decDeg: number,
  pmRaCosDecMasPerYr: number,
  pmDecMasPerYr: number,
  anchorSiderealDeg: number
): number {
  const years = time.tt / 365.25;
  const raDeg = raHours * 15 + (pmRaCosDecMasPerYr * years) / 3600000;
  const dec = decDeg + (pmDecMasPerYr * years) / 3600000;
  const raRad = (raDeg * Math.PI) / 180;
  const decRad = (dec * Math.PI) / 180;
  const vecJ2000 = new Astronomy.Vector(
    Math.cos(decRad) * Math.cos(raRad),
    Math.cos(decRad) * Math.sin(raRad),
    Math.sin(decRad),
    time
  );
  const ect = Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(time), vecJ2000);
  const starTropLon = norm360((Math.atan2(ect.y, ect.x) * 180) / Math.PI);
  return norm360(starTropLon - anchorSiderealDeg);
}

/**
 * Computes apparent Ayanamsha in degrees at AstroTime t.
 * Uses IAU 2006 precession in longitude + nutation in longitude (dpsi)
 * so it matches true ecliptic of date coordinates cleanly.
 */
export function getAyanamsha(time: Astronomy.AstroTime, type: AyanamshaType = 'lahiri'): {
  value: number;
  name: string;
} {
  const T = time.tt / 36525.0; // Julian centuries from J2000.0
  // General precession in longitude along ecliptic (Capitaine et al. IAU 2006)
  const precessionDeg = (5028.796195 * T + 1.1054348 * T * T - 0.00007964 * T * T * T) / 3600.0;
  const dpsiDeg = Astronomy.e_tilt(time).dpsi / 3600.0;

  if (type === 'true_citra') {
    // Spica (Alpha Virginis): Hipparcos J2000 RA = 13h25m11.579s, Dec = -11d09m40.75s anchored at 180°
    return {
      value: computeStarAyanamsha(
        time,
        13 + 25 / 60 + 11.579 / 3600,
        -(11 + 9 / 60 + 40.75 / 3600),
        -42.35,
        -30.67,
        180
      ),
      name: 'True Citra Paksha (Spica = 180°)',
    };
  }

  if (type === 'pushya_paksha') {
    // Delta Cancri (Asellus Australis): Hipparcos J2000 RA = 08h44m41.099s, Dec = +18d09m15.51s anchored at 106°
    return {
      value: computeStarAyanamsha(
        time,
        8 + 44 / 60 + 41.099 / 3600,
        18 + 9 / 60 + 15.51 / 3600,
        -18.435,
        -227.813,
        106
      ),
      name: 'True Pushya Paksha (Delta Cancri = 106°)',
    };
  }

  if (type === 'surya_siddhanta') {
    // Classical Surya Siddhanta mean precession (54"/yr) anchored to zero ayanamsha epoch ~499 CE
    const yearsSince499 = 2000.0 + time.tt / 365.25 - 499.0;
    return {
      value: norm360((yearsSince499 * 54.0) / 3600.0),
      name: 'Surya Siddhanta (Trad. 54"/yr)',
    };
  }

  const J2000_CONSTANTS: Record<
    Exclude<AyanamshaType, 'true_citra' | 'pushya_paksha' | 'surya_siddhanta'>,
    { val: number; label: string }
  > = {
    lahiri: { val: 23.8570923333, label: 'Lahiri (Chitrapaksha)' },
    kp: { val: 23.7593972222, label: 'Krishnamurti (KP)' },
    raman: { val: 22.4161111111, label: 'B.V. Raman' },
    yukteshwar: { val: 22.4541666667, label: 'Sri Yukteshwar' },
    fagan_bradley: { val: 24.7366027778, label: 'Fagan-Bradley (SVP)' },
  };

  const entry = J2000_CONSTANTS[type];
  return {
    value: entry.val + precessionDeg + dpsiDeg,
    name: entry.label,
  };
}

export interface RawBodyCoords {
  tropicalLongitude: number;
  latitude: number;
  speed: number; // deg/day
  declination: number;
}

const BODY_MAP: Record<Exclude<PlanetId, 'Rahu' | 'Ketu'>, Astronomy.Body> = {
  Sun: Astronomy.Body.Sun,
  Moon: Astronomy.Body.Moon,
  Mars: Astronomy.Body.Mars,
  Mercury: Astronomy.Body.Mercury,
  Jupiter: Astronomy.Body.Jupiter,
  Venus: Astronomy.Body.Venus,
  Saturn: Astronomy.Body.Saturn,
};

function getSingleTropicalCoords(
  id: Exclude<PlanetId, 'Rahu' | 'Ketu'>,
  time: Astronomy.AstroTime,
  topocentricObserver?: Astronomy.Observer
): { elon: number; elat: number; dec: number } {
  if (id === 'Sun') {
    const sp = Astronomy.SunPosition(time);
    const vec = Astronomy.GeoVector(Astronomy.Body.Sun, time, true);
    const rotEqd = Astronomy.Rotation_EQJ_EQD(time);
    const eqd = Astronomy.RotateVector(rotEqd, vec);
    const dec = (Math.asin(eqd.z / eqd.Length()) * 180) / Math.PI;
    return { elon: norm360(sp.elon), elat: sp.elat, dec };
  }
  if (id === 'Moon') {
    if (topocentricObserver) {
      const eq = Astronomy.Equator(Astronomy.Body.Moon, time, topocentricObserver, true, true);
      const ect = Astronomy.RotateVector(Astronomy.Rotation_EQD_ECT(time), eq.vec);
      const len = ect.Length() || 1;
      return {
        elon: norm360((Math.atan2(ect.y, ect.x) * 180) / Math.PI),
        elat: (Math.asin(Math.max(-1, Math.min(1, ect.z / len))) * 180) / Math.PI,
        dec: eq.dec,
      };
    }
    const sp = Astronomy.EclipticGeoMoon(time);
    const vec = Astronomy.GeoMoon(time);
    const eqd = Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(time), vec);
    const dec = (Math.asin(eqd.z / eqd.Length()) * 180) / Math.PI;
    return { elon: norm360(sp.lon), elat: sp.lat, dec };
  }
  const body = BODY_MAP[id];
  const vec = Astronomy.GeoVector(body, time, true);
  const ecl = Astronomy.Ecliptic(vec);
  const eqd = Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(time), vec);
  const dec = (Math.asin(eqd.z / eqd.Length()) * 180) / Math.PI;
  return { elon: norm360(ecl.elon), elat: ecl.elat, dec };
}

export function getTrueNodeTropical(time: Astronomy.AstroTime): number {
  const st = Astronomy.GeoMoonState(time);
  const rot = Astronomy.Rotation_EQJ_ECT(time);
  const r = Astronomy.RotateVector(rot, new Astronomy.Vector(st.x, st.y, st.z, time));
  const v = Astronomy.RotateVector(rot, new Astronomy.Vector(st.vx, st.vy, st.vz, time));
  const hx = r.y * v.z - r.z * v.y;
  const hy = r.z * v.x - r.x * v.z;
  return norm360((Math.atan2(hx, -hy) * 180) / Math.PI);
}

export function getMeanNodeTropical(time: Astronomy.AstroTime): number {
  const T = time.tt / 36525.0;
  return norm360(
    125.0445479 -
      1934.1362891 * T +
      0.0020754 * T * T +
      (T * T * T) / 467441.0 -
      (T * T * T * T) / 60616000.0
  );
}

export function getAllRawBodies(
  time: Astronomy.AstroTime,
  useTrueNode = true,
  topocentricObserver?: Astronomy.Observer
): Record<PlanetId, RawBodyCoords> {
  const dtHours = 1;
  const dtDays = dtHours / 24;
  const tPrev = time.AddDays(-dtDays);
  const tNext = time.AddDays(dtDays);

  const result = {} as Record<PlanetId, RawBodyCoords>;
  const seven: Array<Exclude<PlanetId, 'Rahu' | 'Ketu'>> = [
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
  ];

  for (const id of seven) {
    const cur = getSingleTropicalCoords(id, time, topocentricObserver);
    const prev = getSingleTropicalCoords(id, tPrev, topocentricObserver);
    const next = getSingleTropicalCoords(id, tNext, topocentricObserver);
    const speed = shortestAngleDiff(next.elon, prev.elon) / (2 * dtDays);
    result[id] = {
      tropicalLongitude: cur.elon,
      latitude: cur.elat,
      speed,
      declination: cur.dec,
    };
  }

  const rahuNow = useTrueNode ? getTrueNodeTropical(time) : getMeanNodeTropical(time);
  const rahuPrev = useTrueNode ? getTrueNodeTropical(tPrev) : getMeanNodeTropical(tPrev);
  const rahuNext = useTrueNode ? getTrueNodeTropical(tNext) : getMeanNodeTropical(tNext);
  const rahuSpeed = shortestAngleDiff(rahuNext, rahuPrev) / (2 * dtDays);

  // True ecliptic node declination: sin(dec) = sin(obliquity) * sin(tropicalLon)
  const epsRad = (Astronomy.e_tilt(time).tobl * Math.PI) / 180;
  const rahuDecl =
    (Math.asin(Math.max(-1, Math.min(1, Math.sin(epsRad) * Math.sin((rahuNow * Math.PI) / 180)))) *
      180) /
    Math.PI;

  result.Rahu = {
    tropicalLongitude: rahuNow,
    latitude: 0,
    speed: rahuSpeed,
    declination: rahuDecl,
  };
  result.Ketu = {
    tropicalLongitude: norm360(rahuNow + 180),
    latitude: 0,
    speed: rahuSpeed,
    declination: -rahuDecl,
  };

  return result;
}

/**
 * Computes Krantisamya (Declination Parallels & Contra-Parallels) within maxOrb (default 1.0°).
 * In Vedic & astronomical tradition, planets at the same north/south declination act like
 * close conjunctions (Parallel) or oppositions (Contra-Parallel) regardless of Rashi distance.
 */
export function computeKrantisamyaAspects(
  bodies: Record<PlanetId, { declination: number }>,
  maxOrb = 1.0
): KrantisamyaPair[] {
  const ids: PlanetId[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  const pairs: KrantisamyaPair[] = [];

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i];
      const b = ids[j];
      // Skip trivial Rahu-Ketu exact contra-parallel
      if (a === 'Rahu' && b === 'Ketu') continue;
      const dA = bodies[a].declination;
      const dB = bodies[b].declination;
      const diffSame = Math.abs(dA - dB);
      const diffOpp = Math.abs(dA + dB);

      if (diffSame <= maxOrb) {
        pairs.push({
          planetA: a,
          planetB: b,
          kind: 'Parallel',
          declinationA: Number(dA.toFixed(2)),
          declinationB: Number(dB.toFixed(2)),
          orb: Number(diffSame.toFixed(2)),
          interpretation: `${a} (${dA.toFixed(1)}°) & ${b} (${dB.toFixed(1)}°) share the same celestial declination — amplifying their combined energy like a hidden conjunction.`,
        });
      } else if (diffOpp <= maxOrb) {
        pairs.push({
          planetA: a,
          planetB: b,
          kind: 'Contra-Parallel',
          declinationA: Number(dA.toFixed(2)),
          declinationB: Number(dB.toFixed(2)),
          orb: Number(diffOpp.toFixed(2)),
          interpretation: `${a} (${dA.toFixed(1)}°) & ${b} (${dB.toFixed(1)}°) mirror opposite north/south declinations — creating an axis tension similar to a full opposition.`,
        });
      }
    }
  }

  return pairs.sort((x, y) => x.orb - y.orb);
}

/**
 * Computes Tropical Ascendant, Midheaven (MC), and Local Apparent Sidereal Time.
 */
export function computeAscendantAndMC(
  time: Astronomy.AstroTime,
  latitude: number,
  longitude: number
): {
  tropicalAscendant: number;
  tropicalMC: number;
  localSiderealTimeHours: number;
} {
  const gastHours = Astronomy.SiderealTime(time);
  const lstHours = ((gastHours + longitude / 15) % 24 + 24) % 24;
  const ramcRad = (lstHours * 15 * Math.PI) / 180;
  const epsRad = (Astronomy.e_tilt(time).tobl * Math.PI) / 180;
  const latRad = (latitude * Math.PI) / 180;

  const ascRad = Math.atan2(
    Math.cos(ramcRad),
    -(Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad))
  );
  const mcRad = Math.atan2(Math.sin(ramcRad), Math.cos(ramcRad) * Math.cos(epsRad));

  return {
    tropicalAscendant: norm360((ascRad * 180) / Math.PI),
    tropicalMC: norm360((mcRad * 180) / Math.PI),
    localSiderealTimeHours: lstHours,
  };
}

/**
 * Computes Sripati (Porphyry) 12 Bhava Madhyas (cusp midpoints) and Sandhis (boundaries).
 */
export function computeSripatiCusps(siderealAsc: number, siderealMC: number): Array<{
  house: number;
  cusp: number;
  start: number;
  end: number;
}> {
  const h1 = norm360(siderealAsc);
  const h10 = norm360(siderealMC);
  const h7 = norm360(h1 + 180);
  const h4 = norm360(h10 + 180);

  // Arc from H10 to H1 (houses 10, 11, 12, 1)
  const arc10to1 = norm360(h1 - h10);
  const arc1to4 = norm360(h4 - h1);

  const cusps = new Array<number>(12);
  cusps[0] = h1; // House 1
  cusps[1] = norm360(h1 + arc1to4 / 3); // House 2
  cusps[2] = norm360(h1 + (2 * arc1to4) / 3); // House 3
  cusps[3] = h4; // House 4
  cusps[4] = norm360(h4 + arc10to1 / 3); // House 5
  cusps[5] = norm360(h4 + (2 * arc10to1) / 3); // House 6
  cusps[6] = h7; // House 7
  cusps[7] = norm360(h7 + arc1to4 / 3); // House 8
  cusps[8] = norm360(h7 + (2 * arc1to4) / 3); // House 9
  cusps[9] = h10; // House 10
  cusps[10] = norm360(h10 + arc10to1 / 3); // House 11
  cusps[11] = norm360(h10 + (2 * arc10to1) / 3); // House 12

  return cusps.map((cusp, idx) => {
    const prevCusp = cusps[(idx + 11) % 12];
    const nextCusp = cusps[(idx + 1) % 12];
    const start = norm360(prevCusp + norm360(cusp - prevCusp) / 2);
    const end = norm360(cusp + norm360(nextCusp - cusp) / 2);
    return { house: idx + 1, cusp, start, end };
  });
}

export function isAngleInArc(lon: number, start: number, end: number): boolean {
  const n = norm360(lon);
  const s = norm360(start);
  const e = norm360(end);
  if (s <= e) return n >= s && n < e;
  return n >= s || n < e;
}

/**
 * Computes Nakshatra, Pada, and KP Sub-Lord / Sub-Sub-Lord for any sidereal longitude.
 */
export function getNakshatraAndKP(siderealLon: number): {
  nakshatraIndex: number;
  nakshatraName: string;
  nakshatraLord: PlanetId;
  nakshatraPada: number;
  subLord: PlanetId;
  subSubLord: PlanetId;
} {
  const lon = norm360(siderealLon);
  const nakSpan = 360 / 27; // 13.333333... deg
  const nakshatraIndex = Math.min(26, Math.floor(lon / nakSpan));
  const nak = NAKSHATRAS[nakshatraIndex];
  const offsetInNak = lon - nakshatraIndex * nakSpan;
  const nakshatraPada = Math.min(4, Math.floor(offsetInNak / (nakSpan / 4)) + 1);

  // KP Sub-Lord division proportionally by Vimshottari years (120 total)
  const order: PlanetId[] = [
    'Ketu',
    'Venus',
    'Sun',
    'Moon',
    'Mars',
    'Rahu',
    'Jupiter',
    'Saturn',
    'Mercury',
  ];
  const startIdx = order.indexOf(nak.lord);
  let cursor = 0;
  let subLord: PlanetId = nak.lord;
  let subSpan = nakSpan;
  let offsetInSub = 0;

  for (let i = 0; i < 9; i++) {
    const p = order[(startIdx + i) % 9];
    const yrs = PLANET_META[p].vimshottariYears;
    const span = (nakSpan * yrs) / 120;
    if (offsetInNak <= cursor + span + 1e-10 || i === 8) {
      subLord = p;
      subSpan = span;
      offsetInSub = Math.max(0, offsetInNak - cursor);
      break;
    }
    cursor += span;
  }

  // Pratyantar Sub-Sub-Lord
  const subStartIdx = order.indexOf(subLord);
  let subCursor = 0;
  let subSubLord: PlanetId = subLord;
  for (let i = 0; i < 9; i++) {
    const p = order[(subStartIdx + i) % 9];
    const yrs = PLANET_META[p].vimshottariYears;
    const span = (subSpan * yrs) / 120;
    if (offsetInSub <= subCursor + span + 1e-10 || i === 8) {
      subSubLord = p;
      break;
    }
    subCursor += span;
  }

  return {
    nakshatraIndex,
    nakshatraName: nak.name,
    nakshatraLord: nak.lord,
    nakshatraPada,
    subLord,
    subSubLord,
  };
}

/**
 * Finds local sunrise and sunset around the given UTC moment and observer.
 */
export function getSunMoonRiseSet(
  utcDate: Date,
  latitude: number,
  longitude: number,
  offsetMinutes: number,
  elevationMeters = 0
): {
  sunriseDate: Date | null;
  sunsetDate: Date | null;
  nextSunriseDate: Date | null;
  moonriseDate: Date | null;
  weekdayIndex: number; // 0=Sun..6=Sat (Vedic day starts at Sunrise!)
} {
  const observer = new Astronomy.Observer(latitude, longitude, Math.max(0, elevationMeters));
  // Find local midnight in UTC
  const localMs = utcDate.getTime() + offsetMinutes * 60 * 1000;
  const localD = new Date(localMs);
  const localMidnightUtcMs =
    Date.UTC(localD.getUTCFullYear(), localD.getUTCMonth(), localD.getUTCDate(), 0, 0, 0) -
    offsetMinutes * 60 * 1000;

  const searchStart = new Date(localMidnightUtcMs - 6 * 3600 * 1000);
  let sr = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, searchStart, 2);
  if (sr && sr.date.getTime() < localMidnightUtcMs) {
    // check if sunrise is earlier than midnight; find the sunrise on that calendar day
    const srToday = Astronomy.SearchRiseSet(
      Astronomy.Body.Sun,
      observer,
      +1,
      new Date(localMidnightUtcMs),
      1.5
    );
    if (srToday) sr = srToday;
  }

  let sunriseDate = sr ? sr.date : null;
  // In Vedic astrology, if birth is before today's sunrise, Vedic Vara belongs to previous day's sunrise
  let vedicDateForWeekday = new Date(localMs);
  if (sunriseDate && utcDate.getTime() < sunriseDate.getTime()) {
    const prevSr = Astronomy.SearchRiseSet(
      Astronomy.Body.Sun,
      observer,
      +1,
      new Date(localMidnightUtcMs - 24 * 3600 * 1000),
      1.2
    );
    if (prevSr && prevSr.date.getTime() <= utcDate.getTime()) {
      sunriseDate = prevSr.date;
      vedicDateForWeekday = new Date(localMs - 24 * 3600 * 1000);
    }
  }

  const sunsetRes = sunriseDate
    ? Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, sunriseDate, 1.2)
    : Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, new Date(localMidnightUtcMs), 1.5);
  const nextSrRes = sunriseDate
    ? Astronomy.SearchRiseSet(
        Astronomy.Body.Sun,
        observer,
        +1,
        new Date(sunriseDate.getTime() + 6 * 3600 * 1000),
        1.5
      )
    : null;

  const moonriseRes = Astronomy.SearchRiseSet(
    Astronomy.Body.Moon,
    observer,
    +1,
    new Date(localMidnightUtcMs),
    1.5
  );

  return {
    sunriseDate,
    sunsetDate: sunsetRes ? sunsetRes.date : null,
    nextSunriseDate: nextSrRes ? nextSrRes.date : null,
    moonriseDate: moonriseRes ? moonriseRes.date : null,
    weekdayIndex: vedicDateForWeekday.getUTCDay(),
  };
}

/**
 * Computes full Panchang + Muhurta windows (Rahu Kalam, Yamaganda, Gulika, Abhijit, Brahma).
 */
export function computePanchang(
  sunSidereal: number,
  moonSidereal: number,
  utcDate: Date,
  latitude: number,
  longitude: number,
  offsetMinutes: number,
  elevationMeters = 0
): {
  panchang: PanchangInfo;
  sunriseDate: Date | null;
  sunsetDate: Date | null;
  nextSunriseDate: Date | null;
  weekdayIndex: number;
} {
  const { sunriseDate, sunsetDate, nextSunriseDate, moonriseDate, weekdayIndex } =
    getSunMoonRiseSet(utcDate, latitude, longitude, offsetMinutes, elevationMeters);

  const vara = VARA_DATA[weekdayIndex];

  // Tithi: Moon - Sun / 12 deg
  const moonSunDiff = norm360(moonSidereal - sunSidereal);
  const tithiIdx0 = Math.floor(moonSunDiff / 12); // 0..29
  const tithiPercentRem = ((12 - (moonSunDiff % 12)) / 12) * 100;
  const tithiNum = tithiIdx0 + 1;
  const paksha: 'Shukla' | 'Krishna' = tithiNum <= 15 ? 'Shukla' : 'Krishna';
  const tithiLords: PlanetId[] = [
    'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu',
  ];
  const tithiLord = tithiIdx0 === 29 ? 'Rahu' : tithiLords[tithiIdx0 % 8];
  const mod5 = tithiIdx0 % 5;
  const tithiCats: Array<'Nanda' | 'Bhadra' | 'Jaya' | 'Rikta' | 'Purna'> = [
    'Nanda',
    'Bhadra',
    'Jaya',
    'Rikta',
    'Purna',
  ];

  // Nakshatra
  const nakSpan = 360 / 27;
  const nakIdx = Math.min(26, Math.floor(moonSidereal / nakSpan));
  const nakMeta = NAKSHATRAS[nakIdx];
  const nakRem = ((nakSpan - (moonSidereal % nakSpan)) / nakSpan) * 100;
  const pada = Math.min(4, Math.floor((moonSidereal % nakSpan) / (nakSpan / 4)) + 1);

  // Nitya Yoga: (Sun + Moon) / (360/27)
  const sumLon = norm360(sunSidereal + moonSidereal);
  const yogaIdx = Math.min(26, Math.floor(sumLon / nakSpan));
  const yogaMeta = NITYA_YOGA_DATA[yogaIdx];
  const yogaRem = ((nakSpan - (sumLon % nakSpan)) / nakSpan) * 100;

  // Karana: half-tithi (6 deg each, 60 half-tithis in lunar month)
  const karanaSlot = Math.floor(moonSunDiff / 6); // 0..59
  const karanaRem = ((6 - (moonSunDiff % 6)) / 6) * 100;
  const movableKaranas = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti (Bhadra)'];
  let karanaName = '';
  let karanaType: 'Movable' | 'Fixed' = 'Movable';
  if (karanaSlot === 0) {
    karanaName = 'Kimstughna';
    karanaType = 'Fixed';
  } else if (karanaSlot === 57) {
    karanaName = 'Shakuni';
    karanaType = 'Fixed';
  } else if (karanaSlot === 58) {
    karanaName = 'Chatushpada';
    karanaType = 'Fixed';
  } else if (karanaSlot === 59) {
    karanaName = 'Nagava';
    karanaType = 'Fixed';
  } else {
    karanaName = movableKaranas[(karanaSlot - 1) % 7];
  }

  // Muhurta Windows (8 parts of daytime)
  let rahuKalam: string | null = null;
  let yamaganda: string | null = null;
  let gulikaKalam: string | null = null;
  let abhijitMuhurta: string | null = null;
  let brahmaMuhurta: string | null = null;
  let horaLord: PlanetId = vara.lord;

  if (sunriseDate && sunsetDate) {
    const dayMs = sunsetDate.getTime() - sunriseDate.getTime();
    const partMs = dayMs / 8;
    const fmtRange = (idx1Based: number) => {
      const s = new Date(sunriseDate.getTime() + (idx1Based - 1) * partMs);
      const e = new Date(sunriseDate.getTime() + idx1Based * partMs);
      return `${formatLocalTime(s, offsetMinutes)} – ${formatLocalTime(e, offsetMinutes)}`;
    };

    // 1-based 8ths by weekday (0=Sun..6=Sat)
    const rahuPart = [8, 2, 7, 5, 6, 4, 3][weekdayIndex];
    const yamaPart = [5, 4, 3, 2, 1, 7, 6][weekdayIndex];
    const gulikaPart = [7, 6, 5, 4, 3, 2, 1][weekdayIndex];

    rahuKalam = fmtRange(rahuPart);
    yamaganda = fmtRange(yamaPart);
    gulikaKalam = fmtRange(gulikaPart);

    // Abhijit Muhurta: 8th of 15 daytime Muhurtas (approx solar noon +/- 24 min)
    const muhurtaMs = dayMs / 15;
    const abhiStart = new Date(sunriseDate.getTime() + 7 * muhurtaMs);
    const abhiEnd = new Date(sunriseDate.getTime() + 8 * muhurtaMs);
    abhijitMuhurta = `${formatLocalTime(abhiStart, offsetMinutes)} – ${formatLocalTime(abhiEnd, offsetMinutes)}`;

    // Brahma Muhurta: 96 min to 48 min before sunrise
    const bmStart = new Date(sunriseDate.getTime() - 96 * 60 * 1000);
    const bmEnd = new Date(sunriseDate.getTime() - 48 * 60 * 1000);
    brahmaMuhurta = `${formatLocalTime(bmStart, offsetMinutes)} – ${formatLocalTime(bmEnd, offsetMinutes)}`;

    // Planetary Hora (Chaldean order: Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon)
    const chaldean: PlanetId[] = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
    const startChaldeanIdx = chaldean.indexOf(vara.lord);
    const elapsedMs = utcDate.getTime() - sunriseDate.getTime();
    let horaIndex = 0;
    if (elapsedMs >= 0 && utcDate.getTime() <= sunsetDate.getTime()) {
      horaIndex = Math.min(11, Math.floor(elapsedMs / (dayMs / 12)));
    } else if (nextSunriseDate) {
      const nightMs = nextSunriseDate.getTime() - sunsetDate.getTime();
      const nightElapsed = Math.max(0, utcDate.getTime() - sunsetDate.getTime());
      horaIndex = 12 + Math.min(11, Math.floor(nightElapsed / (nightMs / 12)));
    }
    horaLord = chaldean[(startChaldeanIdx + horaIndex) % 7];
  }

  return {
    panchang: {
      vara,
      tithi: {
        index: tithiNum,
        name: TITHI_NAMES[tithiIdx0],
        paksha,
        lord: tithiLord,
        percentRemaining: Number(tithiPercentRem.toFixed(1)),
        category: tithiCats[mod5],
      },
      nakshatra: {
        index: nakIdx,
        name: nakMeta.name,
        lord: nakMeta.lord,
        pada,
        percentRemaining: Number(nakRem.toFixed(1)),
        gana: nakMeta.gana,
        nadi: nakMeta.nadi,
        yoni: nakMeta.yoni,
        varna: nakMeta.varna,
      },
      yoga: {
        index: yogaIdx,
        name: yogaMeta.name,
        quality: yogaMeta.quality,
        percentRemaining: Number(yogaRem.toFixed(1)),
      },
      karana: {
        name: karanaName,
        type: karanaType,
        percentRemaining: Number(karanaRem.toFixed(1)),
      },
      sunrise: formatLocalTime(sunriseDate, offsetMinutes),
      sunset: formatLocalTime(sunsetDate, offsetMinutes),
      moonrise: formatLocalTime(moonriseDate, offsetMinutes),
      rahuKalam,
      yamaganda,
      gulikaKalam,
      abhijitMuhurta,
      brahmaMuhurta,
      horaLord,
      sunSign: SIGNS[Math.floor(norm360(sunSidereal) / 30)].name,
      moonSign: SIGNS[Math.floor(norm360(moonSidereal) / 30)].name,
    },
    sunriseDate,
    sunsetDate,
    nextSunriseDate,
    weekdayIndex,
  };
}

/**
 * Computes Upagrahas (Gulika/Mandi & 5 Solar Aprakash Grahas: Dhuma, Vyatipata, Parivesha, Indrachapa, Upaketu).
 */
export function computeUpagrahas(
  sunSidereal: number,
  utcDate: Date,
  sunriseDate: Date | null,
  sunsetDate: Date | null,
  nextSunriseDate: Date | null,
  weekdayIndex: number,
  latitude: number,
  longitude: number,
  ayanamshaValue: number,
  ascSignIndex: number
): UpagrahaPosition[] {
  const list: UpagrahaPosition[] = [];
  const makeEntry = (name: string, sanskritName: string, lon: number): UpagrahaPosition => {
    const n = norm360(lon);
    const signIndex = Math.floor(n / 30);
    const house = ((signIndex - ascSignIndex + 12) % 12) + 1;
    return {
      name,
      sanskritName,
      longitude: n,
      signIndex,
      degreeInSign: n % 30,
      house,
      nakshatraName: getNakshatraAndKP(n).nakshatraName,
    };
  };

  // Gulika (Mandi): Ascendant at Saturn's weekday segment start (BPHS)
  if (sunriseDate && sunsetDate) {
    const isDay = utcDate.getTime() >= sunriseDate.getTime() && utcDate.getTime() <= sunsetDate.getTime();
    let gulikaUtc: Date;
    if (isDay) {
      const partMs = (sunsetDate.getTime() - sunriseDate.getTime()) / 8;
      // 0-indexed Saturn segment during day for Sun..Sat: [6, 5, 4, 3, 2, 1, 0]
      const seg = [6, 5, 4, 3, 2, 1, 0][weekdayIndex];
      gulikaUtc = new Date(sunriseDate.getTime() + seg * partMs);
    } else {
      const nightEnd = nextSunriseDate || new Date(sunriseDate.getTime() + 24 * 3600 * 1000);
      const nightStart =
        utcDate.getTime() > sunsetDate.getTime()
          ? sunsetDate
          : new Date(sunriseDate.getTime() - 12 * 3600 * 1000);
      const partMs = (nightEnd.getTime() - nightStart.getTime()) / 8;
      // Night Saturn segment for Sun..Sat: [2, 1, 0, 6, 5, 4, 3]
      const seg = [2, 1, 0, 6, 5, 4, 3][weekdayIndex];
      gulikaUtc = new Date(nightStart.getTime() + seg * partMs);
    }
    const tG = Astronomy.MakeTime(gulikaUtc);
    const { tropicalAscendant } = computeAscendantAndMC(tG, latitude, longitude);
    list.push(makeEntry('Gulika (Mandi)', 'गुलिक', tropicalAscendant - ayanamshaValue));
  }

  // Aprakash Grahas (Shadow Planets from Sun's longitude - BPHS Ch 3)
  const dhuma = norm360(sunSidereal + 133 + 20 / 60);
  const vyatipata = norm360(360 - dhuma);
  const parivesha = norm360(vyatipata + 180);
  const indrachapa = norm360(360 - parivesha);
  const upaketu = norm360(indrachapa + 16 + 40 / 60);

  list.push(makeEntry('Dhuma', 'धूम', dhuma));
  list.push(makeEntry('Vyatipata', 'व्यतिपात', vyatipata));
  list.push(makeEntry('Parivesha', 'परिवेष', parivesha));
  list.push(makeEntry('Indrachapa', 'इन्द्रचाप', indrachapa));
  list.push(makeEntry('Upaketu', 'उपकेतु', upaketu));

  return list;
}
