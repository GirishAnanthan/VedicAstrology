import type { DashaNode, KundaliChart, PlanetId, SevenPlanetId } from './types';
import { getNaturalRelation } from './vargas';

export interface SynastryYearPoint {
  year: number;
  p1Chapter: string;
  p2Chapter: string;
  synergyScore: number; // 0..100
  phaseLabel: 'Peak Harmony' | 'Growth & Teamwork' | 'Needs Patience';
  summary: string;
}

function findDashaAtMs(
  dashas: DashaNode[],
  ms: number
): { md: PlanetId; ad: PlanetId } | null {
  if (dashas.length === 0) return null;
  const firstStart = dashas[0].startDate.getTime();
  const lastEnd = dashas[dashas.length - 1].endDate.getTime();
  const totalSpan = lastEnd - firstStart;
  let targetMs = ms;
  if (totalSpan > 0 && targetMs >= lastEnd) {
    targetMs = firstStart + ((targetMs - firstStart) % totalSpan);
  }
  const md = dashas.find((d) => targetMs >= d.startDate.getTime() && targetMs < d.endDate.getTime());
  if (!md) return null;
  const ad = md.children?.find((a) => targetMs >= a.startDate.getTime() && targetMs < a.endDate.getTime());
  return { md: md.planet, ad: ad ? ad.planet : md.planet };
}

export function computeSynastryTimeline(
  chart1: KundaliChart,
  chart2: KundaliChart,
  startYear: number = new Date().getFullYear(),
  yearsCount = 16
): SynastryYearPoint[] {
  const results: SynastryYearPoint[] = [];

  for (let i = 0; i < yearsCount; i++) {
    const year = startYear + i;
    const midYearMs = Date.UTC(year, 6, 1, 12, 0, 0);
    const d1 = findDashaAtMs(chart1.vimshottariDashas, midYearMs);
    const d2 = findDashaAtMs(chart2.vimshottariDashas, midYearMs);

    if (!d1 || !d2) continue;

    let score = 58;
    const p1Pos = chart1.planets[d1.ad];
    const p2Pos = chart2.planets[d2.ad];

    // Friendship between the two active Antardasha lords
    if (d1.ad !== 'Rahu' && d1.ad !== 'Ketu' && d2.ad !== 'Rahu' && d2.ad !== 'Ketu') {
      const rel = getNaturalRelation(d1.ad as SevenPlanetId, d2.ad as SevenPlanetId);
      if (rel === 'Own' || rel === 'Friend') score += 16;
      else if (rel === 'Enemy') score -= 10;
    }

    // Relationship/prosperity houses (2, 5, 7, 9, 11)
    const loveHouses = new Set([2, 5, 7, 9, 11]);
    if (loveHouses.has(p1Pos.houseWholeSign) || p1Pos.housesRuled.some((h) => loveHouses.has(h))) {
      score += 10;
    }
    if (loveHouses.has(p2Pos.houseWholeSign) || p2Pos.housesRuled.some((h) => loveHouses.has(h))) {
      score += 10;
    }

    // Stress if both simultaneously run 6/8/12 malefic sub-periods
    const dusthana = new Set([6, 8, 12]);
    if (
      dusthana.has(p1Pos.houseWholeSign) &&
      dusthana.has(p2Pos.houseWholeSign) &&
      p1Pos.functionalNature === 'Malefic' &&
      p2Pos.functionalNature === 'Malefic'
    ) {
      score -= 18;
    }

    score = Math.max(20, Math.min(98, score));
    const phaseLabel: SynastryYearPoint['phaseLabel'] =
      score >= 74 ? 'Peak Harmony' : score >= 52 ? 'Growth & Teamwork' : 'Needs Patience';

    const summary =
      phaseLabel === 'Peak Harmony'
        ? `${chart1.input.name} (${d1.md}/${d1.ad}) and ${chart2.input.name} (${d2.md}/${d2.ad}) run mutually supportive chapters — great for shared milestones and emotional closeness.`
        : phaseLabel === 'Growth & Teamwork'
          ? `Steady alignment between ${d1.ad} and ${d2.ad} phases; practical communication keeps shared goals moving smoothly.`
          : `Both partners navigate busier or testing sub-chapters (${d1.ad} & ${d2.ad}); extra patience and mutual empathy pay off.`;

    results.push({
      year,
      p1Chapter: `${d1.md}/${d1.ad}`,
      p2Chapter: `${d2.md}/${d2.ad}`,
      synergyScore: score,
      phaseLabel,
      summary,
    });
  }

  return results;
}
