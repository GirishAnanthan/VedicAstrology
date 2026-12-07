import type {
  BhavaBalaEntry,
  DignityType,
  PlanetId,
  SevenPlanetId,
  ShadbalaEntry,
  VargaChart,
  VargaId,
} from './types';
import { PLANET_META, SEVEN_PLANETS, SIGNS } from './constants';
import { norm360, shortestAngleDiff } from './ephemeris';
import { getDignityInSign } from './vargas';

const SAPTAVARGA_IDS: VargaId[] = ['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'];

function saptavargajaPoints(dignity: DignityType, isD1: boolean): number {
  switch (dignity) {
    case 'Moolatrikona':
      return isD1 ? 45 : 30;
    case 'Exalted':
    case 'Own Sign':
      return 30;
    case 'Great Friend':
      return 22.5;
    case 'Friend':
      return 15;
    case 'Neutral':
      return 7.5;
    case 'Enemy':
      return 3.75;
    case 'Great Enemy':
    case 'Debilitated':
      return 1.875;
  }
}

/**
 * Parashari Graha Drishti (aspect value 0..60 Virupas) from planet p at angle diff = (target - aspector) mod 360.
 */
export function parashariDrishtiVirupas(aspector: SevenPlanetId, diffDeg: number): number {
  const d = norm360(diffDeg);
  let val = 0;

  if (d >= 30 && d < 60) val = (d - 30) / 2;
  else if (d >= 60 && d < 90) val = (d - 60) + 15;
  else if (d >= 90 && d < 120) val = 45 - (d - 90) / 2;
  else if (d >= 120 && d < 150) val = 30 - (d - 120);
  else if (d >= 150 && d < 180) val = (d - 150) * 2;
  else if (d >= 180 && d < 300) val = 60 - (d - 180) / 2;

  // Special full aspects (60 Virupas at target angle, tapering +/- 15 deg or standard sign-based + continuous)
  if (aspector === 'Mars') {
    if (d >= 90 && d <= 120) val = Math.max(val, 60 - Math.abs(d - 105) * 0.5);
    if (d >= 210 && d <= 240) val = Math.max(val, 60 - Math.abs(d - 225) * 0.5);
  } else if (aspector === 'Jupiter') {
    if (d >= 120 && d <= 150) val = Math.max(val, 60 - Math.abs(d - 135) * 0.5);
    if (d >= 240 && d <= 270) val = Math.max(val, 60 - Math.abs(d - 255) * 0.5);
  } else if (aspector === 'Saturn') {
    if (d >= 60 && d <= 90) val = Math.max(val, 60 - Math.abs(d - 75) * 0.5);
    if (d >= 270 && d <= 300) val = Math.max(val, 60 - Math.abs(d - 285) * 0.5);
  }

  return Math.max(0, Math.min(60, val));
}

export function computeShadbalaAndBhavabala(params: {
  planetLons: Record<SevenPlanetId, number>;
  planetSpeeds: Record<SevenPlanetId, number>;
  planetDecls: Record<SevenPlanetId, number>;
  planetHouses: Record<SevenPlanetId, number>;
  vargas: Record<VargaId, VargaChart>;
  bhavaCusps: number[]; // 12 cusp longitudes (0..11)
  utcDate: Date;
  sunriseDate: Date | null;
  sunsetDate: Date | null;
  nextSunriseDate: Date | null;
  varaLord: PlanetId;
  horaLord: PlanetId;
  localOffsetMinutes: number;
  longitude: number;
}): {
  shadbala: Record<SevenPlanetId, ShadbalaEntry>;
  bhavabala: BhavaBalaEntry[];
} {
  const {
    planetLons,
    planetSpeeds,
    planetDecls,
    planetHouses,
    vargas,
    bhavaCusps,
    utcDate,
    sunriseDate,
    sunsetDate,
    nextSunriseDate,
    varaLord,
    horaLord,
    longitude,
  } = params;

  const d1Signs = vargas.D1.planetSigns;
  const sunLon = planetLons.Sun;
  const moonLon = planetLons.Moon;
  const moonSunDiff = norm360(moonLon - sunLon);
  const pakshaBenefic = moonSunDiff <= 180 ? moonSunDiff / 3 : (360 - moonSunDiff) / 3;
  const isWaxingMoon = moonSunDiff <= 180;

  // Local Apparent Solar Time approx for Nathonnatha Bala
  const utcHours =
    utcDate.getUTCHours() + utcDate.getUTCMinutes() / 60 + utcDate.getUTCSeconds() / 3600;
  const localSolarHours = ((utcHours + longitude / 15) % 24 + 24) % 24;
  // Diurnal factor: 0 at midnight (0h/24h), 60 at noon (12h)
  const dayStrength = (1 - Math.abs(localSolarHours - 12) / 12) * 60;
  const nightStrength = 60 - dayStrength;

  // Tribhaga Bala (1/3 of day or night)
  let tribhagaWinner: SevenPlanetId = 'Sun';
  if (sunriseDate && sunsetDate) {
    const t = utcDate.getTime();
    if (t >= sunriseDate.getTime() && t <= sunsetDate.getTime()) {
      const frac = (t - sunriseDate.getTime()) / (sunsetDate.getTime() - sunriseDate.getTime());
      tribhagaWinner = frac < 1 / 3 ? 'Mercury' : frac < 2 / 3 ? 'Sun' : 'Saturn';
    } else if (nextSunriseDate) {
      const start = t > sunsetDate.getTime() ? sunsetDate.getTime() : sunriseDate.getTime() - 12 * 3600000;
      const end = t > sunsetDate.getTime() ? nextSunriseDate.getTime() : sunriseDate.getTime();
      const frac = Math.max(0, Math.min(1, (t - start) / (end - start)));
      tribhagaWinner = frac < 1 / 3 ? 'Moon' : frac < 2 / 3 ? 'Venus' : 'Mars';
    }
  }

  // Approximate Varsha (Year) and Masa (Month) Lords from weekday of Jan 1 / 1st of lunar/solar month
  const jan1 = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekLords: SevenPlanetId[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const varshaLord = weekLords[jan1.getUTCDay()];
  const monthStart = new Date(Date.UTC(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), 1));
  const masaLord = weekLords[monthStart.getUTCDay()];

  const shadbala = {} as Record<SevenPlanetId, ShadbalaEntry>;

  // Mean daily speeds (deg/day) for Cheshta Bala
  const meanSpeeds: Record<SevenPlanetId, number> = {
    Sun: 0.9856,
    Moon: 13.1764,
    Mars: 0.524,
    Mercury: 1.383,
    Jupiter: 0.0831,
    Venus: 1.2,
    Saturn: 0.0335,
  };

  for (const p of SEVEN_PLANETS) {
    const meta = PLANET_META[p];
    const lon = planetLons[p];
    const sign = Math.floor(lon / 30);
    const deg = lon % 30;
    const house = planetHouses[p];

    // 1. Sthana Bala
    const uchcha = Math.abs(shortestAngleDiff(lon, meta.deepDebilDeg)) / 3;

    let saptavargaja = 0;
    for (const vid of SAPTAVARGA_IDS) {
      const vSign = vargas[vid].planetSigns[p];
      const { dignity } = getDignityInSign(p, vSign, vid === 'D1' ? deg : null, d1Signs);
      saptavargaja += saptavargajaPoints(dignity, vid === 'D1');
    }

    const d1Odd = sign % 2 === 0;
    const d9Odd = vargas.D9.planetSigns[p] % 2 === 0;
    const isFemalePlanet = p === 'Moon' || p === 'Venus';
    const ojhayugma =
      (isFemalePlanet ? (!d1Odd ? 15 : 0) + (!d9Odd ? 15 : 0) : (d1Odd ? 15 : 0) + (d9Odd ? 15 : 0));

    const mod3House = (house - 1) % 3;
    const kendradi = mod3House === 0 ? 60 : mod3House === 1 ? 30 : 15;

    const decanate = Math.min(2, Math.floor(deg / 10)); // 0, 1, 2
    let drekkana = 0;
    if ((p === 'Sun' || p === 'Mars' || p === 'Jupiter') && decanate === 0) drekkana = 15;
    else if ((p === 'Mercury' || p === 'Saturn') && decanate === 1) drekkana = 15;
    else if ((p === 'Moon' || p === 'Venus') && decanate === 2) drekkana = 15;

    const sthanaTotal = uchcha + saptavargaja + ojhayugma + kendradi + drekkana;

    // 2. Dig Bala
    const digCusp = bhavaCusps[(meta.digBalaHouse - 1) % 12];
    const digBala = 60 * (1 - Math.abs(shortestAngleDiff(lon, digCusp)) / 180);

    // 3. Kala Bala
    const nathonnatha =
      p === 'Mercury'
        ? 60
        : p === 'Sun' || p === 'Jupiter' || p === 'Venus'
          ? dayStrength
          : nightStrength;

    const isNaturalBenefic = p === 'Jupiter' || p === 'Venus' || p === 'Mercury' || p === 'Moon';
    let paksha = isNaturalBenefic ? pakshaBenefic : 60 - pakshaBenefic;
    if (p === 'Moon') paksha *= 2;

    const tribhaga = p === 'Jupiter' || p === tribhagaWinner ? 60 : 0;

    let abdaMasaDinaHora = 0;
    if (p === varshaLord) abdaMasaDinaHora += 15;
    if (p === masaLord) abdaMasaDinaHora += 30;
    if (p === varaLord) abdaMasaDinaHora += 45;
    if (p === horaLord) abdaMasaDinaHora += 60;

    const decl = planetDecls[p];
    let ayana = 30;
    if (p === 'Mercury') {
      ayana = Math.min(60, 30 + (Math.abs(decl) / 24) * 30);
    } else if (p === 'Moon' || p === 'Saturn') {
      ayana = Math.max(0, Math.min(60, 30 - (decl / 24) * 30));
    } else {
      ayana = Math.max(0, Math.min(60, 30 + (decl / 24) * 30));
    }
    if (p === 'Sun') ayana *= 2;

    const yuddha = 0; // adjusted below if Graha Yuddha occurs
    const kalaTotal = nathonnatha + paksha + tribhaga + abdaMasaDinaHora + ayana + yuddha;

    // 4. Cheshta Bala
    let cheshtaBala = 30;
    if (p === 'Sun') {
      cheshtaBala = Math.min(60, ayana / 2);
    } else if (p === 'Moon') {
      cheshtaBala = Math.min(60, paksha / 2);
    } else {
      const spd = planetSpeeds[p];
      const mean = meanSpeeds[p];
      if (spd < 0) {
        cheshtaBala = 60; // Vakri (Retrograde)
      } else if (Math.abs(spd) < mean * 0.15) {
        cheshtaBala = 15; // Vikala (Stationary)
      } else if (spd > mean * 1.3) {
        cheshtaBala = 45; // Atichara (Fast)
      } else {
        // Elongation contribution
        const elong = Math.abs(shortestAngleDiff(lon, sunLon));
        cheshtaBala = Math.min(60, Math.max(12, (elong / 180) * 45 + 10));
      }
    }

    // 5. Naisargika Bala
    const naisargikaBala = meta.naisargikaBala;

    // 6. Drik Bala
    let drikSum = 0;
    for (const other of SEVEN_PLANETS) {
      if (other === p) continue;
      const diff = norm360(lon - planetLons[other]);
      const dv = parashariDrishtiVirupas(other, diff);
      const otherBenefic =
        other === 'Jupiter' ||
        other === 'Venus' ||
        other === 'Mercury' ||
        (other === 'Moon' && isWaxingMoon);
      drikSum += otherBenefic ? dv * 0.25 : -dv * 0.25;
    }

    const totalVirupas = sthanaTotal + digBala + kalaTotal + cheshtaBala + naisargikaBala + drikSum;
    const totalRupas = totalVirupas / 60;
    const requiredRupas = meta.requiredShadbalaRupas;
    const ishtaPhala = Math.sqrt(Math.max(0, uchcha) * Math.max(0, cheshtaBala));
    const kashtaPhala = Math.sqrt(Math.max(0, 60 - uchcha) * Math.max(0, 60 - cheshtaBala));

    shadbala[p] = {
      planet: p,
      sthanaBala: {
        uchcha: Number(uchcha.toFixed(1)),
        saptavargaja: Number(saptavargaja.toFixed(1)),
        ojhayugma: Number(ojhayugma.toFixed(1)),
        kendradi: Number(kendradi.toFixed(1)),
        drekkana: Number(drekkana.toFixed(1)),
        total: Number(sthanaTotal.toFixed(1)),
      },
      digBala: Number(digBala.toFixed(1)),
      kalaBala: {
        nathonnatha: Number(nathonnatha.toFixed(1)),
        paksha: Number(paksha.toFixed(1)),
        tribhaga: Number(tribhaga.toFixed(1)),
        abdaMasaDinaHora: Number(abdaMasaDinaHora.toFixed(1)),
        ayana: Number(ayana.toFixed(1)),
        yuddha: Number(yuddha.toFixed(1)),
        total: Number(kalaTotal.toFixed(1)),
      },
      cheshtaBala: Number(cheshtaBala.toFixed(1)),
      naisargikaBala: Number(naisargikaBala.toFixed(1)),
      drikBala: Number(drikSum.toFixed(1)),
      totalVirupas: Number(totalVirupas.toFixed(1)),
      totalRupas: Number(totalRupas.toFixed(2)),
      requiredRupas,
      ratio: Number((totalRupas / requiredRupas).toFixed(2)),
      isStrong: totalRupas >= requiredRupas,
      ishtaPhala: Number(ishtaPhala.toFixed(1)),
      kashtaPhala: Number(kashtaPhala.toFixed(1)),
    };
  }

  // Bhava Bala (for houses 1..12)
  const bhavabala: BhavaBalaEntry[] = [];
  for (let h = 1; h <= 12; h++) {
    const cuspLon = bhavaCusps[h - 1];
    const cuspSign = Math.floor(norm360(cuspLon) / 30);
    const lord = SIGNS[cuspSign].lord as SevenPlanetId;
    const bhavadhipatiBala = shadbala[lord].totalVirupas;

    // Bhava Dig Bala (based on sign type of cusp: Nara/Human signs in 1st, Quadruped in 4th, Insect/Centipede in 7th, Watery in 10th)
    // Standard approximation: 30 Virupas baseline + modality alignment (0..60)
    const naraSigns = [2, 5, 6, 10]; // Gemini, Virgo, Libra, Aquarius (and 1st half Sag)
    const quadSigns = [0, 1, 4, 8, 9];
    const waterySigns = [3, 11];
    let bhavaDigBala = 30;
    if (naraSigns.includes(cuspSign)) {
      bhavaDigBala = 60 * (1 - Math.abs(shortestAngleDiff(h * 30 - 30, 0)) / 180);
    } else if (quadSigns.includes(cuspSign)) {
      bhavaDigBala = 60 * (1 - Math.abs(shortestAngleDiff((h - 1) * 30, 90)) / 180);
    } else if (waterySigns.includes(cuspSign)) {
      bhavaDigBala = 60 * (1 - Math.abs(shortestAngleDiff((h - 1) * 30, 270)) / 180);
    } else {
      bhavaDigBala = 60 * (1 - Math.abs(shortestAngleDiff((h - 1) * 30, 180)) / 180);
    }

    // Bhava Drishti Bala: sum of aspects on cusp midpoint
    let drishti = 0;
    for (const other of SEVEN_PLANETS) {
      const diff = norm360(cuspLon - planetLons[other]);
      const dv = parashariDrishtiVirupas(other, diff);
      const isBen =
        other === 'Jupiter' ||
        other === 'Venus' ||
        other === 'Mercury' ||
        (other === 'Moon' && isWaxingMoon);
      if (other === 'Jupiter' || other === 'Mercury') {
        drishti += dv; // Full aspectual boost for Jupiter & Mercury on Bhava
      } else {
        drishti += isBen ? dv * 0.25 : -dv * 0.25;
      }
    }

    const totalVirupas = bhavadhipatiBala + bhavaDigBala + drishti;
    bhavabala.push({
      house: h,
      bhavadhipatiBala: Number(bhavadhipatiBala.toFixed(1)),
      bhavaDigBala: Number(bhavaDigBala.toFixed(1)),
      bhavaDrishtiBala: Number(drishti.toFixed(1)),
      totalVirupas: Number(totalVirupas.toFixed(1)),
      totalRupas: Number((totalVirupas / 60).toFixed(2)),
    });
  }

  return { shadbala, bhavabala };
}
