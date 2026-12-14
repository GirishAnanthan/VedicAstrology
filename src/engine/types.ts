export type PlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export type SevenPlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn';

export type AyanamshaType =
  | 'lahiri'
  | 'kp'
  | 'raman'
  | 'yukteshwar'
  | 'true_citra'
  | 'pushya_paksha'
  | 'fagan_bradley'
  | 'surya_siddhanta';

export interface KrantisamyaPair {
  planetA: PlanetId;
  planetB: PlanetId;
  kind: 'Parallel' | 'Contra-Parallel';
  declinationA: number;
  declinationB: number;
  orb: number;
  interpretation: string;
}

export type HouseSystemType = 'whole_sign' | 'sripati';

export type VargaId =
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D7'
  | 'D9'
  | 'D10'
  | 'D12'
  | 'D16'
  | 'D20'
  | 'D24'
  | 'D27'
  | 'D30'
  | 'D40'
  | 'D45'
  | 'D60';

export type DignityType =
  | 'Exalted'
  | 'Moolatrikona'
  | 'Own Sign'
  | 'Great Friend'
  | 'Friend'
  | 'Neutral'
  | 'Enemy'
  | 'Great Enemy'
  | 'Debilitated';

export type BaladiAvastha = 'Bala' | 'Kumara' | 'Yuva' | 'Vriddha' | 'Mrita';
export type JagradadiAvastha = 'Jagrat' | 'Swapna' | 'Sushupti';

export interface BirthInput {
  id?: string;
  name: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm:ss or HH:mm
  latitude: number;
  longitude: number;
  timezoneOffsetMinutes: number; // e.g., +330 for IST
  timezoneName?: string;
  elevationMeters?: number;
  placeName: string;
  ayanamsha?: AyanamshaType;
  houseSystem?: HouseSystemType;
  useTrueNode?: boolean;
  useTopocentricMoon?: boolean;
  birthTimeUncertain?: boolean;
  dashaYearDays?: 365.2425 | 360;
  gender?: 'male' | 'female' | 'other';
}

export interface PlanetPosition {
  id: PlanetId;
  sanskritName: string;
  abbr: string;
  tropicalLongitude: number; // 0..360
  siderealLongitude: number; // 0..360
  latitude: number;
  speed: number; // deg/day
  declination: number;
  isRetrograde: boolean;
  isCombust: boolean;
  combustOrb: number | null;
  signIndex: number; // 0..11 (0 = Aries/Mesha)
  signName: string;
  signSanskrit: string;
  degreeInSign: number; // 0..30
  houseWholeSign: number; // 1..12
  houseBhavaChalit: number; // 1..12
  nakshatraIndex: number; // 0..26
  nakshatraName: string;
  nakshatraLord: PlanetId;
  nakshatraPada: number; // 1..4
  subLord: PlanetId; // KP Sub-Lord
  subSubLord: PlanetId; // KP Pratyantar Sub-Lord
  dignity: DignityType;
  naturalRelation: 'Friend' | 'Neutral' | 'Enemy' | 'Own';
  temporalRelation: 'Friend' | 'Enemy' | 'Own';
  baladiAvastha: BaladiAvastha;
  jagradadiAvastha: JagradadiAvastha;
  isVargottama: boolean;
  isPushkaraNavamsha: boolean;
  isPushkaraBhaga: boolean;
  isGandanta: boolean;
  planetWarWinner?: PlanetId;
  planetWarLoser?: PlanetId;
  housesRuled: number[]; // 1..12
  functionalNature: 'Yogakaraka' | 'Benefic' | 'Neutral' | 'Malefic' | 'Maraka';
  aspectsHouses: number[]; // 1..12 (Parashari full aspects)
  aspectsPlanets: PlanetId[];
  jaiminiKaraka?: string; // AK, AmK, BK, MK, PK, GK, DK
}

export interface BhavaCusp {
  house: number; // 1..12
  signIndex: number; // 0..11 (whole sign)
  cuspLongitude: number; // Sripati Bhava Madhya
  startLongitude: number; // Bhava Sandhi start
  endLongitude: number; // Bhava Sandhi end
  lord: PlanetId;
  lordSignIndex: number;
  lordHouse: number;
  occupants: PlanetId[];
  aspectingPlanets: PlanetId[];
  savBindus: number;
}

export interface UpagrahaPosition {
  name: string;
  sanskritName: string;
  longitude: number;
  signIndex: number;
  degreeInSign: number;
  house: number;
  nakshatraName: string;
}

export interface PanchangInfo {
  vara: { name: string; sanskrit: string; lord: PlanetId };
  tithi: {
    index: number; // 1..30
    name: string;
    paksha: 'Shukla' | 'Krishna';
    lord: PlanetId;
    percentRemaining: number;
    category: 'Nanda' | 'Bhadra' | 'Jaya' | 'Rikta' | 'Purna';
  };
  nakshatra: {
    index: number;
    name: string;
    lord: PlanetId;
    pada: number;
    percentRemaining: number;
    gana: 'Deva' | 'Manushya' | 'Rakshasa';
    nadi: 'Adi' | 'Madhya' | 'Antya';
    yoni: string;
    varna: string;
  };
  yoga: {
    index: number; // 0..26
    name: string;
    quality: 'Auspicious' | 'Mixed' | 'Inauspicious';
    percentRemaining: number;
  };
  karana: {
    name: string;
    type: 'Movable' | 'Fixed';
    percentRemaining: number;
  };
  sunrise: string | null;
  sunset: string | null;
  moonrise: string | null;
  rahuKalam: string | null;
  yamaganda: string | null;
  gulikaKalam: string | null;
  abhijitMuhurta: string | null;
  brahmaMuhurta: string | null;
  horaLord: PlanetId;
  sunSign: string;
  moonSign: string;
}

export interface DashaNode {
  planet: PlanetId;
  level: 1 | 2 | 3 | 4; // MD, AD, PD, SD
  startDate: Date;
  endDate: Date;
  years: number;
  isCurrent: boolean;
  children?: DashaNode[];
}

export interface YoginiDashaNode {
  yogini: string;
  planet: PlanetId;
  startDate: Date;
  endDate: Date;
  years: number;
  isCurrent: boolean;
  children?: YoginiDashaNode[];
}

export interface CharaDashaNode {
  signIndex: number;
  signName: string;
  signSanskrit: string;
  startDate: Date;
  endDate: Date;
  years: number;
  isCurrent: boolean;
}

export interface ShadbalaEntry {
  planet: SevenPlanetId;
  sthanaBala: {
    uchcha: number;
    saptavargaja: number;
    ojhayugma: number;
    kendradi: number;
    drekkana: number;
    total: number;
  };
  digBala: number;
  kalaBala: {
    nathonnatha: number;
    paksha: number;
    tribhaga: number;
    abdaMasaDinaHora: number;
    ayana: number;
    yuddha: number;
    total: number;
  };
  cheshtaBala: number;
  naisargikaBala: number;
  drikBala: number;
  totalVirupas: number;
  totalRupas: number;
  requiredRupas: number;
  ratio: number;
  isStrong: boolean;
  ishtaPhala: number;
  kashtaPhala: number;
}

export interface BhavaBalaEntry {
  house: number;
  bhavadhipatiBala: number;
  bhavaDigBala: number;
  bhavaDrishtiBala: number;
  totalVirupas: number;
  totalRupas: number;
}

export interface AshtakavargaData {
  bhinna: Record<SevenPlanetId, number[]>; // 12 values per planet (index 0 = Aries)
  bhinnaMatrices: Record<SevenPlanetId, Record<SevenPlanetId | 'Ascendant', number[]>>; // 12 values per contributor
  sarva: number[]; // 12 values (sum of 7 BAVs, total = 337)
  trikonaReduced: Record<SevenPlanetId, number[]>;
  ekadhipatyaReduced: Record<SevenPlanetId, number[]>;
}

export interface YogaMatch {
  id: string;
  name: string;
  sanskritName: string;
  category:
    | 'Pancha Mahapurusha'
    | 'Raja Yoga'
    | 'Dhana Yoga'
    | 'Lunar Yoga'
    | 'Solar Yoga'
    | 'Special Yoga'
    | 'Dosha'
    | 'Arishta & Cancellation';
  polarity: 'Benefic' | 'Malefic' | 'Mixed' | 'Cancelled';
  strength: 'Strong' | 'Moderate' | 'Mild';
  planets: PlanetId[];
  houses: number[];
  classicalRule: string;
  interpretation: string;
  cancellationNote?: string;
}

export interface VargaChart {
  id: VargaId;
  name: string;
  sanskritName: string;
  domain: string;
  ascendantSignIndex: number;
  ascendantDegree: number;
  planetSigns: Record<PlanetId, number>; // 0..11
}

export interface VimshopakaScore {
  planet: SevenPlanetId;
  shadvarga: number; // /20
  saptavarga: number; // /20
  dashavarga: number; // /20
  shodashvarga: number; // /20
}

export interface KundaliChart {
  input: BirthInput;
  julianDayUT: number;
  ayanamshaName: string;
  ayanamshaValue: number;
  siderealTimeHours: number;
  ascendant: {
    tropicalLongitude: number;
    siderealLongitude: number;
    signIndex: number;
    signName: string;
    signSanskrit: string;
    degreeInSign: number;
    nakshatraIndex: number;
    nakshatraName: string;
    nakshatraLord: PlanetId;
    nakshatraPada: number;
    lord: PlanetId;
  };
  mcLongitude: number;
  planets: Record<PlanetId, PlanetPosition>;
  planetList: PlanetPosition[];
  bhavas: BhavaCusp[];
  upagrahas: UpagrahaPosition[];
  specialLagnas: {
    arudhaLagna: number; // signIndex 0..11
    upapadaLagna: number; // signIndex 0..11
    horaLagna: number; // longitude
    ghatiLagna: number; // longitude
    karakamshaSign: number; // signIndex 0..11
  };
  panchang: PanchangInfo;
  vargas: Record<VargaId, VargaChart>;
  vimshopaka: Record<SevenPlanetId, VimshopakaScore>;
  shadbala: Record<SevenPlanetId, ShadbalaEntry>;
  bhavabala: BhavaBalaEntry[];
  ashtakavarga: AshtakavargaData;
  vimshottariDashas: DashaNode[];
  yoginiDashas: YoginiDashaNode[];
  charaDashas: CharaDashaNode[];
  yogas: YogaMatch[];
  jaiminiKarakas: Array<{
    karaka: string;
    fullName: string;
    planet: PlanetId;
    degreeInSign: number;
    meaning: string;
  }>;
  krantisamya?: KrantisamyaPair[];
  sadeSati: {
    active: boolean;
    phase: 'None' | 'Rising (12th)' | 'Peak (1st)' | 'Setting (2nd)' | 'Ashtama Shani (8th)' | 'Kantaka Shani (4th)';
    saturnTransitSign: string;
    interpretation: string;
  };
}
