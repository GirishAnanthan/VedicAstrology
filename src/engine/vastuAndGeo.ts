import * as Astronomy from 'astronomy-engine';
import type { BirthInput, KundaliChart, PlanetId } from './types';
import { SIGNS } from './constants';
import {
  birthInputToUTCDate,
  computeAscendantAndMC,
  getAyanamsha,
  norm360,
  shortestAngleDiff,
} from './ephemeris';
import { CITIES } from '../data/cities';

export interface VastuDirectionItem {
  direction: 'North' | 'North-East' | 'East' | 'South-East' | 'South' | 'South-West' | 'West' | 'North-West';
  short: string;
  ruler: PlanetId;
  deity: string;
  element: string;
  personalAffinity: 'Highly Auspicious' | 'Supportive' | 'Balanced' | 'Keep Light & Clutter-Free';
  idealRoomUse: string;
  personalTip: string;
}

export interface VastuReport {
  bestFacingDirection: string;
  bestWorkDeskFacing: string;
  bestSleepingHeadDirection: string;
  directions: VastuDirectionItem[];
}

export interface AstroCartographyCity {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  relocatedLagna: string;
  angularBenefics: PlanetId[];
  angularMalefics: PlanetId[];
  careerScore: number;
  wealthScore: number;
  harmonyScore: number;
  overallScore: number;
  verdict: string;
}

export function computeVastuReport(chart: KundaliChart): VastuReport {
  const ascSign = chart.ascendant.signIndex;
  const lagnaElement = SIGNS[ascSign].element;

  // Classic Vedic directional rulers (8 directions)
  const dirDefs: Array<{
    direction: VastuDirectionItem['direction'];
    short: string;
    ruler: PlanetId;
    deity: string;
    element: string;
    idealRoomUse: string;
  }> = [
    { direction: 'North-East', short: 'NE', ruler: 'Jupiter', deity: 'Ishana (Wisdom & Clarity)', element: 'Water / Ether', idealRoomUse: 'Prayer space, meditation, study, clean water' },
    { direction: 'East', short: 'E', ruler: 'Sun', deity: 'Indra (Vitality & Growth)', element: 'Air / Light', idealRoomUse: 'Main entrance, living room, morning study' },
    { direction: 'South-East', short: 'SE', ruler: 'Venus', deity: 'Agni (Energy & Nourishment)', element: 'Fire', idealRoomUse: 'Kitchen, dining, creative studio' },
    { direction: 'South', short: 'S', ruler: 'Mars', deity: 'Yama (Stability & Discipline)', element: 'Earth / Fire', idealRoomUse: 'Storage, gym, heavy shelving' },
    { direction: 'South-West', short: 'SW', ruler: 'Rahu', deity: 'Nirrti (Grounding & Mastery)', element: 'Earth', idealRoomUse: 'Master bedroom, safe/valuables' },
    { direction: 'West', short: 'W', ruler: 'Saturn', deity: 'Varuna (Gains & Fulfillment)', element: 'Water', idealRoomUse: 'Dining, study, steady work office' },
    { direction: 'North-West', short: 'NW', ruler: 'Moon', deity: 'Vayu (Movement & Networking)', element: 'Air', idealRoomUse: 'Guest room, travel desk, finished goods' },
    { direction: 'North', short: 'N', ruler: 'Mercury', deity: 'Kubera (Wealth & Opportunities)', element: 'Water', idealRoomUse: 'Home office, finance desk, cash/books' },
  ];

  const directions: VastuDirectionItem[] = dirDefs.map((d) => {
    const p = chart.planets[d.ruler];
    const isStrong =
      p.functionalNature === 'Yogakaraka' ||
      p.functionalNature === 'Benefic' ||
      ['Exalted', 'Moolatrikona', 'Own Sign', 'Great Friend'].includes(p.dignity);
    const isStressed =
      p.functionalNature === 'Malefic' && [6, 8, 12].includes(p.houseWholeSign);

    const personalAffinity: VastuDirectionItem['personalAffinity'] = isStrong
      ? 'Highly Auspicious'
      : isStressed
        ? 'Keep Light & Clutter-Free'
        : ['Friend', 'Neutral'].includes(p.dignity)
          ? 'Supportive'
          : 'Balanced';

    const personalTip = isStrong
      ? `${d.ruler} is strong in your chart, making ${d.direction} an energizing zone for you.`
      : isStressed
        ? `Keep ${d.direction} neat, well-lit, and uncluttered so ${d.ruler}'s stress stays settled.`
        : `Balanced zone governed by ${d.ruler}; keep clean and purposeful.`;

    return { ...d, personalAffinity, personalTip };
  });

  const bestFacingDirection =
    lagnaElement === 'Fire'
      ? 'East or North-East'
      : lagnaElement === 'Earth'
        ? 'North or South-East'
        : lagnaElement === 'Air'
          ? 'North or West'
          : 'North-East or North';

  const bestWorkDeskFacing =
    chart.planets.Mercury.dignity === 'Exalted' || chart.planets.Mercury.dignity === 'Own Sign'
      ? 'North (Kubera / Mercury)'
      : 'East or North-East';

  return {
    bestFacingDirection,
    bestWorkDeskFacing,
    bestSleepingHeadDirection: 'South or East (classic restful alignment)',
    directions,
  };
}

/**
 * Vedic Astro-Cartography: casts relocation angles (Ascendant/MC/Desc/IC) at 24 major world cities
 * using the exact birth UTC moment and evaluates angular alignment with the native's planets.
 */
export function computeAstroCartography(chart: KundaliChart): AstroCartographyCity[] {
  const utcDate = birthInputToUTCDate(chart.input);
  const time = Astronomy.MakeTime(utcDate);
  const aya = getAyanamsha(time, chart.input.ayanamsha ?? 'lahiri').value;

  const sampleCities = CITIES.filter((c) =>
    [
      'New Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Kolkata', 'Hyderabad', 'Pune', 'Varanasi',
      'London', 'New York', 'San Francisco', 'Chicago', 'Toronto', 'Dubai', 'Singapore',
      'Tokyo', 'Sydney', 'Berlin', 'Paris', 'Kathmandu',
    ].includes(c.name)
  );

  const benefics: PlanetId[] = ['Jupiter', 'Venus', 'Mercury', 'Moon'];
  const malefics: PlanetId[] = ['Saturn', 'Mars', 'Rahu', 'Ketu'];

  return sampleCities
    .map((city) => {
      const { tropicalAscendant, tropicalMC } = computeAscendantAndMC(
        time,
        city.latitude,
        city.longitude
      );
      const relAsc = norm360(tropicalAscendant - aya);
      const relMC = norm360(tropicalMC - aya);
      const relDesc = norm360(relAsc + 180);
      const relIC = norm360(relMC + 180);
      const angles = [relAsc, relMC, relDesc, relIC];

      const relAscSign = Math.floor(relAsc / 30);

      const angularBenefics: PlanetId[] = [];
      const angularMalefics: PlanetId[] = [];

      let careerScore = 52;
      let wealthScore = 52;
      let harmonyScore = 52;

      for (const p of chart.planetList) {
        const pLon = p.siderealLongitude;
        const nearAngle = angles.some((ang) => Math.abs(shortestAngleDiff(pLon, ang)) <= 12);
        const relHouse = ((p.signIndex - relAscSign + 12) % 12) + 1;

        if (nearAngle) {
          if (benefics.includes(p.id)) {
            angularBenefics.push(p.id);
            harmonyScore += 14;
            wealthScore += 12;
          } else if (malefics.includes(p.id)) {
            angularMalefics.push(p.id);
            if (p.id === 'Mars' || p.id === 'Saturn') careerScore += 8;
            else harmonyScore -= 8;
          }
        }

        if (relHouse === 10 && ['Sun', 'Jupiter', 'Mercury', 'Mars', 'Saturn'].includes(p.id)) {
          careerScore += 12;
        }
        if ([2, 11].includes(relHouse) && ['Jupiter', 'Venus', 'Mercury'].includes(p.id)) {
          wealthScore += 12;
        }
        if ([1, 4, 5, 7, 9].includes(relHouse) && ['Jupiter', 'Venus', 'Moon'].includes(p.id)) {
          harmonyScore += 10;
        }
      }

      careerScore = Math.max(25, Math.min(98, careerScore));
      wealthScore = Math.max(25, Math.min(98, wealthScore));
      harmonyScore = Math.max(25, Math.min(98, harmonyScore));
      const overallScore = Math.round((careerScore + wealthScore + harmonyScore) / 3);

      let verdict = `${SIGNS[relAscSign].name} rises here.`;
      if (angularBenefics.length > 0) {
        verdict += ` ${angularBenefics.join(' & ')} align near local horizon/midheaven, boosting ease and opportunity.`;
      } else if (angularMalefics.length > 0) {
        verdict += ` ${angularMalefics.join(' & ')} sit near local angles, favoring ambitious hard work over comfort.`;
      } else {
        verdict += ' Balanced relocation energy for steady living.';
      }

      return {
        city: city.name,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude,
        relocatedLagna: SIGNS[relAscSign].name,
        angularBenefics,
        angularMalefics,
        careerScore,
        wealthScore,
        harmonyScore,
        overallScore,
        verdict,
      };
    })
    .sort((a, b) => b.overallScore - a.overallScore);
}

void (({} as unknown) as BirthInput);
