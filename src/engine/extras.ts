import type { BirthInput, KundaliChart, PlanetId } from './types';
import { buildKundaliChart } from './chartBuilder';
import { computeKPAnalysis } from './kp';
import { PLANET_META, SIGNS } from './constants';

export interface LalKitabRin {
  name: string;
  triggered: boolean;
  reason: string;
  remedy: string;
}

export interface LalKitabReport {
  pakkaGharMatches: Array<{ planet: PlanetId; house: number; note: string }>;
  rins: LalKitabRin[];
  sleepingPlanets: PlanetId[];
  remedies: string[];
}

export interface NumerologyReport {
  mulank: number; // 1..9 (Birth day reduced)
  mulankPlanet: PlanetId;
  bhagyank: number; // 1..9 (Full DOB reduced)
  bhagyankPlanet: PlanetId;
  nameNumber: number; // Chaldean 1..9
  namePlanet: PlanetId;
  loShuGrid: number[][]; // 3x3 [[4,9,2],[3,5,7],[8,1,6]] counts
  loShuCounts: Record<number, number>;
  missingNumbers: number[];
  repeatedNumbers: number[];
  harmonySummary: string;
}

export interface BTRCandidate {
  offsetMinutes: number; // -30..+30
  rectifiedTime: string;
  lagnaSign: string;
  navamshaSign: string;
  score: number;
  reasons: string[];
}

// Lal Kitab Pakka Ghar (Permanent House of each planet)
const PAKKA_GHAR: Record<PlanetId, number> = {
  Sun: 1,
  Jupiter: 2,
  Mars: 3,
  Moon: 4,
  Mercury: 7,
  Venus: 7,
  Saturn: 8,
  Rahu: 12,
  Ketu: 6,
};

export function computeLalKitab(chart: KundaliChart): LalKitabReport {
  const pakkaGharMatches: LalKitabReport['pakkaGharMatches'] = [];
  for (const p of chart.planetList) {
    if (p.houseWholeSign === PAKKA_GHAR[p.id]) {
      pakkaGharMatches.push({
        planet: p.id,
        house: p.houseWholeSign,
        note: `${p.id} sits in its permanent Lal Kitab home (House ${p.houseWholeSign}), giving strong grounded results.`,
      });
    }
  }

  // Lal Kitab Karmic Debts (Rins)
  const h = (pid: PlanetId) => chart.planets[pid].houseWholeSign;
  const inHouses = (hs: number[]) =>
    chart.planetList.filter((p) => hs.includes(p.houseWholeSign)).map((p) => p.id);

  const rins: LalKitabRin[] = [
    {
      name: 'Pitru Rin (Ancestral / Forefather Debt)',
      triggered: [2, 5, 9, 12].some((hx) => h('Venus') === hx || h('Mercury') === hx || h('Rahu') === hx) &&
        (h('Jupiter') === 6 || h('Jupiter') === 8 || h('Jupiter') === 12),
      reason: 'Indicates unfulfilled ancestral obligations or friction around lineage values.',
      remedy: 'Contribute quietly toward temple/community upkeep and honor elders or mentors regularly.',
    },
    {
      name: 'Matru Rin (Maternal Debt)',
      triggered: h('Ketu') === 4 || h('Moon') === 8 || h('Moon') === 12,
      reason: 'Ketu in the 4th or Moon in 8th/12th highlights emotional obligations toward mother or homeland.',
      remedy: 'Keep silver/water clean at home, care for your mother, and avoid neglecting emotional rest.',
    },
    {
      name: 'Stri Rin (Spouse / Partnership Debt)',
      triggered: [2, 7].includes(h('Sun')) || [2, 7].includes(h('Moon')) || h('Venus') === 6,
      reason: 'Highlights lessons around mutual respect, fairness, and tenderness in close relationships.',
      remedy: 'Practice consistent kindness and transparency with your spouse or partner; respect women in the family.',
    },
    {
      name: 'Swa-Rin (Self / Ego Debt)',
      triggered: h('Sun') === 5 || h('Mars') === 5 || h('Saturn') === 5,
      reason: 'Asks for humility and steady ethical integrity in creative or leadership roles.',
      remedy: 'Keep promises strictly, avoid boasting, and donate warm food or jaggery periodically.',
    },
  ];

  // Sleeping Planets: planets whose natural house (1..12) has no aspect/planet activation in Lal Kitab
  const occupied = new Set(chart.planetList.map((p) => p.houseWholeSign));
  const sleepingPlanets = chart.planetList
    .filter((p) => !occupied.has(PAKKA_GHAR[p.id]) && p.houseWholeSign !== PAKKA_GHAR[p.id])
    .slice(0, 3)
    .map((p) => p.id);

  const remedies = [
    'Keep a clean copper coin or small silver piece in your wallet/pocket for steady grounding.',
    'Offer water to the rising Sun and feed birds or stray animals regularly without expecting praise.',
    ...rins.filter((r) => r.triggered).map((r) => r.remedy),
  ];

  void inHouses;
  return { pakkaGharMatches, rins, sleepingPlanets, remedies };
}

function reduceSingle(n: number): number {
  let x = Math.abs(Math.floor(n));
  while (x > 9) {
    x = String(x)
      .split('')
      .reduce((a, b) => a + Number(b), 0);
  }
  return x === 0 ? 9 : x;
}

const NUM_TO_PLANET: Record<number, PlanetId> = {
  1: 'Sun',
  2: 'Moon',
  3: 'Jupiter',
  4: 'Rahu',
  5: 'Mercury',
  6: 'Venus',
  7: 'Ketu',
  8: 'Saturn',
  9: 'Mars',
};

const CHALDEAN_MAP: Record<string, number> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

export function computeVedicNumerology(name: string, dateStr: string): NumerologyReport {
  const [y, m, d] = dateStr.split('-').map(Number);
  const mulank = reduceSingle(d || 1);
  const fullDigits = `${y || 2000}${m || 1}${d || 1}`.split('').map(Number);
  const bhagyank = reduceSingle(fullDigits.reduce((a, b) => a + b, 0));

  const cleanLetters = name.toUpperCase().replace(/[^A-Z]/g, '');
  const chaldeanSum = cleanLetters
    .split('')
    .reduce((acc, ch) => acc + (CHALDEAN_MAP[ch] || 0), 0);
  const nameNumber = chaldeanSum > 0 ? reduceSingle(chaldeanSum) : mulank;

  const loShuCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (const dig of fullDigits) {
    if (dig >= 1 && dig <= 9) loShuCounts[dig] += 1;
  }
  loShuCounts[mulank] = Math.max(loShuCounts[mulank], 1);
  loShuCounts[bhagyank] = Math.max(loShuCounts[bhagyank], 1);

  const loShuGrid = [
    [loShuCounts[4], loShuCounts[9], loShuCounts[2]],
    [loShuCounts[3], loShuCounts[5], loShuCounts[7]],
    [loShuCounts[8], loShuCounts[1], loShuCounts[6]],
  ];

  const missingNumbers = Object.entries(loShuCounts)
    .filter(([, cnt]) => cnt === 0)
    .map(([k]) => Number(k));
  const repeatedNumbers = Object.entries(loShuCounts)
    .filter(([, cnt]) => cnt >= 2)
    .map(([k]) => Number(k));

  const mulankPlanet = NUM_TO_PLANET[mulank];
  const bhagyankPlanet = NUM_TO_PLANET[bhagyank];
  const namePlanet = NUM_TO_PLANET[nameNumber];

  const harmonySummary =
    `Your Birth Number (Mulank) is ${mulank} (${mulankPlanet}), shaping your everyday personality, while your Destiny Number (Bhagyank) is ${bhagyank} (${bhagyankPlanet}), steering your long-term path. ` +
    `Your name vibrates to ${nameNumber} (${namePlanet}). ` +
    `${missingNumbers.length > 0 ? `Missing Lo Shu numbers [${missingNumbers.join(', ')}] show skills you develop consciously over time.` : 'All 9 Lo Shu energies are active in your date grid!'}`;

  return {
    mulank,
    mulankPlanet,
    bhagyank,
    bhagyankPlanet,
    nameNumber,
    namePlanet,
    loShuGrid,
    loShuCounts,
    missingNumbers,
    repeatedNumbers,
    harmonySummary,
  };
}

/**
 * Birth Time Rectification (BTR): tests +/- 30 min around stated birth time against past event dates.
 */
export function rectifyBirthTime(
  baseInput: BirthInput,
  events: Array<{ date: string; category: 'career' | 'marriage' | 'relocation' | 'education' }>
): BTRCandidate[] {
  const [hh, mm, ss = 0] = baseInput.time.split(':').map(Number);
  const baseTotalSec = hh * 3600 + mm * 60 + ss;
  const pad = (n: number) => String(n).padStart(2, '0');

  const EVENT_HOUSES: Record<string, number[]> = {
    career: [10, 6, 2, 11],
    marriage: [7, 2, 11],
    relocation: [12, 9, 3, 4],
    education: [4, 5, 9],
  };

  const candidates: BTRCandidate[] = [];

  for (let deltaMin = -30; deltaMin <= 30; deltaMin += 2) {
    let sec = baseTotalSec + deltaMin * 60;
    let dayShift = 0;
    if (sec < 0) {
      sec += 86400;
      dayShift = -1;
    } else if (sec >= 86400) {
      sec -= 86400;
      dayShift = 1;
    }
    const nh = Math.floor(sec / 3600);
    const nm = Math.floor((sec % 3600) / 60);
    const ns = sec % 60;
    const timeStr = `${pad(nh)}:${pad(nm)}:${pad(ns)}`;

    let dateStr = baseInput.date;
    if (dayShift !== 0) {
      const [y, m, d] = baseInput.date.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d + dayShift));
      dateStr = dt.toISOString().slice(0, 10);
    }

    const candInput: BirthInput = { ...baseInput, date: dateStr, time: timeStr };
    const candChart = buildKundaliChart(candInput);
    const kp = computeKPAnalysis(candChart);

    let score = 48 - Math.abs(deltaMin) * 0.18;
    const reasons: string[] = [];

    for (const ev of events) {
      if (!ev.date) continue;
      const evMs = new Date(`${ev.date}T12:00:00Z`).getTime();
      if (Number.isNaN(evMs)) continue;

      const targetHouses = EVENT_HOUSES[ev.category] || [1, 10];
      const md = candChart.vimshottariDashas.find(
        (d) => evMs >= d.startDate.getTime() && evMs < d.endDate.getTime()
      );
      const ad = md?.children?.find(
        (d) => evMs >= d.startDate.getTime() && evMs < d.endDate.getTime()
      );
      const pd = ad?.children?.find(
        (d) => evMs >= d.startDate.getTime() && evMs < d.endDate.getTime()
      );

      if (ad) {
        const adPos = candChart.planets[ad.planet];
        if (
          targetHouses.includes(adPos.houseWholeSign) ||
          adPos.housesRuled.some((hx) => targetHouses.includes(hx))
        ) {
          score += 15;
          reasons.push(`${ev.category} (${ev.date}): ${ad.planet} AD activates H${targetHouses[0]}`);
        }
        const kpSigs = kp.planetSignificators.find((p) => p.planet === ad.planet)?.allSignifiedHouses ?? [];
        if (targetHouses.some((th) => kpSigs.includes(th))) {
          score += 10;
        }
      }

      if (pd) {
        const pdSigs = kp.planetSignificators.find((p) => p.planet === pd.planet)?.allSignifiedHouses ?? [];
        if (targetHouses.some((th) => pdSigs.includes(th))) {
          score += 7;
        }
      }

      // Check KP Primary Cusp Sub-Lord & Star-Lord promise
      const csl = kp.cusps[targetHouses[0] - 1].subLord;
      const cslSigs = kp.planetSignificators.find((p) => p.planet === csl)?.allSignifiedHouses ?? [];
      if (targetHouses.some((th) => cslSigs.includes(th))) {
        score += 10;
        reasons.push(`KP Cusp ${targetHouses[0]} Sub-Lord (${csl}) confirms ${ev.category}`);
      }
      if (kp.rulingPlanets.uniqueStrongRPs.includes(csl)) {
        score += 4;
      }
    }

    candidates.push({
      offsetMinutes: deltaMin,
      rectifiedTime: timeStr,
      lagnaSign: candChart.ascendant.signName,
      navamshaSign: SIGNS[candChart.vargas.D9.ascendantSignIndex].name,
      score: Number(Math.min(99, score).toFixed(1)),
      reasons: reasons.length > 0 ? reasons.slice(0, 3) : [`Lagna ${candChart.ascendant.signName}, D-9 ${SIGNS[candChart.vargas.D9.ascendantSignIndex].name}`],
    });
  }

  void PLANET_META;
  return candidates.sort((a, b) => b.score - a.score).slice(0, 5);
}
