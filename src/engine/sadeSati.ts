import * as Astronomy from 'astronomy-engine';
import type { AyanamshaType, KundaliChart } from './types';
import { SIGNS } from './constants';
import { birthInputToUTCDate, getAyanamsha, norm360 } from './ephemeris';
import { formatDateDMY } from '../utils/dateFormat';

export type SadeSatiPhaseKind =
  | 'Sade Sati — Rising (12th)'
  | 'Sade Sati — Peak (1st)'
  | 'Sade Sati — Setting (2nd)'
  | 'Small Panoti (4th Dhaiya)'
  | 'Ashtama Shani (8th Dhaiya)';

export interface SadeSatiSpan {
  type: SadeSatiPhaseKind;
  category: 'Sade Sati' | 'Dhaiya (Small Panoti)';
  status: 'Past' | 'Current' | 'Upcoming';
  startDate: string; // YYYY-MM-DD (format with formatDateDMY in UI)
  endDate: string;   // YYYY-MM-DD
  saturnSign: string;
  saturnSignIndex: number;
  houseFromMoon: number;
  bavBindus: number;
  intensity: 'Mild / Supportive' | 'Moderate' | 'Intense / Discipline';
  plainGuidance: string;
}

export interface SadeSatiTimelineReport {
  birthMoonSign: string;
  currentlyInSadeSati: boolean;
  currentlyInDhaiya: boolean;
  activeSpan: SadeSatiSpan | null;
  nextMajorStart: string | null;
  spans: SadeSatiSpan[];
  remedies: string[];
}

const TARGET_HOUSES = new Set([12, 1, 2, 4, 8]);

function getSaturnTransitSign(
  utcMs: number,
  ayaType: AyanamshaType
): number {
  const t = Astronomy.MakeTime(new Date(utcMs));
  const vec = Astronomy.GeoVector(Astronomy.Body.Saturn, t, true);
  const ecl = Astronomy.Ecliptic(vec);
  const aya = getAyanamsha(t, ayaType).value;
  return Math.floor(norm360(ecl.elon - aya) / 30);
}

function toIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function classifyPhase(houseFromMoon: number): {
  type: SadeSatiPhaseKind;
  category: SadeSatiSpan['category'];
  guidance: string;
} {
  switch (houseFromMoon) {
    case 12:
      return {
        type: 'Sade Sati — Rising (12th)',
        category: 'Sade Sati',
        guidance:
          'First 2.5-year phase: nudges you to declutter commitments, tighten budgets, protect sleep, and lay quieter long-term foundations.',
      };
    case 1:
      return {
        type: 'Sade Sati — Peak (1st)',
        category: 'Sade Sati',
        guidance:
          'Peak 2.5-year phase directly over natal Moon: tests emotional patience and invites mature personal responsibility — rewards steady discipline.',
      };
    case 2:
      return {
        type: 'Sade Sati — Setting (2nd)',
        category: 'Sade Sati',
        guidance:
          'Closing 2.5-year phase: shifts focus to family duty, savings stabilization, and harvesting the lessons of the previous 5 years.',
      };
    case 4:
      return {
        type: 'Small Panoti (4th Dhaiya)',
        category: 'Dhaiya (Small Panoti)',
        guidance:
          '2.5-year domestic/foundation review: may bring home repairs, relocation, or extra duties around family — pace yourself calmly.',
      };
    default:
      return {
        type: 'Ashtama Shani (8th Dhaiya)',
        category: 'Dhaiya (Small Panoti)',
        guidance:
          '2.5-year transformation window (8th from Moon): avoid impulsive financial risks, guard energy & health, and stick to proven plans.',
      };
  }
}

/**
 * Computes Saturn's multi-decade Sade Sati (H12/1/2 from Moon) and Small Panoti / Dhaiya (H4/8)
 * ingress calendar across 90 years from birth using real VSOP87 Saturn ephemeris + binary boundary refinement.
 */
export function computeSadeSatiTimeline(
  chart: KundaliChart,
  asOfDate: Date = new Date(),
  yearsSpan = 90
): SadeSatiTimelineReport {
  const moonSignIdx = chart.planets.Moon.signIndex;
  const ayaType = chart.input.ayanamsha ?? 'lahiri';
  const birthMs = birthInputToUTCDate(chart.input).getTime();
  const endHorizonMs = birthMs + yearsSpan * 365.2425 * 86400000;
  const stepMs = 20 * 86400000;

  interface RawSeg {
    startMs: number;
    endMs: number;
    signIdx: number;
    houseFromMoon: number;
  }

  const rawSegments: RawSeg[] = [];
  let prevMs = birthMs;
  let prevSign = getSaturnTransitSign(prevMs, ayaType);
  let activeSegStart = prevMs;

  const findExactTransition = (tLow: number, tHigh: number, targetSign: number): number => {
    let lo = tLow;
    let hi = tHigh;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) / 2;
      if (getSaturnTransitSign(mid, ayaType) === targetSign) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    return Math.round((lo + hi) / 2);
  };

  for (let tMs = birthMs + stepMs; tMs <= endHorizonMs; tMs += stepMs) {
    const sIdx = getSaturnTransitSign(tMs, ayaType);
    if (sIdx !== prevSign) {
      const exactMs = findExactTransition(prevMs, tMs, sIdx);
      const hFromMoon = ((prevSign - moonSignIdx + 12) % 12) + 1;
      if (TARGET_HOUSES.has(hFromMoon)) {
        rawSegments.push({
          startMs: activeSegStart,
          endMs: exactMs,
          signIdx: prevSign,
          houseFromMoon: hFromMoon,
        });
      }
      prevSign = sIdx;
      activeSegStart = exactMs;
    }
    prevMs = tMs;
  }

  const lastHouse = ((prevSign - moonSignIdx + 12) % 12) + 1;
  if (TARGET_HOUSES.has(lastHouse)) {
    rawSegments.push({
      startMs: activeSegStart,
      endMs: endHorizonMs,
      signIdx: prevSign,
      houseFromMoon: lastHouse,
    });
  }

  // Merge brief retrograde cusp dips (< 180 days gap for the same houseFromMoon)
  const merged: RawSeg[] = [];
  for (const seg of rawSegments) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.houseFromMoon === seg.houseFromMoon &&
      seg.startMs - prev.endMs < 180 * 86400000
    ) {
      prev.endMs = seg.endMs;
    } else {
      merged.push({ ...seg });
    }
  }

  const nowIso = asOfDate.toISOString().slice(0, 10);
  const satNat = chart.planets.Saturn.functionalNature;
  const satBavBySign = chart.ashtakavarga.bhinna.Saturn;

  const spans: SadeSatiSpan[] = merged
    .filter((s) => s.endMs - s.startMs >= 30 * 86400000)
    .map((seg) => {
      const startDate = toIsoDate(seg.startMs);
      const endDate = toIsoDate(seg.endMs);
      const status: SadeSatiSpan['status'] =
        nowIso < startDate ? 'Upcoming' : nowIso <= endDate ? 'Current' : 'Past';
      const bav = satBavBySign[seg.signIdx] ?? 3;
      const meta = classifyPhase(seg.houseFromMoon);
      const satBen = satNat === 'Yogakaraka' || satNat === 'Benefic';

      let intensity: SadeSatiSpan['intensity'] = 'Moderate';
      if (satBen && bav >= 4) {
        intensity = 'Mild / Supportive';
      } else if (bav <= 2 || (!satBen && [1, 8].includes(seg.houseFromMoon))) {
        intensity = 'Intense / Discipline';
      }

      const bavSuffix =
        bav >= 4
          ? ` Saturn holds ${bav}/8 natal Ashtakavarga points here, softening strain and rewarding hard work.`
          : ` Saturn holds ${bav}/8 Ashtakavarga points here — keep commitments realistic and disciplined.`;

      return {
        type: meta.type,
        category: meta.category,
        status,
        startDate,
        endDate,
        saturnSign: SIGNS[seg.signIdx].name,
        saturnSignIndex: seg.signIdx,
        houseFromMoon: seg.houseFromMoon,
        bavBindus: bav,
        intensity,
        plainGuidance: meta.guidance + bavSuffix,
      };
    });

  const activeSpan = spans.find((s) => s.status === 'Current') ?? null;
  const nextUpcoming = spans.find((s) => s.status === 'Upcoming') ?? null;

  return {
    birthMoonSign: SIGNS[moonSignIdx].name,
    currentlyInSadeSati: Boolean(activeSpan && activeSpan.category === 'Sade Sati'),
    currentlyInDhaiya: Boolean(activeSpan && activeSpan.category === 'Dhaiya (Small Panoti)'),
    activeSpan,
    nextMajorStart: nextUpcoming ? `${nextUpcoming.type} (${formatDateDMY(nextUpcoming.startDate)})` : null,
    spans,
    remedies: [
      'Saturday service: treat workers, elders, and support staff with patience and fairness; donate black sesame or cooking oil occasionally.',
      'Chant Hanuman Chalisa or Dasharatha Shani Stotram calmly on Saturdays and avoid rushing big speculative debts.',
      'Consistent daily sleep, clear written agreements, and steady incremental effort turn Saturn transits into lasting achievements.',
    ],
  };
}
