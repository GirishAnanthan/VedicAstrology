import type { AshtakavargaData, SevenPlanetId } from './types';
import { SEVEN_PLANETS } from './constants';

type Contributor = SevenPlanetId | 'Ascendant';

// Classical BPHS Ashtakavarga Bindu positions (1-based houses from contributor)
const BAV_RULES: Record<SevenPlanetId, Record<Contributor, number[]>> = {
  Sun: {
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],
    Moon: [3, 6, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [3, 5, 6, 9, 10, 11, 12],
    Jupiter: [5, 6, 9, 11],
    Venus: [6, 7, 12],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Ascendant: [3, 4, 6, 10, 11, 12],
  },
  Moon: {
    Sun: [3, 6, 7, 8, 10, 11],
    Moon: [1, 3, 6, 7, 10, 11],
    Mars: [2, 3, 5, 6, 9, 10, 11],
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    Jupiter: [1, 4, 7, 8, 10, 11, 12],
    Venus: [3, 4, 5, 7, 9, 10, 11],
    Saturn: [3, 5, 6, 11],
    Ascendant: [3, 6, 10, 11],
  },
  Mars: {
    Sun: [3, 5, 6, 10, 11],
    Moon: [3, 6, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [3, 5, 6, 11],
    Jupiter: [6, 10, 11, 12],
    Venus: [6, 8, 11, 12],
    Saturn: [1, 4, 7, 8, 9, 10, 11],
    Ascendant: [1, 3, 6, 10, 11],
  },
  Mercury: {
    Sun: [5, 6, 9, 11, 12],
    Moon: [2, 4, 6, 8, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    Jupiter: [6, 8, 11, 12],
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Ascendant: [1, 2, 4, 6, 8, 10, 11],
  },
  Jupiter: {
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Moon: [2, 5, 7, 9, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venus: [2, 5, 6, 9, 10, 11],
    Saturn: [3, 5, 6, 12],
    Ascendant: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Venus: {
    Sun: [8, 11, 12],
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mars: [3, 5, 6, 9, 11, 12],
    Mercury: [3, 5, 6, 9, 11],
    Jupiter: [5, 8, 9, 10, 11],
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Saturn: [3, 4, 5, 8, 9, 10, 11],
    Ascendant: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Saturn: {
    Sun: [1, 2, 4, 7, 8, 10, 11],
    Moon: [3, 6, 11],
    Mars: [3, 5, 6, 10, 11, 12],
    Mercury: [6, 8, 9, 10, 11, 12],
    Jupiter: [5, 6, 11, 12],
    Venus: [6, 11, 12],
    Saturn: [3, 5, 6, 11],
    Ascendant: [1, 3, 4, 6, 10, 11],
  },
};

function trikonaReduction(arr: number[]): number[] {
  const out = [...arr];
  for (let start = 0; start < 4; start++) {
    const indices = [start, start + 4, start + 8];
    const minVal = Math.min(out[indices[0]], out[indices[1]], out[indices[2]]);
    for (const idx of indices) {
      out[idx] -= minVal;
    }
  }
  return out;
}

function ekadhipatyaReduction(
  trikonaArr: number[],
  occupiedSigns: Set<number>
): number[] {
  const out = [...trikonaArr];
  // Dual-lord sign pairs: Mars(0,7), Mercury(2,5), Jupiter(8,11), Venus(1,6), Saturn(9,10)
  const pairs: Array<[number, number]> = [
    [0, 7],
    [2, 5],
    [8, 11],
    [1, 6],
    [9, 10],
  ];
  for (const [s1, s2] of pairs) {
    const o1 = occupiedSigns.has(s1);
    const o2 = occupiedSigns.has(s2);
    if (o1 && o2) continue; // both occupied: no reduction
    if (out[s1] === 0 || out[s2] === 0) continue;
    if (!o1 && !o2) {
      // neither occupied
      if (out[s1] === out[s2]) {
        out[s1] = 0;
        out[s2] = 0;
      } else {
        const minV = Math.min(out[s1], out[s2]);
        out[s1] = minV;
        out[s2] = minV;
      }
    } else if (o1 && !o2) {
      // s1 occupied, s2 empty
      if (out[s2] <= out[s1]) out[s2] = 0;
      else out[s2] = out[s1];
    } else if (!o1 && o2) {
      if (out[s1] <= out[s2]) out[s1] = 0;
      else out[s1] = out[s2];
    }
  }
  return out;
}

export function computeAshtakavarga(
  ascSign: number,
  planetSigns: Record<SevenPlanetId, number>
): AshtakavargaData {
  const contributors: Record<Contributor, number> = {
    ...planetSigns,
    Ascendant: ascSign,
  };

  const bhinna = {} as Record<SevenPlanetId, number[]>;
  const bhinnaMatrices = {} as Record<SevenPlanetId, Record<Contributor, number[]>>;
  const sarva = new Array<number>(12).fill(0);
  const trikonaReduced = {} as Record<SevenPlanetId, number[]>;
  const ekadhipatyaReduced = {} as Record<SevenPlanetId, number[]>;

  const occupied = new Set<number>(Object.values(planetSigns));

  for (const target of SEVEN_PLANETS) {
    const totals = new Array<number>(12).fill(0);
    const matrix = {} as Record<Contributor, number[]>;
    const rules = BAV_RULES[target];

    (Object.keys(rules) as Contributor[]).forEach((contrib) => {
      const row = new Array<number>(12).fill(0);
      const baseSign = contributors[contrib];
      for (const relHouse of rules[contrib]) {
        const signIdx = (baseSign + relHouse - 1) % 12;
        row[signIdx] = 1;
        totals[signIdx] += 1;
      }
      matrix[contrib] = row;
    });

    bhinna[target] = totals;
    bhinnaMatrices[target] = matrix;
    for (let s = 0; s < 12; s++) {
      sarva[s] += totals[s];
    }
    const tri = trikonaReduction(totals);
    trikonaReduced[target] = tri;
    ekadhipatyaReduced[target] = ekadhipatyaReduction(tri, occupied);
  }

  return {
    bhinna,
    bhinnaMatrices,
    sarva,
    trikonaReduced,
    ekadhipatyaReduced,
  };
}
