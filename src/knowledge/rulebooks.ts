import type { PlanetId } from '../engine/types';

/**
 * 12 House Lords × 12 Houses = 144 House-Lord Placement Interpretations (BPHS / AstroSage style)
 */
const LORD_THEMES: Record<number, string> = {
  1: 'your personal vitality, confidence, and overall life direction',
  2: 'your savings, family life, and style of communication',
  3: 'your courage, personal skills, siblings, and daily initiative',
  4: 'your home life, emotional peace, mother, and property foundations',
  5: 'your creativity, intelligence, romance, and children',
  6: 'your daily work routines, service, health habits, and problem-solving',
  7: 'your marriage, business partnerships, and close one-on-one bonds',
  8: 'your inner resilience, shared resources, research, and major turning points',
  9: 'your luck, principles, mentors, and higher learning',
  10: 'your career, public reputation, and life achievements',
  11: 'your income, friendships, networks, and long-term ambitions',
  12: 'your rest, spiritual growth, charitable spirit, and foreign connections',
};

const TARGET_OUTCOMES: Record<number, string> = {
  1: 'directly shaping your personality, physical presence, and self-driven decisions.',
  2: 'tying naturally into family values, accumulated wealth, and persuasive speech.',
  3: 'pushing growth through self-effort, writing, communication, and bold initiative.',
  4: 'anchoring fulfillment in a peaceful home, property, and strong emotional security.',
  5: 'blossoming through creative expression, education, speculative skill, and joy.',
  6: 'requiring steady daily effort, overcoming competition, and attentive health care.',
  7: 'unfolding closely through marriage, committed alliances, and public interaction.',
  8: 'deepening through transformation, behind-the-scenes research, or shared finances.',
  9: 'opening doors through ethical mentors, travel, higher wisdom, and timely good fortune.',
  10: 'expressing visibly through career leadership, public responsibility, and recognition.',
  11: 'multiplying through supportive networks, steady income streams, and fulfilled goals.',
  12: 'maturing through quiet reflection, foreign lands, spiritual insight, and letting go.',
};

export function getHouseLordPlacementReading(
  lordHouse: number,
  placedHouse: number,
  lordPlanet: PlanetId
): string {
  const base = `Because the guiding planet of ${LORD_THEMES[lordHouse]} (${lordPlanet}) sits in your ${placedHouse}${placedHouse === 1 ? 'st' : placedHouse === 2 ? 'nd' : placedHouse === 3 ? 'rd' : 'th'} house, this area works by ${TARGET_OUTCOMES[placedHouse]}`;
  if (lordHouse === placedHouse) {
    return `${base} Being in its own home territory strengthens stability and natural self-reliance here.`;
  }
  if (lordHouse === 10 && [1, 4, 5, 7, 9, 11].includes(placedHouse)) {
    return `${base} This is a classic alignment for visible professional progress and earned respect.`;
  }
  if ([6, 8, 12].includes(lordHouse) && [6, 8, 12].includes(placedHouse)) {
    return `${base} Although challenges can appear early on, turning obstacles into strengths often brings unexpected breakthroughs.`;
  }
  return base;
}

/**
 * 9 × 9 = 81 Mahadasha × Antardasha Pair Narratives (Plain-English Commercial Phala)
 */
const PLANET_CHAPTER_FLAVOR: Record<PlanetId, string> = {
  Sun: 'leadership, self-confidence, visibility, and standing up for your principles',
  Moon: 'emotional connection, home comfort, intuition, and public receptivity',
  Mars: 'bold action, physical drive, property matters, and clearing obstacles',
  Mercury: 'learning, clear communication, smart business deals, and analytical skill',
  Jupiter: 'wise expansion, mentors, financial growth, family harmony, and good fortune',
  Venus: 'love, artistic beauty, comfort, harmony in partnerships, and refined living',
  Saturn: 'patient discipline, steady career building, long-term duty, and durable results',
  Rahu: 'ambitious breakthroughs, unconventional paths, technology, and global horizons',
  Ketu: 'inner clarity, specialized research, letting go of clutter, and spiritual depth',
};

const FRIENDLY_PAIRS = new Set([
  'Sun-Moon', 'Moon-Sun', 'Sun-Mars', 'Mars-Sun', 'Sun-Jupiter', 'Jupiter-Sun',
  'Moon-Mercury', 'Mercury-Moon', 'Moon-Jupiter', 'Jupiter-Moon',
  'Mars-Jupiter', 'Jupiter-Mars', 'Mercury-Venus', 'Venus-Mercury',
  'Venus-Saturn', 'Saturn-Venus', 'Mercury-Saturn', 'Saturn-Mercury',
  'Jupiter-Ketu', 'Ketu-Jupiter', 'Saturn-Rahu', 'Rahu-Saturn',
]);

const FRICTION_PAIRS = new Set([
  'Sun-Saturn', 'Saturn-Sun', 'Sun-Rahu', 'Rahu-Sun', 'Moon-Rahu', 'Rahu-Moon',
  'Moon-Saturn', 'Saturn-Moon', 'Mars-Saturn', 'Saturn-Mars', 'Mars-Rahu', 'Rahu-Mars',
  'Jupiter-Venus', 'Venus-Jupiter', 'Jupiter-Rahu', 'Rahu-Jupiter',
]);

export function getMDADPairReading(md: PlanetId, ad: PlanetId): {
  tone: 'Harmonious' | 'Dynamic' | 'Reflective';
  narrative: string;
} {
  const key = `${md}-${ad}`;
  if (md === ad) {
    return {
      tone: 'Harmonious',
      narrative: `In this opening ${md}–${ad} phase, the pure theme of ${PLANET_CHAPTER_FLAVOR[md]} sets the tone for the entire chapter. You feel strongly motivated to establish new foundations in these areas.`,
    };
  }
  if (FRIENDLY_PAIRS.has(key)) {
    return {
      tone: 'Harmonious',
      narrative: `The ${md} major chapter pairs smoothly with the ${ad} sub-phase, blending ${PLANET_CHAPTER_FLAVOR[md]} with ${PLANET_CHAPTER_FLAVOR[ad]}. Efforts tend to receive timely support from people and circumstances.`,
    };
  }
  if (FRICTION_PAIRS.has(key)) {
    return {
      tone: 'Reflective',
      narrative: `The ${md}–${ad} combination balances ${PLANET_CHAPTER_FLAVOR[md]} against ${PLANET_CHAPTER_FLAVOR[ad]}. You may notice contrasting pulls or extra testing, which teaches patience, realistic pacing, and clearer boundaries before big rewards arrive.`,
    };
  }
  return {
    tone: 'Dynamic',
    narrative: `During ${md}–${ad}, your overarching focus on ${PLANET_CHAPTER_FLAVOR[md]} weaves together with day-to-day developments around ${PLANET_CHAPTER_FLAVOR[ad]}. Practical consistency brings steady progress.`,
  };
}
