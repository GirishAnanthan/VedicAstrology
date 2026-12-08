import type { PlanetId, PlanetPosition, SevenPlanetId, ShadbalaEntry, YogaMatch } from './types';
import { PLANET_META, SEVEN_PLANETS, SIGNS } from './constants';

interface YogaContext {
  ascSign: number;
  planets: Record<PlanetId, PlanetPosition>;
  shadbala: Record<SevenPlanetId, ShadbalaEntry>;
  houseLords: Record<number, PlanetId>; // 1..12 -> planet
  isWaxingMoon: boolean;
}

const KENDRAS = [1, 4, 7, 10];
const DUSTHANAS = [6, 8, 12];
const UPACHAYAS = [3, 6, 10, 11];

function houseFrom(baseSign: number, targetSign: number): number {
  return ((targetSign - baseSign + 12) % 12) + 1;
}

function areConnected(p1: PlanetPosition, p2: PlanetPosition): boolean {
  if (p1.id === p2.id) return false;
  if (p1.signIndex === p2.signIndex) return true; // Conjunction
  if (p1.aspectsPlanets.includes(p2.id) && p2.aspectsPlanets.includes(p1.id)) return true; // Mutual aspect
  // Parivartana (exchange)
  if (
    PLANET_META[p1.id].ownSigns.includes(p2.signIndex) &&
    PLANET_META[p2.id].ownSigns.includes(p1.signIndex)
  ) {
    return true;
  }
  return false;
}

export function detectAllYogas(ctx: YogaContext): YogaMatch[] {
  const { ascSign, planets, shadbala, houseLords, isWaxingMoon } = ctx;
  const yogas: YogaMatch[] = [];

  const moon = planets.Moon;
  const sun = planets.Sun;
  const mars = planets.Mars;
  const mercury = planets.Mercury;
  const jupiter = planets.Jupiter;
  const venus = planets.Venus;
  const saturn = planets.Saturn;
  const rahu = planets.Rahu;
  const ketu = planets.Ketu;

  const isOwnOrExalted = (p: PlanetPosition) =>
    p.dignity === 'Exalted' || p.dignity === 'Moolatrikona' || p.dignity === 'Own Sign';

  // 1. Pancha Mahapurusha Yogas (Mars, Mercury, Jupiter, Venus, Saturn in Kendra in Own/Moolatrikona/Exalted)
  const mahapurushaDefs: Array<{
    planet: SevenPlanetId;
    name: string;
    sanskrit: string;
    meaning: string;
  }> = [
    { planet: 'Mars', name: 'Ruchaka Yoga', sanskrit: 'रुचक योग', meaning: 'Commanding courage, physical vitality, strategic leadership, victory over rivals, and decisive authority.' },
    { planet: 'Mercury', name: 'Bhadra Yoga', sanskrit: 'भद्र योग', meaning: 'Sharp analytical intellect, eloquence, scholarship, commercial acumen, and long-lived mental agility.' },
    { planet: 'Jupiter', name: 'Hamsa Yoga', sanskrit: 'हंस योग', meaning: 'Dharmic wisdom, noble character, spiritual grace, respected counsel, and moral leadership.' },
    { planet: 'Venus', name: 'Malavya Yoga', sanskrit: 'मालव्य योग', meaning: 'Refined aesthetics, artistic mastery, harmonious relationships, material comforts, and magnetic charm.' },
    { planet: 'Saturn', name: 'Shasha Yoga', sanskrit: 'शश योग', meaning: 'Disciplined endurance, organizational mastery, leadership over masses, and lasting institutional authority.' },
  ];

  for (const def of mahapurushaDefs) {
    const p = planets[def.planet];
    if (KENDRAS.includes(p.houseWholeSign) && isOwnOrExalted(p)) {
      const strong = shadbala[def.planet].isStrong && !p.isCombust;
      yogas.push({
        id: `mp-${def.planet.toLowerCase()}`,
        name: def.name,
        sanskritName: def.sanskrit,
        category: 'Pancha Mahapurusha',
        polarity: 'Benefic',
        strength: strong ? 'Strong' : 'Moderate',
        planets: [def.planet],
        houses: [p.houseWholeSign],
        classicalRule: `${def.planet} in ${p.houseWholeSign}th house (Kendra) in ${p.dignity} (${p.signName}).`,
        interpretation: def.meaning,
      });
    }
  }

  // 2. Gajakesari Yoga (Jupiter in Kendra 1,4,7,10 from Moon)
  const jupFromMoon = houseFrom(moon.signIndex, jupiter.signIndex);
  if (KENDRAS.includes(jupFromMoon)) {
    const unafflicted = !jupiter.isCombust && jupiter.dignity !== 'Debilitated';
    yogas.push({
      id: 'gajakesari',
      name: 'Gajakesari Yoga',
      sanskritName: 'गजकेसरी योग',
      category: 'Lunar Yoga',
      polarity: 'Benefic',
      strength: unafflicted && shadbala.Jupiter.isStrong ? 'Strong' : 'Moderate',
      planets: ['Jupiter', 'Moon'],
      houses: [moon.houseWholeSign, jupiter.houseWholeSign],
      classicalRule: `Jupiter is in house ${jupFromMoon} (Kendra) from natal Moon.`,
      interpretation:
        'Bestows enduring reputation, generous wisdom, emotional resilience, influential allies, and ability to inspire others.',
    });
  }

  // 3. Budhaditya Yoga (Sun + Mercury conjunction)
  if (sun.signIndex === mercury.signIndex) {
    const orb = Math.abs(sun.siderealLongitude - mercury.siderealLongitude);
    const clean = orb > 3; // not cazimi-burned too closely or overly combust
    yogas.push({
      id: 'budhaditya',
      name: 'Budhaditya Yoga',
      sanskritName: 'बुधादित्य योग',
      category: 'Solar Yoga',
      polarity: 'Benefic',
      strength: clean && !mercury.isCombust ? 'Strong' : 'Mild',
      planets: ['Sun', 'Mercury'],
      houses: [sun.houseWholeSign],
      classicalRule: `Sun and Mercury conjoin in ${sun.signName} (House ${sun.houseWholeSign}).`,
      interpretation:
        'Sharpens intellectual brilliance, articulate communication, administrative skill, and analytical command.',
    });
  }

  // 4. Lunar Yogas: Sunapha, Anapha, Durudhara, Kemadruma (+ Bhanga)
  const h2FromMoon = (moon.signIndex + 1) % 12;
  const h12FromMoon = (moon.signIndex + 11) % 12;
  const planetsIn2FromMoon = SEVEN_PLANETS.filter(
    (p) => p !== 'Sun' && p !== 'Moon' && planets[p].signIndex === h2FromMoon
  );
  const planetsIn12FromMoon = SEVEN_PLANETS.filter(
    (p) => p !== 'Sun' && p !== 'Moon' && planets[p].signIndex === h12FromMoon
  );

  if (planetsIn2FromMoon.length > 0 && planetsIn12FromMoon.length > 0) {
    yogas.push({
      id: 'durudhara',
      name: 'Durudhara Yoga',
      sanskritName: 'दुरुधरा योग',
      category: 'Lunar Yoga',
      polarity: 'Benefic',
      strength: 'Strong',
      planets: ['Moon', ...planetsIn2FromMoon, ...planetsIn12FromMoon],
      houses: [moon.houseWholeSign],
      classicalRule: `Planets occupy both 2nd (${planetsIn2FromMoon.join(', ')}) and 12th (${planetsIn12FromMoon.join(', ')}) signs from the Moon.`,
      interpretation:
        'Surrounds the mind with supportive planetary energy; confers self-earned prosperity, generosity, and steady inner poise.',
    });
  } else if (planetsIn2FromMoon.length > 0) {
    yogas.push({
      id: 'sunapha',
      name: 'Sunapha Yoga',
      sanskritName: 'सुनफा योग',
      category: 'Lunar Yoga',
      polarity: 'Benefic',
      strength: 'Moderate',
      planets: ['Moon', ...planetsIn2FromMoon],
      houses: [moon.houseWholeSign],
      classicalRule: `${planetsIn2FromMoon.join(', ')} placed in the 2nd sign from the Moon.`,
      interpretation:
        'Produces self-made wealth, keen discernment, good reputation, and steady intellectual growth.',
    });
  } else if (planetsIn12FromMoon.length > 0) {
    yogas.push({
      id: 'anapha',
      name: 'Anapha Yoga',
      sanskritName: 'अनफा योग',
      category: 'Lunar Yoga',
      polarity: 'Benefic',
      strength: 'Moderate',
      planets: ['Moon', ...planetsIn12FromMoon],
      houses: [moon.houseWholeSign],
      classicalRule: `${planetsIn12FromMoon.join(', ')} placed in the 12th sign from the Moon.`,
      interpretation:
        'Grants dignity, personal magnetism, refined tastes, spiritual inclination, and moral integrity.',
    });
  } else {
    // Check Kemadruma (no planets except Sun in 2nd/12th from Moon)
    const moonKendraPlanets = SEVEN_PLANETS.filter(
      (p) => p !== 'Moon' && KENDRAS.includes(houseFrom(moon.signIndex, planets[p].signIndex))
    );
    const lagnaKendraPlanets = SEVEN_PLANETS.filter(
      (p) => p !== 'Moon' && KENDRAS.includes(planets[p].houseWholeSign)
    );
    const moonConjunct = SEVEN_PLANETS.filter(
      (p) => p !== 'Moon' && planets[p].signIndex === moon.signIndex
    );
    const cancelled =
      moonKendraPlanets.length > 0 || lagnaKendraPlanets.length > 0 || moonConjunct.length > 0;

    yogas.push({
      id: 'kemadruma',
      name: cancelled ? 'Kemadruma Yoga (Cancelled / Bhanga)' : 'Kemadruma Yoga',
      sanskritName: 'केमद्रुम योग',
      category: cancelled ? 'Arishta & Cancellation' : 'Dosha',
      polarity: cancelled ? 'Cancelled' : 'Malefic',
      strength: cancelled ? 'Mild' : 'Moderate',
      planets: ['Moon'],
      houses: [moon.houseWholeSign],
      classicalRule: 'No non-solar planets occupy the 2nd or 12th signs from the Moon.',
      interpretation: cancelled
        ? 'While the Moon sits without flanking planets (creating bouts of self-reliance or inner solitude), planets in Kendras from Lagna or Moon cancel the hardship and turn solitude into independent strength.'
        : 'Indicates periods of emotional solitude or self-reliant struggle requiring conscious grounding and steady community support.',
      cancellationNote: cancelled
        ? `Cancelled by ${[...moonConjunct, ...moonKendraPlanets, ...lagnaKendraPlanets].slice(0, 3).join(', ')} in Kendra/conjunction.`
        : undefined,
    });
  }

  // 5. Adhi Yoga (Benefics Jupiter, Venus, Mercury in 6, 7, 8 from Moon or Lagna)
  const benefics: SevenPlanetId[] = ['Jupiter', 'Venus', 'Mercury'];
  const adhiFromMoon = benefics.filter((b) =>
    [6, 7, 8].includes(houseFrom(moon.signIndex, planets[b].signIndex))
  );
  if (adhiFromMoon.length >= 2) {
    yogas.push({
      id: 'adhi-moon',
      name: 'Chandra Adhi Yoga',
      sanskritName: 'चन्द्र अधियोग',
      category: 'Lunar Yoga',
      polarity: 'Benefic',
      strength: adhiFromMoon.length === 3 ? 'Strong' : 'Moderate',
      planets: ['Moon', ...adhiFromMoon],
      houses: adhiFromMoon.map((b) => planets[b].houseWholeSign),
      classicalRule: `Natural benefics (${adhiFromMoon.join(', ')}) occupy 6th, 7th, or 8th from Moon.`,
      interpretation:
        'Confers leadership, trustworthiness, command over adversaries, diplomatic polish, and sustained prosperity.',
    });
  }

  // 6. Solar Yogas: Veshi, Voshi, Ubhayachari
  const h2FromSun = (sun.signIndex + 1) % 12;
  const h12FromSun = (sun.signIndex + 11) % 12;
  const p2Sun = SEVEN_PLANETS.filter((p) => p !== 'Sun' && p !== 'Moon' && planets[p].signIndex === h2FromSun);
  const p12Sun = SEVEN_PLANETS.filter((p) => p !== 'Sun' && p !== 'Moon' && planets[p].signIndex === h12FromSun);
  if (p2Sun.length > 0 && p12Sun.length > 0) {
    yogas.push({
      id: 'ubhayachari',
      name: 'Ubhayachari Yoga',
      sanskritName: 'उभयचारी योग',
      category: 'Solar Yoga',
      polarity: 'Benefic',
      strength: 'Strong',
      planets: ['Sun', ...p2Sun, ...p12Sun],
      houses: [sun.houseWholeSign],
      classicalRule: `Planets occupy both 2nd (${p2Sun.join(', ')}) and 12th (${p12Sun.join(', ')}) from Sun.`,
      interpretation:
        'Grants balanced vitality, eloquent poise, royal/executive patronage, and harmonious support from peers.',
    });
  } else if (p2Sun.length > 0) {
    yogas.push({
      id: 'veshi',
      name: 'Veshi Yoga',
      sanskritName: 'वेशि योग',
      category: 'Solar Yoga',
      polarity: 'Benefic',
      strength: 'Moderate',
      planets: ['Sun', ...p2Sun],
      houses: [sun.houseWholeSign],
      classicalRule: `${p2Sun.join(', ')} in 2nd sign from Sun.`,
      interpretation: 'Fosters truthfulness, balanced temperament, steady enterprise, and clear vision.',
    });
  } else if (p12Sun.length > 0) {
    yogas.push({
      id: 'voshi',
      name: 'Voshi Yoga',
      sanskritName: 'वोशी योग',
      category: 'Solar Yoga',
      polarity: 'Benefic',
      strength: 'Moderate',
      planets: ['Sun', ...p12Sun],
      houses: [sun.houseWholeSign],
      classicalRule: `${p12Sun.join(', ')} in 12th sign from Sun.`,
      interpretation: 'Enhances learning, charity, technical skill, and quiet inner dignity.',
    });
  }

  // 7. Raja Yogas (Kendra lord + Trikona lord connection)
  const kendraHouses = [1, 4, 7, 10];
  const trikonaHouses = [1, 5, 9];
  const rajaSeen = new Set<string>();

  for (const kh of kendraHouses) {
    for (const th of trikonaHouses) {
      if (kh === th) continue;
      const kl = houseLords[kh];
      const tl = houseLords[th];
      if (kl === tl) {
        // Yogakaraka single planet ruling both Kendra and Trikona!
        const key = `yk-${kl}`;
        if (!rajaSeen.has(key)) {
          rajaSeen.add(key);
          yogas.push({
            id: key,
            name: `Yogakaraka Raja Yoga (${kl})`,
            sanskritName: 'योगकारक राजयोग',
            category: 'Raja Yoga',
            polarity: 'Benefic',
            strength: isOwnOrExalted(planets[kl]) ? 'Strong' : 'Moderate',
            planets: [kl],
            houses: [planets[kl].houseWholeSign],
            classicalRule: `${kl} simultaneously rules Kendra (H${kh}) and Trikona (H${th}) for ${SIGNS[ascSign].name} Lagna.`,
            interpretation:
              `${kl} acts as the chart's premier power-planet, uniting effort and grace to elevate status, authority, and life achievement.`,
          });
        }
        continue;
      }
      const pK = planets[kl];
      const pT = planets[tl];
      if (areConnected(pK, pT)) {
        const pairKey = [kl, tl].sort().join('-');
        if (!rajaSeen.has(pairKey)) {
          rajaSeen.add(pairKey);
          const isDharmaKarma = (kh === 10 && th === 9) || (kh === 9 && th === 10);
          yogas.push({
            id: `ry-${pairKey}`,
            name: isDharmaKarma
              ? `Dharma-Karmadhipati Raja Yoga (${kl}–${tl})`
              : `Raja Yoga (${kl}–${tl})`,
            sanskritName: isDharmaKarma ? 'धर्मकर्माधिपति योग' : 'राजयोग',
            category: 'Raja Yoga',
            polarity: 'Benefic',
            strength:
              !DUSTHANAS.includes(pK.houseWholeSign) && !DUSTHANAS.includes(pT.houseWholeSign)
                ? 'Strong'
                : 'Moderate',
            planets: [kl, tl],
            houses: [pK.houseWholeSign, pT.houseWholeSign],
            classicalRule: `Kendra lord ${kl} (H${kh}) and Trikona lord ${tl} (H${th}) form a mutual sambandh (conjunction, aspect, or exchange).`,
            interpretation: isDharmaKarma
              ? 'Unites righteous fortune (9th) with career action (10th), yielding high professional eminence, ethical authority, and lasting legacy.'
              : 'Links executive action (Kendra) with dharmic fortune (Trikona), conferring rise in stature, recognition, and influential achievement.',
          });
        }
      }
    }
  }

  // 8. Vipareeta Raja Yogas (Harsha: 6th lord in 6/8/12; Sarala: 8th lord in 6/8/12; Vimala: 12th lord in 6/8/12)
  const vipDefs: Array<{ h: number; name: string; sanskrit: string; desc: string }> = [
    { h: 6, name: 'Harsha Vipareeta Raja Yoga', sanskrit: 'हर्ष विपरीत राजयोग', desc: 'Overcomes rivals, debts, and health obstacles to achieve unexpected success and resilience.' },
    { h: 8, name: 'Sarala Vipareeta Raja Yoga', sanskrit: 'सरल विपरीत राजयोग', desc: 'Transforms sudden upheavals into fearless wisdom, longevity, and hidden windfalls.' },
    { h: 12, name: 'Vimala Vipareeta Raja Yoga', sanskrit: 'विमल विपरीत राजयोग', desc: 'Grants frugal independence, spiritual purity, foreign gains, and triumph over hidden losses.' },
  ];
  for (const v of vipDefs) {
    const lord = houseLords[v.h];
    const p = planets[lord];
    if (DUSTHANAS.includes(p.houseWholeSign)) {
      yogas.push({
        id: `vry-${v.h}`,
        name: v.name,
        sanskritName: v.sanskrit,
        category: 'Raja Yoga',
        polarity: 'Benefic',
        strength: p.houseWholeSign === v.h ? 'Strong' : 'Moderate',
        planets: [lord],
        houses: [p.houseWholeSign],
        classicalRule: `${v.h}th lord ${lord} is placed in Dusthana house ${p.houseWholeSign}.`,
        interpretation: v.desc,
      });
    }
  }

  // 9. Neecha Bhanga Raja Yoga (Debilitated planet cancellation)
  for (const pid of SEVEN_PLANETS) {
    const p = planets[pid];
    if (p.dignity !== 'Debilitated') continue;
    const signLord = SIGNS[p.signIndex].lord;
    const exaltLord = SIGNS[PLANET_META[pid].exaltedSign].lord;
    const reasons: string[] = [];

    if (KENDRAS.includes(planets[signLord].houseWholeSign)) {
      reasons.push(`Dispositor ${signLord} is in Kendra (H${planets[signLord].houseWholeSign}) from Lagna`);
    }
    if (KENDRAS.includes(houseFrom(moon.signIndex, planets[signLord].signIndex))) {
      reasons.push(`Dispositor ${signLord} is in Kendra from Moon`);
    }
    if (KENDRAS.includes(planets[exaltLord].houseWholeSign)) {
      reasons.push(`Exaltation lord ${exaltLord} is in Kendra from Lagna`);
    }
    if (planets[signLord].aspectsPlanets.includes(pid) || planets[signLord].signIndex === p.signIndex) {
      reasons.push(`Dispositor ${signLord} aspects/conjoins ${pid}`);
    }
    if (p.isVargottama || planets[pid].isRetrograde) {
      reasons.push(p.isVargottama ? `${pid} is Vargottama` : `${pid} is Retrograde`);
    }

    if (reasons.length > 0) {
      yogas.push({
        id: `nbry-${pid}`,
        name: `Neecha Bhanga Raja Yoga (${pid})`,
        sanskritName: 'नीचभंग राजयोग',
        category: 'Arishta & Cancellation',
        polarity: 'Benefic',
        strength: reasons.length >= 2 ? 'Strong' : 'Moderate',
        planets: [pid, signLord],
        houses: [p.houseWholeSign],
        classicalRule: `${pid} is debilitated in ${p.signName}, cancelled because: ${reasons.join('; ')}.`,
        interpretation:
          'Initial struggle or humility in this planet’s domain reverses dramatically with maturity, producing hard-won mastery and elevated success.',
        cancellationNote: reasons.join('; '),
      });
    }
  }

  // 10. Dhana Yogas (Wealth lords 2, 11 connected with 1, 5, 9)
  const wealthLords = [houseLords[2], houseLords[11]];
  const trineLords = [houseLords[1], houseLords[5], houseLords[9]];
  const dhanaSeen = new Set<string>();
  for (const wl of wealthLords) {
    for (const tl of trineLords) {
      if (wl === tl) continue;
      if (areConnected(planets[wl], planets[tl])) {
        const key = [wl, tl].sort().join('-');
        if (!dhanaSeen.has(key)) {
          dhanaSeen.add(key);
          yogas.push({
            id: `dhana-${key}`,
            name: `Dhana Yoga (${wl}–${tl})`,
            sanskritName: 'धन योग',
            category: 'Dhana Yoga',
            polarity: 'Benefic',
            strength: 'Strong',
            planets: [wl, tl],
            houses: [planets[wl].houseWholeSign, planets[tl].houseWholeSign],
            classicalRule: `Wealth lord (${wl}) connects with Trikona/Lagna lord (${tl}).`,
            interpretation:
              'Strong indicator of wealth accumulation, sound financial judgment, and prosperity activated during their Dashas.',
          });
        }
      }
    }
  }

  // 11. Lakshmi Yoga (9th lord in Kendra in own/exalted & strong Lagna lord)
  const l9 = planets[houseLords[9]];
  const l1 = planets[houseLords[1]];
  if (KENDRAS.includes(l9.houseWholeSign) && isOwnOrExalted(l9) && shadbala[l1.id as SevenPlanetId]?.isStrong) {
    yogas.push({
      id: 'lakshmi',
      name: 'Lakshmi Yoga',
      sanskritName: 'लक्ष्मी योग',
      category: 'Dhana Yoga',
      polarity: 'Benefic',
      strength: 'Strong',
      planets: [l9.id, l1.id],
      houses: [l9.houseWholeSign, l1.houseWholeSign],
      classicalRule: `9th lord ${l9.id} is in Kendra in ${l9.dignity} alongside a strong Lagna lord ${l1.id}.`,
      interpretation:
        'Classical yoga for abundant fortune, gracious leadership, refinement, and generous philanthropic wealth.',
    });
  }

  // 12. Saraswati Yoga (Jupiter, Venus, Mercury in 1, 2, 4, 5, 7, 9, 10, with strong Jupiter)
  const sarasHouses = [1, 2, 4, 5, 7, 9, 10];
  if (
    sarasHouses.includes(jupiter.houseWholeSign) &&
    sarasHouses.includes(venus.houseWholeSign) &&
    sarasHouses.includes(mercury.houseWholeSign) &&
    (isOwnOrExalted(jupiter) || shadbala.Jupiter.isStrong)
  ) {
    yogas.push({
      id: 'saraswati',
      name: 'Saraswati Yoga',
      sanskritName: 'सरस्वती योग',
      category: 'Special Yoga',
      polarity: 'Benefic',
      strength: 'Strong',
      planets: ['Jupiter', 'Venus', 'Mercury'],
      houses: [jupiter.houseWholeSign, venus.houseWholeSign, mercury.houseWholeSign],
      classicalRule: 'Jupiter, Venus, and Mercury occupy Kendras, Trikonas, or 2nd house with strong Jupiter.',
      interpretation:
        'Endows poetic/scholarly mastery, creative genius, eloquence, and recognition in arts, sciences, or philosophy.',
    });
  }

  // 13. Amala Yoga (Natural benefic alone or dominant in 10th from Lagna or Moon)
  const benIn10Lagna = benefics.filter((b) => planets[b].houseWholeSign === 10);
  const benIn10Moon = benefics.filter((b) => houseFrom(moon.signIndex, planets[b].signIndex) === 10);
  if (benIn10Lagna.length > 0 || benIn10Moon.length > 0) {
    const list = benIn10Lagna.length > 0 ? benIn10Lagna : benIn10Moon;
    yogas.push({
      id: 'amala',
      name: 'Amala Yoga',
      sanskritName: 'अमल योग',
      category: 'Special Yoga',
      polarity: 'Benefic',
      strength: 'Moderate',
      planets: list,
      houses: [10],
      classicalRule: `Natural benefic (${list.join(', ')}) occupies the 10th from ${benIn10Lagna.length > 0 ? 'Lagna' : 'Moon'}.`,
      interpretation:
        'Indicates ethical reputation, charitable conduct, and clean, respected professional standing.',
    });
  }

  // 14. Vasumati Yoga (All benefics in Upachayas 3,6,10,11 from Lagna or Moon)
  const allBen = isWaxingMoon ? (['Jupiter', 'Venus', 'Mercury', 'Moon'] as PlanetId[]) : (['Jupiter', 'Venus', 'Mercury'] as PlanetId[]);
  if (allBen.every((b) => UPACHAYAS.includes(planets[b].houseWholeSign))) {
    yogas.push({
      id: 'vasumati',
      name: 'Vasumati Yoga',
      sanskritName: 'वसुमती योग',
      category: 'Dhana Yoga',
      polarity: 'Benefic',
      strength: 'Strong',
      planets: allBen,
      houses: allBen.map((b) => planets[b].houseWholeSign),
      classicalRule: 'All natural benefics occupy Upachaya houses (3, 6, 10, 11) from Lagna.',
      interpretation: 'Promises self-reliant prosperity that steadily compounds over time.',
    });
  }

  // 15. Parivartana Yogas (Mutual Sign Exchange)
  const parivartanaSeen = new Set<string>();
  for (let i = 0; i < SEVEN_PLANETS.length; i++) {
    for (let j = i + 1; j < SEVEN_PLANETS.length; j++) {
      const pA = SEVEN_PLANETS[i];
      const pB = SEVEN_PLANETS[j];
      if (
        PLANET_META[pA].ownSigns.includes(planets[pB].signIndex) &&
        PLANET_META[pB].ownSigns.includes(planets[pA].signIndex)
      ) {
        const key = `${pA}-${pB}`;
        if (parivartanaSeen.has(key)) continue;
        parivartanaSeen.add(key);
        const hA = planets[pA].houseWholeSign;
        const hB = planets[pB].houseWholeSign;
        const hasDusthana = DUSTHANAS.includes(hA) || DUSTHANAS.includes(hB);
        const isDainya = hasDusthana;
        const isKahala = !isDainya && (hA === 3 || hB === 3);
        const kind = isDainya ? 'Dainya Parivartana' : isKahala ? 'Kahala Parivartana' : 'Maha Parivartana';

        yogas.push({
          id: `pariv-${key}`,
          name: `${kind} Yoga (${pA} ↔ ${pB})`,
          sanskritName: 'परिवर्तन योग',
          category: isDainya ? 'Mixed' === 'Mixed' ? 'Special Yoga' : 'Special Yoga' : 'Raja Yoga',
          polarity: isDainya ? 'Mixed' : 'Benefic',
          strength: isDainya ? 'Moderate' : 'Strong',
          planets: [pA, pB],
          houses: [hA, hB],
          classicalRule: `${pA} (in H${hA}) and ${pB} (in H${hB}) exchange each other's signs.`,
          interpretation: isDainya
            ? 'Creates intense karma linking house challenges with resourcefulness; requires mindful management of friction.'
            : 'Deeply strengthens both houses involved, binding their themes into mutual reinforcement and success.',
        });
      }
    }
  }

  // 16. Affliction Yogas: Guru-Chandal, Angarak, Grahan, Vish/Punarphoo
  if (jupiter.signIndex === rahu.signIndex || jupiter.signIndex === ketu.signIndex) {
    const node = jupiter.signIndex === rahu.signIndex ? 'Rahu' : 'Ketu';
    yogas.push({
      id: 'guru-chandal',
      name: `Guru–Chandal Yoga (Jupiter–${node})`,
      sanskritName: 'गुरु चाण्डाल योग',
      category: 'Special Yoga',
      polarity: 'Mixed',
      strength: 'Moderate',
      planets: ['Jupiter', node],
      houses: [jupiter.houseWholeSign],
      classicalRule: `Jupiter conjoins ${node} in ${jupiter.signName} (House ${jupiter.houseWholeSign}).`,
      interpretation:
        'Unconventional, iconoclastic thinker who questions orthodoxy; needs ethical discipline so ambition does not eclipse wisdom.',
    });
  }

  if (mars.signIndex === rahu.signIndex || mars.signIndex === ketu.signIndex) {
    const node = mars.signIndex === rahu.signIndex ? 'Rahu' : 'Ketu';
    yogas.push({
      id: 'angarak',
      name: `Angarak Yoga (Mars–${node})`,
      sanskritName: 'अंगारक योग',
      category: 'Dosha',
      polarity: 'Mixed',
      strength: 'Moderate',
      planets: ['Mars', node],
      houses: [mars.houseWholeSign],
      classicalRule: `Mars conjoins ${node} in ${mars.signName} (House ${mars.houseWholeSign}).`,
      interpretation:
        'Generates explosive drive, technical fearlessness, and sudden bursts of passion; channeling energy into structured physical or engineering discipline prevents impulsiveness.',
    });
  }

  if (moon.signIndex === saturn.signIndex) {
    yogas.push({
      id: 'vish-yoga',
      name: 'Vish / Punarphoo Yoga (Moon–Saturn)',
      sanskritName: 'विष / पुनर्भू योग',
      category: 'Special Yoga',
      polarity: 'Mixed',
      strength: 'Moderate',
      planets: ['Moon', 'Saturn'],
      houses: [moon.houseWholeSign],
      classicalRule: `Moon and Saturn conjoin in ${moon.signName} (House ${moon.houseWholeSign}).`,
      interpretation:
        'Produces deep emotional seriousness, cautious realism, and heavy early responsibility that matures into extraordinary endurance and philosophical poise.',
    });
  }

  // 17. Mangal (Kuja) Dosha + Exact Classical Cancellation
  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const mLagna = manglikHouses.includes(mars.houseWholeSign);
  const mMoon = manglikHouses.includes(houseFrom(moon.signIndex, mars.signIndex));
  const mVenus = manglikHouses.includes(houseFrom(venus.signIndex, mars.signIndex));
  if (mLagna || mMoon || mVenus) {
    const cancels: string[] = [];
    if (isOwnOrExalted(mars)) cancels.push(`Mars is in ${mars.dignity}`);
    if (mars.signIndex === 4 || mars.signIndex === 10) cancels.push(`Mars in ${mars.signName} (Leo/Aquarius exemption)`);
    if (mars.houseWholeSign === 2 && (mars.signIndex === 2 || mars.signIndex === 5)) cancels.push('Mars in 2nd in Gemini/Virgo');
    if (mars.houseWholeSign === 12 && (mars.signIndex === 1 || mars.signIndex === 6)) cancels.push('Mars in 12th in Taurus/Libra');
    if (mars.houseWholeSign === 4 && (mars.signIndex === 0 || mars.signIndex === 7)) cancels.push('Mars in 4th in Aries/Scorpio');
    if (mars.houseWholeSign === 7 && (mars.signIndex === 3 || mars.signIndex === 9)) cancels.push('Mars in 7th in Cancer/Capricorn');
    if (mars.houseWholeSign === 8 && (mars.signIndex === 8 || mars.signIndex === 11)) cancels.push('Mars in 8th in Sagittarius/Pisces');
    if (jupiter.aspectsPlanets.includes('Mars') || jupiter.signIndex === mars.signIndex) {
      cancels.push('Jupiter aspects or conjoins Mars');
    }

    const isCancelled = cancels.length > 0;
    yogas.push({
      id: 'mangal-dosha',
      name: isCancelled ? 'Mangal Dosha (Cancelled / Bhanga)' : 'Mangal (Kuja) Dosha',
      sanskritName: 'मंगल दोष',
      category: isCancelled ? 'Arishta & Cancellation' : 'Dosha',
      polarity: isCancelled ? 'Cancelled' : 'Malefic',
      strength: isCancelled ? 'Mild' : mLagna ? 'Strong' : 'Moderate',
      planets: ['Mars'],
      houses: [mars.houseWholeSign],
      classicalRule: `Mars in H${mars.houseWholeSign} from Lagna${mMoon ? `, H${houseFrom(moon.signIndex, mars.signIndex)} from Moon` : ''}${mVenus ? `, H${houseFrom(venus.signIndex, mars.signIndex)} from Venus` : ''}.`,
      interpretation: isCancelled
        ? `Technical Mangal Dosha placement exists, but classical exceptions neutralize partnership friction (${cancels.join('; ')}).`
        : 'Strong Martian intensity in relationship axes; favors partners with matching vitality, honest communication, and constructive anger management.',
      cancellationNote: isCancelled ? cancels.join('; ') : undefined,
    });
  }

  // 18. Kaal Sarp Dosha (All 7 planets hemmed strictly on one side of Rahu–Ketu axis)
  const rLon = rahu.siderealLongitude;
  const kLon = ketu.siderealLongitude;
  const normAngle = (a: number) => ((a % 360) + 360) % 360;
  const arcRK = normAngle(kLon - rLon);
  const allInRK = SEVEN_PLANETS.every((p) => {
    const d = normAngle(planets[p].siderealLongitude - rLon);
    return d > 0 && d < arcRK;
  });
  const allInKR = SEVEN_PLANETS.every((p) => {
    const d = normAngle(planets[p].siderealLongitude - kLon);
    return d > 0 && d < 360 - arcRK;
  });
  if (allInRK || allInKR) {
    const ksNames = [
      'Ananta', 'Kulika', 'Vasuki', 'Shankhapal', 'Padma', 'Mahapadma',
      'Takshak', 'Karkotak', 'Shankhachud', 'Ghatak', 'Vishdhar', 'Sheshnag',
    ];
    const ksType = ksNames[rahu.houseWholeSign - 1];
    yogas.push({
      id: 'kaal-sarp',
      name: `${ksType} Kaal Sarp Yoga`,
      sanskritName: 'कालसर्प योग',
      category: 'Dosha',
      polarity: 'Mixed',
      strength: 'Moderate',
      planets: ['Rahu', 'Ketu'],
      houses: [rahu.houseWholeSign, ketu.houseWholeSign],
      classicalRule: `All seven classical planets lie within one hemisphere between Rahu (H${rahu.houseWholeSign}) and Ketu (H${ketu.houseWholeSign}).`,
      interpretation:
        'Concentrates karmic destiny along a single axis, often bringing dramatic turning points, intense focus, and remarkable late-life rise after initial testing.',
    });
  }

  // 19. Pitra Dosha (Sun afflicted by Rahu/Ketu or 9th house/lord afflicted by Saturn/Rahu)
  const sunWithNode = sun.signIndex === rahu.signIndex || sun.signIndex === ketu.signIndex;
  const l9Node = l9.signIndex === rahu.signIndex || l9.signIndex === ketu.signIndex;
  if (sunWithNode || (sun.signIndex === saturn.signIndex && l9Node)) {
    yogas.push({
      id: 'pitra-dosha',
      name: 'Pitra Dosha',
      sanskritName: 'पितृ दोष',
      category: 'Dosha',
      polarity: 'Mixed',
      strength: sunWithNode ? 'Moderate' : 'Mild',
      planets: sunWithNode ? ['Sun', sun.signIndex === rahu.signIndex ? 'Rahu' : 'Ketu'] : ['Sun', 'Saturn'],
      houses: [sun.houseWholeSign],
      classicalRule: 'Luminaries or 9th house axis conjoined with Rahu/Ketu.',
      interpretation:
        'Highlights unresolved ancestral duties or paternal expectations; honoring lineage, charity, and service turns karmic pressure into strong spiritual protection.',
    });
  }

  // 20. Parivartana Yogas (Mutual Sign Exchange between two house lords)
  const parivSeen = new Set<string>();
  const dusthanasSet = new Set([6, 8, 12]);
  for (let h1 = 1; h1 <= 12; h1++) {
    const lA = houseLords[h1];
    const signA = (ascSign + h1 - 1) % 12;
    for (let h2 = h1 + 1; h2 <= 12; h2++) {
      const lB = houseLords[h2];
      if (lA === lB) continue;
      const signB = (ascSign + h2 - 1) % 12;
      if (planets[lA].signIndex === signB && planets[lB].signIndex === signA) {
        const key = `${lA}-${lB}-${h1}-${h2}`;
        if (parivSeen.has(key)) continue;
        parivSeen.add(key);

        const isDainya = dusthanasSet.has(h1) || dusthanasSet.has(h2);
        const isKahala = !isDainya && (h1 === 3 || h2 === 3);
        const typeName = isDainya
          ? `Dainya Parivartana (${h1}–${h2} Exchange)`
          : isKahala
            ? `Kahala Parivartana (${h1}–${h2} Exchange)`
            : `Maha Parivartana Yoga (${h1}–${h2} Exchange)`;
        yogas.push({
          id: `pariv-${h1}-${h2}`,
          name: typeName,
          sanskritName: isDainya ? 'दैन्य परिवर्तन योग' : isKahala ? 'काहल परिवर्तन योग' : 'महा परिवर्तन योग',
          category: isDainya ? 'Dosha' : 'Raja Yoga',
          polarity: isDainya ? 'Mixed' : 'Benefic',
          strength: !isDainya ? 'Strong' : 'Moderate',
          planets: [lA, lB],
          houses: [h1, h2],
          classicalRule: `House ${h1} lord (${lA}) and House ${h2} lord (${lB}) occupy each other's signs.`,
          interpretation: isDainya
            ? 'Exchanging an auspicious house with a 6/8/12 sector brings alternating tests and eventual resilience through perseverance.'
            : 'Mutual sign exchange forms one of Jyotish’s strongest bridges — both houses powerfully nourish and fulfill one another.',
        });
      }
    }
  }

  // 21. Chandra-Mangala Yoga (Moon + Mars conjunction or mutual 7th)
  if (moon.signIndex === mars.signIndex || houseFrom(moon.signIndex, mars.signIndex) === 7) {
    yogas.push({
      id: 'chandra-mangala',
      name: 'Chandra-Mangala Yoga',
      sanskritName: 'चन्द्र-मंगल योग',
      category: 'Dhana Yoga',
      polarity: 'Benefic',
      strength: shadbala.Moon.isStrong && shadbala.Mars.isStrong ? 'Strong' : 'Moderate',
      planets: ['Moon', 'Mars'],
      houses: [moon.houseWholeSign, mars.houseWholeSign],
      classicalRule: 'Moon and Mars conjoin or mutually aspect in 1–7 axis.',
      interpretation:
        'Unites emotional drive with fearless initiative; fuels financial resourcefulness, enterprise, and decisive leadership.',
    });
  }

  // 22. Subha Kartari Yoga on Ascendant (natural benefics in both H2 and H12 without malefic affliction)
  const isNaturalBenId = (p: PlanetId) =>
    p === 'Jupiter' || p === 'Venus' || p === 'Mercury' || (p === 'Moon' && isWaxingMoon);
  const allPlanetIds = Object.keys(planets) as PlanetId[];
  const h2Planets = allPlanetIds.filter((p) => planets[p].houseWholeSign === 2);
  const h12Planets = allPlanetIds.filter((p) => planets[p].houseWholeSign === 12);
  if (
    h2Planets.length > 0 &&
    h12Planets.length > 0 &&
    h2Planets.every(isNaturalBenId) &&
    h12Planets.every(isNaturalBenId)
  ) {
    yogas.push({
      id: 'subha-kartari-lagna',
      name: 'Subha Kartari Yoga (on Ascendant)',
      sanskritName: 'शुभ कर्तरी योग',
      category: 'Special Yoga',
      polarity: 'Benefic',
      strength: 'Strong',
      planets: [...h2Planets, ...h12Planets],
      houses: [1, 2, 12],
      classicalRule: `Lagna is flanked cleanly by benefics in 2nd (${h2Planets.join(', ')}) and 12th (${h12Planets.join(', ')}).`,
      interpretation:
        'Surrounds the native’s life path with protective support, calm dignity, and timely help during key transitions.',
    });
  }

  // Annotate planets whose Bhava Chalit (Sripati cusp) house diverges from Rashi whole-sign house
  return yogas.map((y) => {
    const shifted = y.planets.filter(
      (p) => planets[p].houseBhavaChalit !== planets[p].houseWholeSign
    );
    if (shifted.length === 0) return y;
    const shiftText = shifted
      .map((p) => `${p} H${planets[p].houseWholeSign}->Chalit H${planets[p].houseBhavaChalit}`)
      .join(', ');
    return {
      ...y,
      interpretation: `${y.interpretation} (Bhava Chalit cusp note: ${shiftText}.)`,
    };
  });
}
