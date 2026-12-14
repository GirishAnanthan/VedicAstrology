import type { BaladiAvastha, DignityType, KundaliChart, PlanetId, SevenPlanetId, YogaMatch } from './types';
import { SIGNS } from './constants';
import { shortestAngleDiff } from './ephemeris';
import { getDignityInSign } from './vargas';

export interface EffectivePlanetProfile {
  planet: PlanetId;
  effectiveScore: number; // 0..10
  label: 'Powerhouse' | 'Strong & Supportive' | 'Balanced' | 'Tested — Builds With Effort';
  d9Dignity: DignityType;
  d10Dignity: DignityType;
  avasthaFactor: number;
  beneficInfluences: PlanetId[];
  challengingInfluences: PlanetId[];
  closeConjunctions: Array<{ partner: PlanetId; orbDeg: number }>;
  modifierNote: string;
}

const AVASTHA_FACTOR: Record<BaladiAvastha, number> = {
  Bala: 0.72,
  Kumara: 0.88,
  Yuva: 1.12,
  Vriddha: 0.78,
  Mrita: 0.65,
};

function baseDignityPts(d: DignityType): number {
  switch (d) {
    case 'Exalted': return 8.8;
    case 'Moolatrikona': return 8.2;
    case 'Own Sign': return 7.6;
    case 'Great Friend': return 6.8;
    case 'Friend': return 6.0;
    case 'Neutral': return 5.0;
    case 'Enemy': return 3.8;
    case 'Great Enemy': return 2.8;
    case 'Debilitated': return 2.2;
  }
}

export function isNaturalBenefic(chart: KundaliChart, pid: PlanetId): boolean {
  if (pid === 'Jupiter' || pid === 'Venus') return true;
  if (pid === 'Moon') {
    const diff = ((chart.planets.Moon.siderealLongitude - chart.planets.Sun.siderealLongitude + 360) % 360);
    return diff >= 45 && diff <= 315; // Shukla / strong Moon
  }
  if (pid === 'Mercury') {
    const mercSign = chart.planets.Mercury.signIndex;
    const withMalefic = (['Saturn', 'Mars', 'Rahu', 'Ketu'] as PlanetId[]).some(
      (m) => chart.planets[m].signIndex === mercSign
    );
    return !withMalefic;
  }
  return false;
}

/**
 * Computes holistic planetary strength factoring in D-1 dignity, Shadbala,
 * Baladi Avastha, D-9/D-10 confirmation, Combustion, Retrograde, Yuti & Drishti.
 */
export function computeEffectivePlanetProfile(
  chart: KundaliChart,
  pid: PlanetId
): EffectivePlanetProfile {
  const pos = chart.planets[pid];
  const d1Signs = Object.fromEntries(
    chart.planetList.map((p) => [p.id, p.signIndex])
  ) as Record<PlanetId, number>;

  const d9Sign = chart.vargas.D9.planetSigns[pid];
  const d10Sign = chart.vargas.D10.planetSigns[pid];
  const d9Dignity = getDignityInSign(pid, d9Sign, null, d1Signs).dignity;
  const d10Dignity = getDignityInSign(pid, d10Sign, null, d1Signs).dignity;

  let score = baseDignityPts(pos.dignity);

  // Shadbala calibration (for 7 classical planets)
  if (pid !== 'Rahu' && pid !== 'Ketu') {
    const sb = chart.shadbala[pid as SevenPlanetId];
    score += (sb.ratio - 1.0) * 1.4;
  }

  // Baladi Avastha multiplier around neutral 5.0 midpoint
  const avFactor = AVASTHA_FACTOR[pos.baladiAvastha] ?? 1.0;
  score = 5.0 + (score - 5.0) * avFactor;

  // D-9 Navamsha & Vargottama modifier
  if (pos.isVargottama) score += 0.85;
  if (d9Dignity === 'Exalted' || d9Dignity === 'Own Sign') score += 0.7;
  else if (d9Dignity === 'Debilitated') score -= 0.75;

  // Combustion penalty (Budhaditya exception mitigated slightly)
  if (pos.isCombust) {
    score -= pid === 'Mercury' ? 0.35 : 0.9;
  }

  // Retrograde nuance (strong inner persistence, delays quick surface rewards)
  if (pos.isRetrograde && pid !== 'Rahu' && pid !== 'Ketu') {
    score += 0.35;
  }

  // Planetary War (Graha Yuddha): winner gains radiance, loser loses directional delivery
  if (pos.planetWarWinner === pid) score += 0.65;
  if (pos.planetWarLoser) score -= 0.85;

  // Gandanta & Sandhi (cusp sensitivity) vs Pushkara Navamsha/Bhaga nourishment
  if (pos.isGandanta) score -= 0.65;
  if (pos.isPushkaraNavamsha) score += 0.55;
  if (pos.isPushkaraBhaga) score += 0.45;
  const isRashiSandhi = pos.degreeInSign < 1.0 || pos.degreeInSign > 29.0;
  if (isRashiSandhi) score -= 0.45;

  // Natal Bhinna Ashtakavarga (BAV) support in sign
  let natalBavBindus: number | null = null;
  if (pid !== 'Rahu' && pid !== 'Ketu') {
    natalBavBindus = chart.ashtakavarga.bhinna[pid as SevenPlanetId]?.[pos.signIndex] ?? null;
    if (natalBavBindus !== null) {
      if (natalBavBindus >= 5) score += 0.35;
      else if (natalBavBindus <= 2) score -= 0.35;
    }
  }

  const MEAN_DAILY_SPEED: Partial<Record<PlanetId, number>> = {
    Mars: 0.524,
    Mercury: 1.0,
    Jupiter: 0.083,
    Venus: 1.0,
    Saturn: 0.033,
  };
  const meanSpd = MEAN_DAILY_SPEED[pid];
  const isAtichari = meanSpd !== undefined && pos.speed > meanSpd * 1.35;

  // Conjunctions (same sign) & close-orb Yuti + incoming Parashari aspects
  const sameSignPartners = chart.planetList.filter(
    (other) => other.id !== pid && other.signIndex === pos.signIndex
  );
  const closeConjunctions = sameSignPartners
    .map((other) => ({
      partner: other.id,
      orbDeg: Number(Math.abs(shortestAngleDiff(pos.siderealLongitude, other.siderealLongitude)).toFixed(1)),
    }))
    .filter((c) => c.orbDeg <= 12)
    .sort((a, b) => a.orbDeg - b.orbDeg);

  const aspecting = chart.planetList
    .filter((other) => other.id !== pid && other.aspectsPlanets.includes(pid))
    .map((other) => other.id);

  const combinedInfluencers = Array.from(
    new Set<PlanetId>([...sameSignPartners.map((s) => s.id), ...aspecting])
  );

  const beneficInfluences: PlanetId[] = [];
  const challengingInfluences: PlanetId[] = [];

  for (const inf of combinedInfluencers) {
    if (isNaturalBenefic(chart, inf)) {
      beneficInfluences.push(inf);
      score += 0.55;
    } else if (['Saturn', 'Mars', 'Rahu', 'Ketu'].includes(inf)) {
      challengingInfluences.push(inf);
      score -= sameSignPartners.some((s) => s.id === inf) ? 0.55 : 0.35;
    }
  }

  // Declination Parallels (Krantisamya) gentle weighting
  const krantiHits = (chart.krantisamya ?? []).filter(
    (k) => k.planetA === pid || k.planetB === pid
  );
  for (const kh of krantiHits) {
    const partner = kh.planetA === pid ? kh.planetB : kh.planetA;
    if (isNaturalBenefic(chart, partner)) {
      score += kh.kind === 'Parallel' ? 0.3 : 0.15;
    } else if (['Saturn', 'Mars', 'Rahu', 'Ketu'].includes(partner)) {
      score -= 0.25;
    }
  }

  score = Math.max(1.0, Math.min(10.0, Number(score.toFixed(2))));

  const label: EffectivePlanetProfile['label'] =
    score >= 7.6
      ? 'Powerhouse'
      : score >= 5.8
        ? 'Strong & Supportive'
        : score >= 4.2
          ? 'Balanced'
          : 'Tested — Builds With Effort';

  const notes: string[] = [];
  if (pos.isVargottama) {
    notes.push(`Vargottama (same sign in D-1 and D-9), giving deep lasting consistency`);
  } else if (
    (d9Dignity === 'Exalted' || d9Dignity === 'Own Sign') &&
    baseDignityPts(pos.dignity) <= 5
  ) {
    notes.push(`gains major hidden strength in Navamsha (${d9Dignity} in D-9)`);
  } else if (d9Dignity === 'Debilitated' && baseDignityPts(pos.dignity) >= 6) {
    notes.push(`holds modest Navamsha caution (Debilitated in D-9), so avoid overconfidence`);
  }

  if (pos.isCombust) {
    notes.push(`combust near Sun (${pos.combustOrb} deg orb) — works best behind the scenes rather than forcing ego`);
  }
  if (pos.isRetrograde && pid !== 'Rahu' && pid !== 'Ketu') {
    notes.push(`retrograde (Vakri) — brings deep second thoughts, unconventional mastery, and rewarding second attempts`);
  }
  if (closeConjunctions.length > 0) {
    const top = closeConjunctions[0];
    notes.push(`closely conjunct ${top.partner} (${top.orbDeg} deg orb), blending their themes together`);
  }
  if (beneficInfluences.length > 0) {
    notes.push(`protected by benefic influence of ${beneficInfluences.join(' & ')}`);
  } else if (challengingInfluences.length > 0) {
    notes.push(`tested by ${challengingInfluences.join(' & ')}, building resilience over time`);
  }
  if (pos.baladiAvastha === 'Yuva') {
    notes.push(`in Yuva (Youthful) Avastha for full energetic delivery`);
  } else if (pos.baladiAvastha === 'Mrita' || pos.baladiAvastha === 'Bala') {
    notes.push(`in ${pos.baladiAvastha} Avastha, delivering gentler results needing patience`);
  }
  if (pos.houseBhavaChalit !== pos.houseWholeSign) {
    notes.push(`shifts into House ${pos.houseBhavaChalit} in Bhava Chalit (cusp-borderline placement, blending House ${pos.houseWholeSign} and House ${pos.houseBhavaChalit} affairs)`);
  }
  if (pos.planetWarWinner === pid) {
    notes.push(`wins Graha Yuddha (Planetary War), amplifying bright initiative`);
  } else if (pos.planetWarLoser) {
    notes.push(`yields in Graha Yuddha to ${pos.planetWarLoser}, requiring patient diplomacy`);
  }
  if (pos.isGandanta) {
    notes.push(`placed in Gandanta water-fire junction — calls for calm transitions and emotional steadiness`);
  } else if (isRashiSandhi) {
    notes.push(`near sign boundary (${pos.degreeInSign.toFixed(1)}°), giving transitional results`);
  }
  if (pos.isPushkaraNavamsha || pos.isPushkaraBhaga) {
    notes.push(`blessed in Pushkara zone, bringing quiet protection and restorative luck`);
  }
  if (isAtichari) {
    notes.push(`Atichari (fast-moving) — accelerates decisions and early-stage outcomes`);
  }
  if (natalBavBindus !== null && natalBavBindus >= 5) {
    notes.push(`strong Bhinna Ashtakavarga (${natalBavBindus}/8 bindus in sign)`);
  }

  return {
    planet: pid,
    effectiveScore: score,
    label,
    d9Dignity,
    d10Dignity,
    avasthaFactor: avFactor,
    beneficInfluences,
    challengingInfluences,
    closeConjunctions,
    modifierNote: notes.length > 0 ? `${notes.join('; ')}.` : 'Delivers steady, balanced classical results.',
  };
}

/**
 * Evaluates incoming Drishti (aspects), Yuti (conjunctions), and Subha/Papa Kartari
 * (flanking houses) for any natal Bhava (1..12).
 */
export function synthesizeHouseAspectAndYuti(
  chart: KundaliChart,
  house: number
): { netDelta: number; modifierSummary: string } {
  const bhava = chart.bhavas[house - 1];
  const prevHouse = chart.bhavas[(house + 10) % 12]; // house - 1
  const nextHouse = chart.bhavas[house % 12]; // house + 1

  let delta = 0;
  const parts: string[] = [];

  const aspBen = bhava.aspectingPlanets.filter((p) => isNaturalBenefic(chart, p));
  const aspMal = bhava.aspectingPlanets.filter((p) => !isNaturalBenefic(chart, p) && p !== 'Sun');

  if (aspBen.length > 0) {
    delta += aspBen.length * 0.65;
    parts.push(`Blessed by supportive aspects from ${aspBen.join(' and ')}`);
  }
  if (aspMal.length > 0) {
    delta -= aspMal.length * 0.4;
    parts.push(`Faced with testing aspect pressure from ${aspMal.join(' and ')} (rewards structure)`);
  }

  // Shubha vs Papa Kartari check (both adjacent houses occupied solely by benefics vs malefics)
  if (prevHouse.occupants.length > 0 && nextHouse.occupants.length > 0) {
    const prevBen = prevHouse.occupants.every((p) => isNaturalBenefic(chart, p));
    const nextBen = nextHouse.occupants.every((p) => isNaturalBenefic(chart, p));
    const prevMal = prevHouse.occupants.every((p) => ['Saturn', 'Mars', 'Rahu', 'Ketu'].includes(p));
    const nextMal = nextHouse.occupants.every((p) => ['Saturn', 'Mars', 'Rahu', 'Ketu'].includes(p));
    if (prevBen && nextBen) {
      delta += 0.8;
      parts.push('Surrounded by Subha Kartari (helpful planets on both sides cushion outcomes)');
    } else if (prevMal && nextMal) {
      delta -= 0.7;
      parts.push('Under Papa Kartari (demanding planets flank both sides, advising careful pacing)');
    }
  }

  // Mutual close conjunctions inside this house
  if (bhava.occupants.length >= 2) {
    parts.push(`Shared house synergy (${bhava.occupants.join(' + ')}) merges multiple life themes here`);
  }

  // Bhava Chalit divergence check for occupants shifting out of this Rashi house
  const shiftedOut = bhava.occupants.filter((p) => chart.planets[p].houseBhavaChalit !== house);
  if (shiftedOut.length > 0) {
    const details = shiftedOut.map((p) => `${p}->H${chart.planets[p].houseBhavaChalit}`).join(', ');
    parts.push(`Bhava Chalit cusp note: ${details} overlaps an adjacent house`);
  }

  return {
    netDelta: Number(delta.toFixed(2)),
    modifierSummary: parts.join('. ') + (parts.length > 0 ? '.' : ''),
  };
}

/**
 * Classical Phaladeepika Gochar Vedha obstruction map:
 * Favorable Moon-house -> Vedha Moon-house that blocks/tempers transit benefits.
 */
const GOCHAR_VEDHA_MAP: Record<SevenPlanetId, Record<number, number>> = {
  Sun: { 3: 9, 6: 12, 10: 4, 11: 5 },
  Moon: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  Mars: { 3: 12, 6: 9, 11: 5 },
  Mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 7, 11: 12 },
  Jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Venus: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  Saturn: { 3: 12, 6: 9, 11: 5 },
};

/**
 * Checks whether a planet's favorable Gochar from Moon suffers classical Vedha obstruction
 * by another simultaneously transiting planet, respecting Sun<->Saturn and Moon<->Mercury exceptions.
 */
export function checkGocharVedha(
  planet: SevenPlanetId,
  houseFromMoon: number,
  allTransitHousesFromMoon: Array<{ planet: PlanetId; houseFromMoon: number }>
): PlanetId | null {
  const vedhaHouse = GOCHAR_VEDHA_MAP[planet]?.[houseFromMoon];
  if (!vedhaHouse) return null;

  for (const other of allTransitHousesFromMoon) {
    if (other.planet === planet) continue;
    if (other.houseFromMoon !== vedhaHouse) continue;
    // Classical reciprocal Vedha exceptions: Sun <-> Saturn, Moon <-> Mercury do not cause mutual Vedha
    if ((planet === 'Sun' && other.planet === 'Saturn') || (planet === 'Saturn' && other.planet === 'Sun')) {
      continue;
    }
    if ((planet === 'Moon' && other.planet === 'Mercury') || (planet === 'Mercury' && other.planet === 'Moon')) {
      continue;
    }
    return other.planet;
  }
  return null;
}

export const KAKSHYA_ORDER = [
  'Saturn',
  'Jupiter',
  'Mars',
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
  'Ascendant',
] as const;

/**
 * Evaluates Ashtakavarga Kakshya (eight 3°45' orbital slices per 30° sign) + planet BAV bindus.
 */
export function computeTransitKakshya(
  chart: KundaliChart,
  planet: SevenPlanetId,
  siderealLon: number
): { kakshyaLord: string; sliceIndex: number; hasBindu: boolean; bavBindus: number } {
  const norm = ((siderealLon % 360) + 360) % 360;
  const signIndex = Math.floor(norm / 30) % 12;
  const degInSign = norm % 30;
  const sliceIndex = Math.min(7, Math.floor(degInSign / 3.75));
  const kakshyaLord = KAKSHYA_ORDER[sliceIndex];
  const hasBindu = chart.ashtakavarga.bhinnaMatrices[planet]?.[kakshyaLord]?.[signIndex] === 1;
  const bavBindus = chart.ashtakavarga.bhinna[planet]?.[signIndex] ?? 4;
  return { kakshyaLord, sliceIndex, hasBindu, bavBindus };
}

/**
 * Returns classical benefic Yogas activated when the specified planet(s) run their Dasha.
 */
export function getActiveYogasForPlanets(chart: KundaliChart, planets: PlanetId[]): YogaMatch[] {
  const set = new Set(planets);
  return chart.yogas.filter(
    (y) =>
      (y.polarity === 'Benefic' || y.polarity === 'Cancelled') &&
      y.planets.some((p) => set.has(p))
  );
}

/**
 * Checks K.N. Rao Double-Transit activation: houses influenced simultaneously by
 * BOTH Jupiter (1/5/7/9 from transit sign) and Saturn (1/3/7/10 from transit sign).
 */
export function computeDoubleTransitHouses(
  lagnaSignIndex: number,
  jupiterSignIndex: number,
  saturnSignIndex: number
): number[] {
  const jupSigns = new Set([0, 4, 6, 8].map((off) => (jupiterSignIndex + off) % 12));
  const satSigns = new Set([0, 2, 6, 9].map((off) => (saturnSignIndex + off) % 12));
  const activatedHouses: number[] = [];
  for (let h = 1; h <= 12; h++) {
    const s = (lagnaSignIndex + h - 1) % 12;
    if (jupSigns.has(s) && satSigns.has(s)) {
      activatedHouses.push(h);
    }
  }
  return activatedHouses;
}

export function getDashaYoginiPlainSummary(chart: KundaliChart): string {
  const cur = chart.yoginiDashas.find((y) => y.isCurrent) ?? chart.yoginiDashas[0];
  if (!cur) return '';
  return `Active Yogini (${cur.yogini} · ${cur.planet}) adds ${SIGNS[chart.planets[cur.planet].signIndex].name} momentum.`;
}
