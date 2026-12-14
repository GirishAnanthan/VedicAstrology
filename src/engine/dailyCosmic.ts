import type { KundaliChart, PlanetId } from './types';
import { NAKSHATRAS, SIGNS } from './constants';
import { buildKundaliChart } from './chartBuilder';
import { createRightNowPrashna } from '../data/sampleCharts';
import { PLANET_REMEDIES } from '../knowledge/interpretations';
import { computeVarshaphala } from './varshaphala';

// 27 Nakshatras x 4 Padas = 108 Namakshar (Auspicious starting syllables - Drik Panchang / AstroSage)
export const NAKSHATRA_SYLLABLES: Array<[string, string, string, string]> = [
  ['Chu', 'Che', 'Cho', 'La'],       // 1 Ashwini
  ['Li', 'Lu', 'Le', 'Lo'],          // 2 Bharani
  ['A', 'I', 'U', 'E'],              // 3 Krittika
  ['O', 'Va', 'Vi', 'Vu'],           // 4 Rohini
  ['Ve', 'Vo', 'Ka', 'Ki'],          // 5 Mrigashira
  ['Ku', 'Gha', 'Ng', 'Chha'],       // 6 Ardra
  ['Ke', 'Ko', 'Ha', 'Hi'],          // 7 Punarvasu
  ['Hu', 'He', 'Ho', 'Da'],          // 8 Pushya
  ['Di', 'Du', 'De', 'Do'],          // 9 Ashlesha
  ['Ma', 'Mi', 'Mu', 'Me'],          // 10 Magha
  ['Mo', 'Ta', 'Ti', 'Tu'],          // 11 Purva Phalguni
  ['Te', 'To', 'Pa', 'Pi'],          // 12 Uttara Phalguni
  ['Pu', 'Sha', 'Na', 'Tha'],        // 13 Hasta
  ['Pe', 'Po', 'Ra', 'Ri'],          // 14 Chitra
  ['Ru', 'Re', 'Ro', 'Ta'],          // 15 Swati
  ['Ti', 'Tu', 'Te', 'To'],          // 16 Vishakha
  ['Na', 'Ni', 'Nu', 'Ne'],          // 17 Anuradha
  ['No', 'Ya', 'Yi', 'Yu'],          // 18 Jyeshtha
  ['Ye', 'Yo', 'Bha', 'Bhi'],        // 19 Mula
  ['Bhu', 'Dha', 'Pha', 'Dha'],      // 20 Purva Ashadha
  ['Bhe', 'Bho', 'Ja', 'Ji'],        // 21 Uttara Ashadha
  ['Khi', 'Khu', 'Khe', 'Kho'],      // 22 Shravana
  ['Ga', 'Gi', 'Gu', 'Ge'],          // 23 Dhanishta
  ['Go', 'Sa', 'Si', 'Su'],          // 24 Shatabhisha
  ['Se', 'So', 'Da', 'Di'],          // 25 Purva Bhadrapada
  ['Du', 'Tha', 'Jha', 'Da'],        // 26 Uttara Bhadrapada
  ['De', 'Do', 'Cha', 'Chi'],        // 27 Revati
];

export interface AvakhadaChakra {
  varna: string;
  vashya: string;
  yoni: string;
  gana: string;
  nadi: string;
  signLord: PlanetId;
  nakshatraLord: PlanetId;
  paya: 'Gold (Suvarna)' | 'Silver (Rajata)' | 'Copper (Tamra)' | 'Iron (Loha)';
  payaMeaning: string;
  tatva: string;
  namakshar: string;
  allPadaSyllables: [string, string, string, string];
  luckyNumbers: number[];
  luckyColors: string[];
  luckyDays: string[];
}

export interface DailyCosmicAlignment {
  dateLabel: string;
  todayNakshatra: string;
  todayMoonSign: string;
  taraBala: {
    index: number; // 1..9
    name: string;
    quality: 'Very Auspicious' | 'Favorable' | 'Mixed / Caution';
    meaning: string;
  };
  chandrabala: {
    houseFromNatalMoon: number;
    isFavorable: boolean;
    meaning: string;
  };
  dayRating: 'Green (Peak Day)' | 'Amber (Balanced Day)' | 'Red (Quiet / Mindful Day)';
  score: number; // 0..100
  plainHeadline?: string;
  shortWeekday?: string;
  shortDate?: string;
  dayOffset?: number;
  domainScores?: {
    mood: number;
    career: number;
    money: number;
    love: number;
    energy: number;
  };
  luckyColor?: string;
  luckyNumber?: number;
  activeNowStory?: string;
  powerWindow: string;
  cautionWindow: string;
  dos: string[];
  donts: string[];
  dailyRitual: string;
}

const SIGN_LUCKY_PROFILE: Record<
  number,
  { colors: string[]; numbers: number[]; days: string[]; vashya: string }
> = {
  0: { colors: ['Crimson Red', 'Warm Coral', 'Gold'], numbers: [1, 9], days: ['Tuesday', 'Sunday'], vashya: 'Quadruped' },
  1: { colors: ['Cream White', 'Emerald Green', 'Pastel Pink'], numbers: [2, 6, 8], days: ['Friday', 'Wednesday'], vashya: 'Quadruped' },
  2: { colors: ['Emerald Green', 'Light Yellow', 'White'], numbers: [3, 5], days: ['Wednesday', 'Friday'], vashya: 'Human' },
  3: { colors: ['Pearl White', 'Silver', 'Soft Yellow'], numbers: [2, 7, 9], days: ['Monday', 'Thursday'], vashya: 'Water' },
  4: { colors: ['Saffron', 'Golden Amber', 'Ruby Red'], numbers: [1, 4, 9], days: ['Sunday', 'Tuesday'], vashya: 'Wild' },
  5: { colors: ['Leaf Green', 'Ivory', 'Sky Blue'], numbers: [5, 6], days: ['Wednesday', 'Friday'], vashya: 'Human' },
  6: { colors: ['Pearl White', 'Royal Blue', 'Emerald'], numbers: [5, 6, 8], days: ['Friday', 'Saturday'], vashya: 'Human' },
  7: { colors: ['Deep Red', 'Maroon', 'Saffron'], numbers: [1, 2, 9], days: ['Tuesday', 'Thursday'], vashya: 'Insect' },
  8: { colors: ['Turmeric Yellow', 'Saffron', 'Cream'], numbers: [3, 9], days: ['Thursday', 'Sunday'], vashya: 'Human / Quadruped' },
  9: { colors: ['Navy Blue', 'Charcoal', 'Emerald'], numbers: [5, 6, 8], days: ['Saturday', 'Friday'], vashya: 'Quadruped / Water' },
  10: { colors: ['Electric Blue', 'Violet', 'White'], numbers: [4, 6, 8], days: ['Saturday', 'Friday'], vashya: 'Human' },
  11: { colors: ['Warm Yellow', 'Seafoam', 'White'], numbers: [3, 7, 9], days: ['Thursday', 'Monday'], vashya: 'Water' },
};

export function computeAvakhadaChakra(chart: KundaliChart): AvakhadaChakra {
  const moon = chart.planets.Moon;
  const nak = NAKSHATRAS[moon.nakshatraIndex];
  const signMeta = SIGNS[moon.signIndex];
  const moonHouse = moon.houseWholeSign;

  // Classical Nakshatra Paya (Moon's house from Lagna)
  let paya: AvakhadaChakra['paya'] = 'Silver (Rajata)';
  let payaMeaning = 'Silver Foot: brings steady emotional grace, public support, and comfortable prosperity.';
  if ([1, 6, 11].includes(moonHouse)) {
    paya = 'Gold (Suvarna)';
    payaMeaning = 'Gold Foot: indicates high dignity, leadership visibility, and steady material upliftment.';
  } else if ([2, 5, 9].includes(moonHouse)) {
    paya = 'Silver (Rajata)';
    payaMeaning = 'Silver Foot: brings emotional warmth, family support, and smooth abundance.';
  } else if ([3, 7, 10].includes(moonHouse)) {
    paya = 'Copper (Tamra)';
    payaMeaning = 'Copper Foot: brings active enterprise, self-made success, and vibrant energy.';
  } else {
    paya = 'Iron (Loha)';
    payaMeaning = 'Iron Foot: builds deep grit, resilience through hard work, and strong spiritual maturity.';
  }

  const allPadaSyllables = NAKSHATRA_SYLLABLES[moon.nakshatraIndex];
  const namakshar = allPadaSyllables[moon.nakshatraPada - 1];
  const lucky = SIGN_LUCKY_PROFILE[chart.ascendant.signIndex];

  return {
    varna: nak.varna,
    vashya: lucky.vashya,
    yoni: nak.yoni,
    gana: nak.gana,
    nadi: nak.nadi,
    signLord: signMeta.lord,
    nakshatraLord: nak.lord,
    paya,
    payaMeaning,
    tatva: signMeta.tatva,
    namakshar,
    allPadaSyllables,
    luckyNumbers: lucky.numbers,
    luckyColors: lucky.colors,
    luckyDays: lucky.days,
  };
}

const TARA_NAMES: Array<{
  name: string;
  quality: DailyCosmicAlignment['taraBala']['quality'];
  meaning: string;
}> = [
  { name: 'Janma (1st)', quality: 'Mixed / Caution', meaning: 'Birth Star day: ideal for self-care and personal reflection, though avoid unnecessary risks.' },
  { name: 'Sampat (2nd)', quality: 'Very Auspicious', meaning: 'Wealth Star day: strongly supports financial decisions, negotiations, and new initiatives.' },
  { name: 'Vipat (3rd)', quality: 'Mixed / Caution', meaning: 'Obstacle Star day: slow down on big launches, double-check travel and paperwork.' },
  { name: 'Kshema (4th)', quality: 'Very Auspicious', meaning: 'Wellbeing Star day: brings peace of mind, harmony at home, and smooth progress.' },
  { name: 'Pratyak (5th)', quality: 'Mixed / Caution', meaning: 'Friction Star day: stay diplomatic in disagreements and stick to familiar routines.' },
  { name: 'Sadhaka (6th)', quality: 'Very Auspicious', meaning: 'Achievement Star day: excellent for hard work, skill mastery, and getting important tasks done.' },
  { name: 'Naidhana (7th)', quality: 'Mixed / Caution', meaning: 'Restorative Star day: keep things simple, avoid confrontations, and prioritize rest.' },
  { name: 'Mitra (8th)', quality: 'Favorable', meaning: 'Friendship Star day: great for teamwork, outreach, networking, and supportive conversations.' },
  { name: 'Parama Mitra (9th)', quality: 'Very Auspicious', meaning: 'Supreme Ally Star day: high grace for auspicious commitments, learning, and breakthroughs.' },
];

const PLAIN_CHAPTER_THEME: Record<PlanetId, string> = {
  Sun: 'confidence, visibility, and leadership',
  Moon: 'emotional balance, home, and intuition',
  Mars: 'bold initiative, energy, and property matters',
  Mercury: 'smart communication, learning, and strategy',
  Jupiter: 'growth, mentors, finances, and blessings',
  Venus: 'relationships, harmony, and material comfort',
  Saturn: 'steady discipline, career foundations, and patience',
  Rahu: 'ambition, bold pivots, and new horizons',
  Ketu: 'quiet focus, letting go of clutter, and reflection',
};

const PLAIN_AREA: Record<number, string> = {
  1: 'personal vitality & self-direction',
  2: 'savings & family stability',
  3: 'communication & skills',
  4: 'home peace & property',
  5: 'creativity, love & study',
  6: 'daily work & wellness routines',
  7: 'marriage & close partnerships',
  8: 'deep resilience & shared finances',
  9: 'mentors, luck & long journeys',
  10: 'career standing & recognition',
  11: 'income growth & supportive friends',
  12: 'rest, inner peace & overseas plans',
};

export function computeDailyCosmicAlignment(
  natalChart: KundaliChart,
  now: Date = new Date(),
  dayOffset = 0
): DailyCosmicAlignment {
  const targetDate = new Date(now.getTime() + dayOffset * 86400000);
  const todayInput = createRightNowPrashna(
    natalChart.input.latitude,
    natalChart.input.longitude,
    natalChart.input.timezoneOffsetMinutes,
    natalChart.input.placeName
  );
  const todayChart = buildKundaliChart(todayInput, targetDate);
  const birthNak = natalChart.planets.Moon.nakshatraIndex;
  const todayNak = todayChart.planets.Moon.nakshatraIndex;
  const taraIdx1 = (((todayNak - birthNak + 27) % 27) % 9) + 1;
  const taraInfo = TARA_NAMES[taraIdx1 - 1];

  const lagnaSign = natalChart.ascendant.signIndex;
  const houseFromNatalMoon =
    ((todayChart.planets.Moon.signIndex - natalChart.planets.Moon.signIndex + 12) % 12) + 1;
  const chandraGood = [1, 3, 6, 7, 10, 11].includes(houseFromNatalMoon);

  let score = 58;
  if (taraInfo.quality === 'Very Auspicious') score += 24;
  else if (taraInfo.quality === 'Favorable') score += 15;
  else score -= 14;

  if (chandraGood) score += 16;
  else score -= 10;

  if (todayChart.panchang.yoga.quality === 'Auspicious') score += 6;
  score = Math.max(18, Math.min(98, score));

  const dayRating: DailyCosmicAlignment['dayRating'] =
    score >= 70
      ? 'Green (Peak Day)'
      : score >= 48
        ? 'Amber (Balanced Day)'
        : 'Red (Quiet / Mindful Day)';

  // Personalized 5 daily micro-meters derived from today's BAV + Moon/Venus/Mars/Mercury/Sun positions
  const moonSign = todayChart.planets.Moon.signIndex;
  const moonBav = natalChart.ashtakavarga.bhinna.Moon[moonSign] ?? 4;
  const sunHL = ((todayChart.planets.Sun.signIndex - lagnaSign + 12) % 12) + 1;
  const mercHL = ((todayChart.planets.Mercury.signIndex - lagnaSign + 12) % 12) + 1;
  const venHL = ((todayChart.planets.Venus.signIndex - lagnaSign + 12) % 12) + 1;
  const marsHL = ((todayChart.planets.Mars.signIndex - lagnaSign + 12) % 12) + 1;

  const clampScore = (v: number) => Math.max(25, Math.min(97, Math.round(v)));
  const moodScore = clampScore(
    score * 0.6 + (chandraGood ? 28 : 14) + (moonBav - 4) * 3 - (natalChart.sadeSati.active ? 5 : 0)
  );
  const careerScore = clampScore(
    55 +
      ([1, 6, 10, 11].includes(sunHL) ? 16 : 0) +
      ([1, 3, 6, 10, 11].includes(mercHL) ? 12 : 0) +
      (score - 55) * 0.45
  );
  const moneyScore = clampScore(
    52 +
      (taraIdx1 === 2 || taraIdx1 === 9 ? 18 : taraIdx1 === 3 || taraIdx1 === 7 ? -10 : 4) +
      ([2, 5, 9, 11].includes(venHL) ? 14 : 0) +
      (moonBav >= 5 ? 8 : -4)
  );
  const loveScore = clampScore(
    54 +
      ([1, 4, 5, 7, 11].includes(venHL) ? 18 : 0) +
      (chandraGood ? 12 : -6) +
      ([1, 4, 7, 8, 12].includes(marsHL) ? -7 : 4)
  );
  const energyScore = clampScore(
    56 +
      ([1, 3, 6, 10, 11].includes(marsHL) ? 15 : -4) +
      (todayChart.panchang.yoga.quality === 'Auspicious' ? 10 : 0) +
      (score - 55) * 0.4
  );

  const topArea =
    Math.max(careerScore, moneyScore, loveScore, moodScore) === careerScore
      ? 'Work & Visibility'
      : Math.max(moneyScore, loveScore, moodScore) === moneyScore
        ? 'Money & Decisions'
        : Math.max(loveScore, moodScore) === loveScore
          ? 'Relationships & Harmony'
          : 'Clarity & Peace';

  const plainHeadline =
    score >= 72
      ? `Green-Light Day — Best for ${topArea}`
      : score >= 52
        ? `Steady Progress — Focus calmly on ${topArea}`
        : `Take It Slow — Prioritize rest, review & calm conversations`;

  const dos: string[] = [];
  const donts: string[] = [];

  if (score >= 70) {
    dos.push(`Move forward boldly in ${topArea.toLowerCase()} — today supports visible progress.`);
    dos.push('Schedule important calls or decisions during your peak midday hours.');
    donts.push('Do not let minor delays distract you from your main priority.');
  } else if (score >= 48) {
    dos.push('Focus on steady execution, wrapping up open tasks, and clear communication.');
    dos.push(`Use ${todayChart.panchang.abhijitMuhurta || 'midday hours'} for important conversations.`);
    donts.push(`Avoid rushing irreversible contracts during ${todayChart.panchang.rahuKalam || 'the afternoon caution window'}.`);
  } else {
    dos.push('Prioritize planning, quiet research, light exercise, and restorative rest.');
    dos.push('Keep expectations realistic and stick to familiar, low-stress routines.');
    donts.push('Avoid heated debates, impulsive purchases, or high-stakes launches today.');
  }

  const nowMs = targetDate.getTime();
  const activeMD =
    natalChart.vimshottariDashas.find((d) => nowMs >= d.startDate.getTime() && nowMs < d.endDate.getTime()) ??
    natalChart.vimshottariDashas.find((d) => d.isCurrent) ??
    natalChart.vimshottariDashas[0];
  const activeAD =
    activeMD?.children?.find((a) => nowMs >= a.startDate.getTime() && nowMs < a.endDate.getTime()) ??
    activeMD?.children?.[0];
  const adPos = activeAD ? natalChart.planets[activeAD.planet] : undefined;

  let varshaHouseLine = '';
  try {
    const v = computeVarshaphala(natalChart, targetDate.getUTCFullYear(), targetDate);
    varshaHouseLine = `, while this year’s annual spotlight rests on ${PLAIN_AREA[v.muntha.houseInVarsha] || 'steady growth'}`;
  } catch {
    // ignore outside bounds
  }

  const activeNowStory = activeMD && activeAD
    ? `You are in an overarching life chapter centered on ${PLAIN_CHAPTER_THEME[activeMD.planet]}, currently paired with a focused phase bringing action around ${PLAIN_AREA[adPos?.houseWholeSign ?? 1] || 'personal priorities'}${varshaHouseLine}.`
    : undefined;

  const dayLord = todayChart.panchang.vara.lord;
  const rem = PLANET_REMEDIES[dayLord];
  const lucky = SIGN_LUCKY_PROFILE[natalChart.ascendant.signIndex];

  const shortWeekday =
    dayOffset === 0
      ? 'Today'
      : dayOffset === -1
        ? 'Yesterday'
        : dayOffset === 1
          ? 'Tomorrow'
          : targetDate.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const shortDate = targetDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  return {
    dateLabel: todayChart.input.date,
    todayNakshatra: todayChart.planets.Moon.nakshatraName,
    todayMoonSign: todayChart.planets.Moon.signName,
    taraBala: {
      index: taraIdx1,
      name: taraInfo.name,
      quality: taraInfo.quality,
      meaning: taraInfo.meaning,
    },
    chandrabala: {
      houseFromNatalMoon,
      isFavorable: chandraGood,
      meaning: chandraGood
        ? `Emotional alignment is working in your favor today, lifting clarity and optimism.`
        : `Emotional rhythm is quieter today, favoring steady habits and thoughtful pacing.`,
    },
    dayRating,
    score,
    plainHeadline,
    shortWeekday,
    shortDate,
    dayOffset,
    domainScores: {
      mood: moodScore,
      career: careerScore,
      money: moneyScore,
      love: loveScore,
      energy: energyScore,
    },
    luckyColor: lucky?.colors[(Math.abs(dayOffset + targetDate.getUTCDate()) % lucky.colors.length)] ?? 'Ivory',
    luckyNumber: lucky?.numbers[(Math.abs(dayOffset + targetDate.getUTCDate()) % lucky.numbers.length)] ?? 5,
    activeNowStory,
    powerWindow: todayChart.panchang.abhijitMuhurta || 'Midday Solar Noon',
    cautionWindow: todayChart.panchang.rahuKalam || 'Standard Caution',
    dos,
    donts,
    dailyRitual: `${rem.lifestyle} (Focus today: ${PLAIN_CHAPTER_THEME[dayLord]}.)`,
  };
}

export function compute7DayForecast(
  natalChart: KundaliChart,
  baseDate: Date = new Date()
): DailyCosmicAlignment[] {
  return [-1, 0, 1, 2, 3, 4, 5].map((offset) =>
    computeDailyCosmicAlignment(natalChart, baseDate, offset)
  );
}
