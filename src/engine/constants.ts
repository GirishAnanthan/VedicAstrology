import type { PlanetId, SevenPlanetId, VargaId } from './types';

export const SEVEN_PLANETS: SevenPlanetId[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export const ALL_PLANETS: PlanetId[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

export interface SignMeta {
  index: number;
  name: string;
  sanskrit: string;
  devanagari: string;
  symbol: string;
  lord: PlanetId;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  tatva: 'Agni' | 'Prithvi' | 'Vayu' | 'Jala';
  modality: 'Movable' | 'Fixed' | 'Dual';
  sanskritModality: 'Chara' | 'Sthira' | 'Dwiswabhava';
  gender: 'Odd' | 'Even';
  direction: string;
  bodyPart: string;
}

export const SIGNS: SignMeta[] = [
  { index: 0, name: 'Aries', sanskrit: 'Mesha', devanagari: 'मेष', symbol: '♈', lord: 'Mars', element: 'Fire', tatva: 'Agni', modality: 'Movable', sanskritModality: 'Chara', gender: 'Odd', direction: 'East', bodyPart: 'Head & Brain' },
  { index: 1, name: 'Taurus', sanskrit: 'Vrishabha', devanagari: 'वृषभ', symbol: '♉', lord: 'Venus', element: 'Earth', tatva: 'Prithvi', modality: 'Fixed', sanskritModality: 'Sthira', gender: 'Even', direction: 'South', bodyPart: 'Face, Throat & Neck' },
  { index: 2, name: 'Gemini', sanskrit: 'Mithuna', devanagari: 'मिथुन', symbol: '♊', lord: 'Mercury', element: 'Air', tatva: 'Vayu', modality: 'Dual', sanskritModality: 'Dwiswabhava', gender: 'Odd', direction: 'West', bodyPart: 'Shoulders, Arms & Lungs' },
  { index: 3, name: 'Cancer', sanskrit: 'Karka', devanagari: 'कर्क', symbol: '♋', lord: 'Moon', element: 'Water', tatva: 'Jala', modality: 'Movable', sanskritModality: 'Chara', gender: 'Even', direction: 'North', bodyPart: 'Chest, Heart & Stomach' },
  { index: 4, name: 'Leo', sanskrit: 'Simha', devanagari: 'सिंह', symbol: '♌', lord: 'Sun', element: 'Fire', tatva: 'Agni', modality: 'Fixed', sanskritModality: 'Sthira', gender: 'Odd', direction: 'East', bodyPart: 'Upper Abdomen & Spine' },
  { index: 5, name: 'Virgo', sanskrit: 'Kanya', devanagari: 'कन्या', symbol: '♍', lord: 'Mercury', element: 'Earth', tatva: 'Prithvi', modality: 'Dual', sanskritModality: 'Dwiswabhava', gender: 'Even', direction: 'South', bodyPart: 'Digestive Tract & Waist' },
  { index: 6, name: 'Libra', sanskrit: 'Tula', devanagari: 'तुला', symbol: '♎', lord: 'Venus', element: 'Air', tatva: 'Vayu', modality: 'Movable', sanskritModality: 'Chara', gender: 'Odd', direction: 'West', bodyPart: 'Kidneys & Lower Back' },
  { index: 7, name: 'Scorpio', sanskrit: 'Vrishchika', devanagari: 'वृश्चिक', symbol: '♏', lord: 'Mars', element: 'Water', tatva: 'Jala', modality: 'Fixed', sanskritModality: 'Sthira', gender: 'Even', direction: 'North', bodyPart: 'Pelvis & Reproductive System' },
  { index: 8, name: 'Sagittarius', sanskrit: 'Dhanu', devanagari: 'धनु', symbol: '♐', lord: 'Jupiter', element: 'Fire', tatva: 'Agni', modality: 'Dual', sanskritModality: 'Dwiswabhava', gender: 'Odd', direction: 'East', bodyPart: 'Hips & Thighs' },
  { index: 9, name: 'Capricorn', sanskrit: 'Makara', devanagari: 'मकर', symbol: '♑', lord: 'Saturn', element: 'Earth', tatva: 'Prithvi', modality: 'Movable', sanskritModality: 'Chara', gender: 'Even', direction: 'South', bodyPart: 'Knees & Bones' },
  { index: 10, name: 'Aquarius', sanskrit: 'Kumbha', devanagari: 'कुम्भ', symbol: '♒', lord: 'Saturn', element: 'Air', tatva: 'Vayu', modality: 'Fixed', sanskritModality: 'Sthira', gender: 'Odd', direction: 'West', bodyPart: 'Calves & Ankles' },
  { index: 11, name: 'Pisces', sanskrit: 'Meena', devanagari: 'मीन', symbol: '♓', lord: 'Jupiter', element: 'Water', tatva: 'Jala', modality: 'Dual', sanskritModality: 'Dwiswabhava', gender: 'Even', direction: 'North', bodyPart: 'Feet & Lymphatic System' },
];

export interface PlanetMeta {
  id: PlanetId;
  sanskrit: string;
  devanagari: string;
  abbr: string;
  symbol: string;
  color: string;
  naturalNature: 'Benefic' | 'Malefic' | 'Conditional';
  ownSigns: number[];
  exaltedSign: number;
  deepExaltDeg: number; // absolute longitude 0..360
  debilitatedSign: number;
  deepDebilDeg: number;
  moolatrikonaSign: number;
  moolatrikonaRange: [number, number]; // degree in sign
  combustOrb: number | null;
  combustRetroOrb?: number;
  digBalaHouse: number;
  naisargikaBala: number; // Virupas
  requiredShadbalaRupas: number;
  vimshottariYears: number;
  karakatva: string;
}

export const PLANET_META: Record<PlanetId, PlanetMeta> = {
  Sun: {
    id: 'Sun',
    sanskrit: 'Surya',
    devanagari: 'सूर्य',
    abbr: 'Su',
    symbol: '☉',
    color: '#B8541A',
    naturalNature: 'Malefic',
    ownSigns: [4],
    exaltedSign: 0,
    deepExaltDeg: 10,
    debilitatedSign: 6,
    deepDebilDeg: 190,
    moolatrikonaSign: 4,
    moolatrikonaRange: [0, 20],
    combustOrb: null,
    digBalaHouse: 10,
    naisargikaBala: 60.0,
    requiredShadbalaRupas: 6.5,
    vimshottariYears: 6,
    karakatva: 'Soul (Atman), Father, Authority, Vitality, Government, Dharma',
  },
  Moon: {
    id: 'Moon',
    sanskrit: 'Chandra',
    devanagari: 'चन्द्र',
    abbr: 'Mo',
    symbol: '☽',
    color: '#2B5B84',
    naturalNature: 'Conditional',
    ownSigns: [3],
    exaltedSign: 1,
    deepExaltDeg: 33,
    debilitatedSign: 7,
    deepDebilDeg: 213,
    moolatrikonaSign: 1,
    moolatrikonaRange: [3, 30],
    combustOrb: 12,
    digBalaHouse: 4,
    naisargikaBala: 51.43,
    requiredShadbalaRupas: 6.0,
    vimshottariYears: 10,
    karakatva: 'Mind (Manas), Mother, Emotions, Home, Public, Fluids',
  },
  Mars: {
    id: 'Mars',
    sanskrit: 'Mangala',
    devanagari: 'मंगल',
    abbr: 'Ma',
    symbol: '♂',
    color: '#A83226',
    naturalNature: 'Malefic',
    ownSigns: [0, 7],
    exaltedSign: 9,
    deepExaltDeg: 298,
    debilitatedSign: 3,
    deepDebilDeg: 118,
    moolatrikonaSign: 0,
    moolatrikonaRange: [0, 12],
    combustOrb: 17,
    digBalaHouse: 10,
    naisargikaBala: 17.14,
    requiredShadbalaRupas: 5.0,
    vimshottariYears: 7,
    karakatva: 'Courage, Siblings, Land, Property, Surgery, Engineering, Drive',
  },
  Mercury: {
    id: 'Mercury',
    sanskrit: 'Budha',
    devanagari: 'बुध',
    abbr: 'Me',
    symbol: '☿',
    color: '#1E6F5C',
    naturalNature: 'Conditional',
    ownSigns: [2, 5],
    exaltedSign: 5,
    deepExaltDeg: 165,
    debilitatedSign: 11,
    deepDebilDeg: 345,
    moolatrikonaSign: 5,
    moolatrikonaRange: [15, 20],
    combustOrb: 14,
    combustRetroOrb: 12,
    digBalaHouse: 1,
    naisargikaBala: 25.71,
    requiredShadbalaRupas: 7.0,
    vimshottariYears: 17,
    karakatva: 'Intellect (Buddhi), Speech, Commerce, Writing, Analysis, Maternal Uncle',
  },
  Jupiter: {
    id: 'Jupiter',
    sanskrit: 'Guru',
    devanagari: 'गुरु',
    abbr: 'Ju',
    symbol: '♃',
    color: '#9C6D19',
    naturalNature: 'Benefic',
    ownSigns: [8, 11],
    exaltedSign: 3,
    deepExaltDeg: 95,
    debilitatedSign: 9,
    deepDebilDeg: 275,
    moolatrikonaSign: 8,
    moolatrikonaRange: [0, 10],
    combustOrb: 11,
    digBalaHouse: 1,
    naisargikaBala: 34.29,
    requiredShadbalaRupas: 6.5,
    vimshottariYears: 16,
    karakatva: 'Wisdom, Dharma, Children, Wealth, Guru, Grace, Higher Law',
  },
  Venus: {
    id: 'Venus',
    sanskrit: 'Shukra',
    devanagari: 'शुक्र',
    abbr: 'Ve',
    symbol: '♀',
    color: '#8E3A6D',
    naturalNature: 'Benefic',
    ownSigns: [1, 6],
    exaltedSign: 11,
    deepExaltDeg: 357,
    debilitatedSign: 5,
    deepDebilDeg: 177,
    moolatrikonaSign: 6,
    moolatrikonaRange: [0, 15],
    combustOrb: 10,
    combustRetroOrb: 8,
    digBalaHouse: 4,
    naisargikaBala: 42.86,
    requiredShadbalaRupas: 5.5,
    vimshottariYears: 20,
    karakatva: 'Love, Marriage, Arts, Luxury, Vehicles, Refinement, Vitality',
  },
  Saturn: {
    id: 'Saturn',
    sanskrit: 'Shani',
    devanagari: 'शनि',
    abbr: 'Sa',
    symbol: '♄',
    color: '#3A435E',
    naturalNature: 'Malefic',
    ownSigns: [9, 10],
    exaltedSign: 6,
    deepExaltDeg: 200,
    debilitatedSign: 0,
    deepDebilDeg: 20,
    moolatrikonaSign: 10,
    moolatrikonaRange: [0, 20],
    combustOrb: 15,
    digBalaHouse: 7,
    naisargikaBala: 8.57,
    requiredShadbalaRupas: 5.0,
    vimshottariYears: 19,
    karakatva: 'Karma, Discipline, Longevity, Service, Sorrow, Endurance, Masses',
  },
  Rahu: {
    id: 'Rahu',
    sanskrit: 'Rahu',
    devanagari: 'राहु',
    abbr: 'Ra',
    symbol: '☊',
    color: '#544675',
    naturalNature: 'Malefic',
    ownSigns: [10], // Co-lord of Aquarius per classical texts
    exaltedSign: 1, // Taurus (or Gemini per some traditions)
    deepExaltDeg: 50,
    debilitatedSign: 7,
    deepDebilDeg: 230,
    moolatrikonaSign: 2,
    moolatrikonaRange: [0, 20],
    combustOrb: null,
    digBalaHouse: 10,
    naisargikaBala: 0,
    requiredShadbalaRupas: 0,
    vimshottariYears: 18,
    karakatva: 'Worldly Desire, Innovation, Foreign Lands, Amplification, Illusion',
  },
  Ketu: {
    id: 'Ketu',
    sanskrit: 'Ketu',
    devanagari: 'केतु',
    abbr: 'Ke',
    symbol: '☋',
    color: '#6A5344',
    naturalNature: 'Malefic',
    ownSigns: [7], // Co-lord of Scorpio
    exaltedSign: 7, // Scorpio (or Sagittarius)
    deepExaltDeg: 230,
    debilitatedSign: 1,
    deepDebilDeg: 50,
    moolatrikonaSign: 8,
    moolatrikonaRange: [0, 20],
    combustOrb: null,
    digBalaHouse: 12,
    naisargikaBala: 0,
    requiredShadbalaRupas: 0,
    vimshottariYears: 7,
    karakatva: 'Moksha, Detachment, Intuition, Past-Life Mastery, Occult, Research',
  },
};

// Natural Friendship Matrix (BPHS Chapter 3)
export const NATURAL_RELATIONSHIP: Record<
  SevenPlanetId,
  { friends: SevenPlanetId[]; neutral: SevenPlanetId[]; enemies: SevenPlanetId[] }
> = {
  Sun: {
    friends: ['Moon', 'Mars', 'Jupiter'],
    neutral: ['Mercury'],
    enemies: ['Venus', 'Saturn'],
  },
  Moon: {
    friends: ['Sun', 'Mercury'],
    neutral: ['Mars', 'Jupiter', 'Venus', 'Saturn'],
    enemies: [],
  },
  Mars: {
    friends: ['Sun', 'Moon', 'Jupiter'],
    neutral: ['Venus', 'Saturn'],
    enemies: ['Mercury'],
  },
  Mercury: {
    friends: ['Sun', 'Venus'],
    neutral: ['Mars', 'Jupiter', 'Saturn'],
    enemies: ['Moon'],
  },
  Jupiter: {
    friends: ['Sun', 'Moon', 'Mars'],
    neutral: ['Saturn'],
    enemies: ['Mercury', 'Venus'],
  },
  Venus: {
    friends: ['Mercury', 'Saturn'],
    neutral: ['Mars', 'Jupiter'],
    enemies: ['Sun', 'Moon'],
  },
  Saturn: {
    friends: ['Mercury', 'Venus'],
    neutral: ['Jupiter'],
    enemies: ['Sun', 'Moon', 'Mars'],
  },
};

export interface NakshatraMeta {
  index: number;
  name: string;
  devanagari: string;
  lord: PlanetId;
  deity: string;
  symbol: string;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  nadi: 'Adi' | 'Madhya' | 'Antya';
  yoni: string;
  yoniAnimal: string;
  yoniGender: 'Male' | 'Female';
  varna: 'Brahmin' | 'Kshatriya' | 'Vaishya' | 'Shudra';
  quality: string;
  padas: [number, number, number, number]; // Navamsha sign indices 0..11
  essence: string;
}

const RAW_NAKSHATRAS: Array<Omit<NakshatraMeta, 'index' | 'padas'>> = [
  { name: 'Ashwini', devanagari: 'अश्विनी', lord: 'Ketu', deity: 'Ashwini Kumaras', symbol: 'Horse Head', gana: 'Deva', nadi: 'Adi', yoni: 'Horse (M)', yoniAnimal: 'Horse', yoniGender: 'Male', varna: 'Vaishya', quality: 'Kshipra (Swift)', essence: 'Healing, swift action, pioneering vitality, miraculous recovery.' },
  { name: 'Bharani', devanagari: 'भरणी', lord: 'Venus', deity: 'Yama', symbol: 'Yoni', gana: 'Manushya', nadi: 'Madhya', yoni: 'Elephant (M)', yoniAnimal: 'Elephant', yoniGender: 'Male', varna: 'Shudra', quality: 'Ugra (Fierce)', essence: 'Bearing responsibility, transformation, creative restraint, dharma.' },
  { name: 'Krittika', devanagari: 'कृत्तिका', lord: 'Sun', deity: 'Agni', symbol: 'Razor / Flame', gana: 'Rakshasa', nadi: 'Antya', yoni: 'Sheep (F)', yoniAnimal: 'Sheep', yoniGender: 'Female', varna: 'Brahmin', quality: 'Mishra (Mixed)', essence: 'Purifying fire, incisive intellect, leadership, sharp truth.' },
  { name: 'Rohini', devanagari: 'रोहिणी', lord: 'Moon', deity: 'Brahma / Prajapati', symbol: 'Ox Cart / Chariot', gana: 'Manushya', nadi: 'Antya', yoni: 'Serpent (M)', yoniAnimal: 'Serpent', yoniGender: 'Male', varna: 'Shudra', quality: 'Dhruva (Fixed)', essence: 'Fertility, beauty, magnetic growth, artistic abundance.' },
  { name: 'Mrigashira', devanagari: 'मृगशिरा', lord: 'Mars', deity: 'Soma', symbol: 'Deer Head', gana: 'Deva', nadi: 'Madhya', yoni: 'Serpent (F)', yoniAnimal: 'Serpent', yoniGender: 'Female', varna: 'Shudra', quality: 'Mridu (Gentle)', essence: 'Questing curiosity, gentle sensitivity, research, seeking.' },
  { name: 'Ardra', devanagari: 'आर्द्रा', lord: 'Rahu', deity: 'Rudra', symbol: 'Teardrop / Diamond', gana: 'Manushya', nadi: 'Adi', yoni: 'Dog (F)', yoniAnimal: 'Dog', yoniGender: 'Female', varna: 'Shudra', quality: 'Tikshna (Sharp)', essence: 'Storm and clarity after catharsis, intense intellect, renewal.' },
  { name: 'Punarvasu', devanagari: 'पुनर्वसु', lord: 'Jupiter', deity: 'Aditi', symbol: 'Bow & Quiver', gana: 'Deva', nadi: 'Adi', yoni: 'Cat (F)', yoniAnimal: 'Cat', yoniGender: 'Female', varna: 'Vaishya', quality: 'Chara (Movable)', essence: 'Return of light, resilience, philosophical optimism, nurturing.' },
  { name: 'Pushya', devanagari: 'पुष्य', lord: 'Saturn', deity: 'Brihaspati', symbol: 'Cow Udder / Lotus', gana: 'Deva', nadi: 'Madhya', yoni: 'Sheep (M)', yoniAnimal: 'Sheep', yoniGender: 'Male', varna: 'Kshatriya', quality: 'Kshipra (Swift)', essence: 'Spiritual nourishment, auspicious protection, selfless service.' },
  { name: 'Ashlesha', devanagari: 'आश्लेषा', lord: 'Mercury', deity: 'Nagas / Sarpa', symbol: 'Coiled Serpent', gana: 'Rakshasa', nadi: 'Antya', yoni: 'Cat (M)', yoniAnimal: 'Cat', yoniGender: 'Male', varna: 'Shudra', quality: 'Tikshna (Sharp)', essence: 'Kundalini depth, hypnotic insight, psychological strategy.' },
  { name: 'Magha', devanagari: 'मघा', lord: 'Ketu', deity: 'Pitris (Ancestors)', symbol: 'Royal Throne', gana: 'Rakshasa', nadi: 'Antya', yoni: 'Rat (M)', yoniAnimal: 'Rat', yoniGender: 'Male', varna: 'Shudra', quality: 'Ugra (Fierce)', essence: 'Ancestral authority, nobility, reverence for lineage and duty.' },
  { name: 'Purva Phalguni', devanagari: 'पूर्वा फाल्गुनी', lord: 'Venus', deity: 'Bhaga', symbol: 'Hammock / Couch', gana: 'Manushya', nadi: 'Madhya', yoni: 'Rat (F)', yoniAnimal: 'Rat', yoniGender: 'Female', varna: 'Brahmin', quality: 'Ugra (Fierce)', essence: 'Joy, romance, creative relaxation, artistic charisma.' },
  { name: 'Uttara Phalguni', devanagari: 'उत्तरा फाल्गुनी', lord: 'Sun', deity: 'Aryaman', symbol: 'Bedstead / Patronage', gana: 'Manushya', nadi: 'Adi', yoni: 'Cow (M)', yoniAnimal: 'Cow', yoniGender: 'Male', varna: 'Kshatriya', quality: 'Dhruva (Fixed)', essence: 'Noble contracts, reliable leadership, philanthropy, partnership.' },
  { name: 'Hasta', devanagari: 'हस्त', lord: 'Moon', deity: 'Savitar', symbol: 'Open Hand', gana: 'Deva', nadi: 'Adi', yoni: 'Buffalo (F)', yoniAnimal: 'Buffalo', yoniGender: 'Female', varna: 'Vaishya', quality: 'Kshipra (Swift)', essence: 'Dexterous skill, craftsmanship, manifestation through effort.' },
  { name: 'Chitra', devanagari: 'चित्रा', lord: 'Mars', deity: 'Vishwakarma', symbol: 'Shining Jewel', gana: 'Rakshasa', nadi: 'Madhya', yoni: 'Tiger (F)', yoniAnimal: 'Tiger', yoniGender: 'Female', varna: 'Shudra', quality: 'Mridu (Gentle)', essence: 'Architectural brilliance, aesthetics, radiant precision.' },
  { name: 'Swati', devanagari: 'स्वाती', lord: 'Rahu', deity: 'Vayu', symbol: 'Young Shoot / Coral', gana: 'Deva', nadi: 'Antya', yoni: 'Buffalo (M)', yoniAnimal: 'Buffalo', yoniGender: 'Male', varna: 'Shudra', quality: 'Chara (Movable)', essence: 'Independent adaptability, diplomacy, commerce, graceful strength.' },
  { name: 'Vishakha', devanagari: 'विशाखा', lord: 'Jupiter', deity: 'Indra-Agni', symbol: 'Triumphal Arch', gana: 'Rakshasa', nadi: 'Antya', yoni: 'Tiger (M)', yoniAnimal: 'Tiger', yoniGender: 'Male', varna: 'Shudra', quality: 'Mishra (Mixed)', essence: 'Single-pointed ambition, determined achievement, transformative focus.' },
  { name: 'Anuradha', devanagari: 'अनुराधा', lord: 'Saturn', deity: 'Mitra', symbol: 'Lotus in Mud', gana: 'Deva', nadi: 'Madhya', yoni: 'Deer (F)', yoniAnimal: 'Deer', yoniGender: 'Female', varna: 'Shudra', quality: 'Mridu (Gentle)', essence: 'Devotion, friendship across boundaries, organizational mastery.' },
  { name: 'Jyeshtha', devanagari: 'ज्येष्ठा', lord: 'Mercury', deity: 'Indra', symbol: 'Amulet / Umbrella', gana: 'Rakshasa', nadi: 'Adi', yoni: 'Deer (M)', yoniAnimal: 'Deer', yoniGender: 'Male', varna: 'Shudra', quality: 'Tikshna (Sharp)', essence: 'Seniority, protective authority, occult discernment, intensity.' },
  { name: 'Mula', devanagari: 'मूल', lord: 'Ketu', deity: 'Nirrti', symbol: 'Tied Roots', gana: 'Rakshasa', nadi: 'Adi', yoni: 'Dog (M)', yoniAnimal: 'Dog', yoniGender: 'Male', varna: 'Shudra', quality: 'Tikshna (Sharp)', essence: 'Root investigation, uprooting illusion, philosophical depth.' },
  { name: 'Purva Ashadha', devanagari: 'पूर्वाषाढ़ा', lord: 'Venus', deity: 'Apas (Waters)', symbol: 'Winnowing Fan', gana: 'Manushya', nadi: 'Madhya', yoni: 'Monkey (M)', yoniAnimal: 'Monkey', yoniGender: 'Male', varna: 'Brahmin', quality: 'Ugra (Fierce)', essence: 'Invincible conviction, persuasive speech, purifying momentum.' },
  { name: 'Uttara Ashadha', devanagari: 'उत्तराषाढ़ा', lord: 'Sun', deity: 'Vishwadevas', symbol: 'Elephant Tusk', gana: 'Manushya', nadi: 'Antya', yoni: 'Mongoose (M)', yoniAnimal: 'Mongoose', yoniGender: 'Male', varna: 'Kshatriya', quality: 'Dhruva (Fixed)', essence: 'Enduring victory, righteous alliances, unshakeable integrity.' },
  { name: 'Shravana', devanagari: 'श्रवण', lord: 'Moon', deity: 'Vishnu', symbol: 'Ear / Three Footsteps', gana: 'Deva', nadi: 'Antya', yoni: 'Monkey (F)', yoniAnimal: 'Monkey', yoniGender: 'Female', varna: 'Shudra', quality: 'Chara (Movable)', essence: 'Deep listening, preservation of wisdom, scholarly renown.' },
  { name: 'Dhanishta', devanagari: 'धनिष्ठा', lord: 'Mars', deity: 'Ashta Vasus', symbol: 'Mridanga Drum', gana: 'Rakshasa', nadi: 'Madhya', yoni: 'Lion (F)', yoniAnimal: 'Lion', yoniGender: 'Female', varna: 'Shudra', quality: 'Chara (Movable)', essence: 'Rhythmic wealth, musical harmony, philanthropic leadership.' },
  { name: 'Shatabhisha', devanagari: 'शतभिषा', lord: 'Rahu', deity: 'Varuna', symbol: 'Empty Circle / 100 Healers', gana: 'Rakshasa', nadi: 'Adi', yoni: 'Horse (F)', yoniAnimal: 'Horse', yoniGender: 'Female', varna: 'Shudra', quality: 'Chara (Movable)', essence: 'Esoteric healing, scientific solitude, cosmic order (Rita).' },
  { name: 'Purva Bhadrapada', devanagari: 'पूर्वभाद्रपद', lord: 'Jupiter', deity: 'Aja Ekapada', symbol: 'Two-Faced Man / Sword', gana: 'Manushya', nadi: 'Adi', yoni: 'Lion (M)', yoniAnimal: 'Lion', yoniGender: 'Male', varna: 'Brahmin', quality: 'Ugra (Fierce)', essence: 'Fierce spiritual austerity, visionary idealism, inner alchemy.' },
  { name: 'Uttara Bhadrapada', devanagari: 'उत्तरभाद्रपद', lord: 'Saturn', deity: 'Ahir Budhnya', symbol: 'Twins / Serpent of Deep', gana: 'Manushya', nadi: 'Madhya', yoni: 'Cow (F)', yoniAnimal: 'Cow', yoniGender: 'Female', varna: 'Kshatriya', quality: 'Dhruva (Fixed)', essence: 'Deep composure, charitable wisdom, quiet spiritual mastery.' },
  { name: 'Revati', devanagari: 'रेवती', lord: 'Mercury', deity: 'Pushan', symbol: 'Pair of Fish / Drum', gana: 'Deva', nadi: 'Antya', yoni: 'Elephant (F)', yoniAnimal: 'Elephant', yoniGender: 'Female', varna: 'Shudra', quality: 'Mridu (Gentle)', essence: 'Safe passage, compassion, poetic grace, spiritual completion.' },
];

export const NAKSHATRAS: NakshatraMeta[] = RAW_NAKSHATRAS.map((n, index) => {
  const startPada = (index * 4) % 12;
  return {
    ...n,
    index,
    padas: [
      startPada,
      (startPada + 1) % 12,
      (startPada + 2) % 12,
      (startPada + 3) % 12,
    ],
  };
});

export const VIMSHOTTARI_ORDER: PlanetId[] = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
];

export const VIMSHOTTARI_YEARS: Record<PlanetId, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

export const YOGINI_ORDER: Array<{ name: string; planet: PlanetId; years: number }> = [
  { name: 'Mangala', planet: 'Moon', years: 1 },
  { name: 'Pingala', planet: 'Sun', years: 2 },
  { name: 'Dhanya', planet: 'Jupiter', years: 3 },
  { name: 'Bhramari', planet: 'Mars', years: 4 },
  { name: 'Bhadrika', planet: 'Mercury', years: 5 },
  { name: 'Ulka', planet: 'Saturn', years: 6 },
  { name: 'Siddha', planet: 'Venus', years: 7 },
  { name: 'Sankata', planet: 'Rahu', years: 8 },
];

export const VARGA_META: Array<{
  id: VargaId;
  name: string;
  sanskrit: string;
  domain: string;
}> = [
  { id: 'D1', name: 'Rashi (Janma)', sanskrit: 'राशि चक्र', domain: 'Body, overall destiny & life path' },
  { id: 'D2', name: 'Hora', sanskrit: 'होरा', domain: 'Wealth, liquid assets & financial sustenance' },
  { id: 'D3', name: 'Drekkana', sanskrit: 'द्रेक्काण', domain: 'Siblings, courage, initiative & vitality' },
  { id: 'D4', name: 'Chaturthamsha', sanskrit: 'चतुर्थांश', domain: 'Home, land, fixed assets & destiny' },
  { id: 'D7', name: 'Saptamsha', sanskrit: 'सप्तांश', domain: 'Children, progeny & creative legacy' },
  { id: 'D9', name: 'Navamsha', sanskrit: 'नवांश', domain: 'Spouse, dharma, inner fruit & soul strength' },
  { id: 'D10', name: 'Dashamsha', sanskrit: 'दशांश', domain: 'Career, profession, status & karma' },
  { id: 'D12', name: 'Dwadashamsha', sanskrit: 'द्वादशांश', domain: 'Parents, lineage & ancestral roots' },
  { id: 'D16', name: 'Shodashamsha', sanskrit: 'षोडशांश', domain: 'Vehicles, luxuries & inner happiness' },
  { id: 'D20', name: 'Vimshamsha', sanskrit: 'विंशांश', domain: 'Spiritual progress, sadhana & worship' },
  { id: 'D24', name: 'Chaturvimshamsha', sanskrit: 'चतुर्विंशांश', domain: 'Formal education, scholarship & learning' },
  { id: 'D27', name: 'Bhamsa', sanskrit: 'सप्तविंशांश', domain: 'Physical stamina, strength & vitality' },
  { id: 'D30', name: 'Trimshamsha', sanskrit: 'त्रिंशांश', domain: 'Adversities, hidden flaws & resilience' },
  { id: 'D40', name: 'Khavedamsha', sanskrit: 'खवेदांश', domain: 'Maternal heritage & fine auspiciousness' },
  { id: 'D45', name: 'Akshavedamsha', sanskrit: 'अक्षवेदांश', domain: 'Paternal heritage & moral character' },
  { id: 'D60', name: 'Shashtiamsha', sanskrit: 'षष्ट्यंश', domain: 'Past-life karma & ultimate fine destiny' },
];

export const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya',
];

export const NITYA_YOGA_DATA: Array<{ name: string; quality: 'Auspicious' | 'Mixed' | 'Inauspicious' }> = [
  { name: 'Vishkambha', quality: 'Mixed' },
  { name: 'Priti', quality: 'Auspicious' },
  { name: 'Ayushman', quality: 'Auspicious' },
  { name: 'Saubhagya', quality: 'Auspicious' },
  { name: 'Shobhana', quality: 'Auspicious' },
  { name: 'Atiganda', quality: 'Inauspicious' },
  { name: 'Sukarma', quality: 'Auspicious' },
  { name: 'Dhriti', quality: 'Auspicious' },
  { name: 'Shoola', quality: 'Inauspicious' },
  { name: 'Ganda', quality: 'Inauspicious' },
  { name: 'Vriddhi', quality: 'Auspicious' },
  { name: 'Dhruva', quality: 'Auspicious' },
  { name: 'Vyaghata', quality: 'Inauspicious' },
  { name: 'Harshana', quality: 'Auspicious' },
  { name: 'Vajra', quality: 'Mixed' },
  { name: 'Siddhi', quality: 'Auspicious' },
  { name: 'Vyatipata', quality: 'Inauspicious' },
  { name: 'Variyan', quality: 'Auspicious' },
  { name: 'Parigha', quality: 'Inauspicious' },
  { name: 'Shiva', quality: 'Auspicious' },
  { name: 'Siddha', quality: 'Auspicious' },
  { name: 'Sadhya', quality: 'Auspicious' },
  { name: 'Shubha', quality: 'Auspicious' },
  { name: 'Shukla', quality: 'Auspicious' },
  { name: 'Brahma', quality: 'Auspicious' },
  { name: 'Indra', quality: 'Auspicious' },
  { name: 'Vaidhriti', quality: 'Inauspicious' },
];

export const VARA_DATA: Array<{ name: string; sanskrit: string; lord: PlanetId }> = [
  { name: 'Sunday', sanskrit: 'Ravivara', lord: 'Sun' },
  { name: 'Monday', sanskrit: 'Somavara', lord: 'Moon' },
  { name: 'Tuesday', sanskrit: 'Mangalavara', lord: 'Mars' },
  { name: 'Wednesday', sanskrit: 'Budhavara', lord: 'Mercury' },
  { name: 'Thursday', sanskrit: 'Guruvara', lord: 'Jupiter' },
  { name: 'Friday', sanskrit: 'Shukravara', lord: 'Venus' },
  { name: 'Saturday', sanskrit: 'Shanivara', lord: 'Saturn' },
];

// Pushkara Navamsha (Sign Index -> Navamsha padas 0-indexed that are Pushkara)
// Fire (0,4,8): Sag(8), Pis(11) -> Aries(0): 7th & 9th; Leo(4): 6th & 8th? Let's use exact classical degrees!
// Pushkara Navamsha ranges (exact degrees within each sign):
// Fire signs (0,4,8): 20°00'-23°20' (7th pada -> Libra/7th? Wait: Aries 20-23°20' is 7th pada = Libra! 26°40'-30° is 9th pada = Sagittarius!)
// Earth signs (1,5,9): 6°40'-10°00' (3rd pada = Pisces) & 13°20'-16°40' (5th pada = Taurus)
// Air signs (2,6,10): 16°40'-20°00' (6th pada = Pisces) & 23°20'-26°40' (8th pada = Taurus)
// Water signs (3,7,11): 0°00'-3°20' (1st pada = Cancer) & 6°40'-10°00' (3rd pada = Virgo)
// Notice ALL Pushkara Navamshas fall into Taurus, Cancer, Virgo, Libra, Sagittarius, Pisces!
export const PUSHKARA_NAVAMSHA_RANGES: Record<number, Array<[number, number]>> = {
  0: [[20, 23.333333], [26.666667, 30]],
  4: [[20, 23.333333], [26.666667, 30]],
  8: [[20, 23.333333], [26.666667, 30]],
  1: [[6.666667, 10], [13.333333, 16.666667]],
  5: [[6.666667, 10], [13.333333, 16.666667]],
  9: [[6.666667, 10], [13.333333, 16.666667]],
  2: [[16.666667, 20], [23.333333, 26.666667]],
  6: [[16.666667, 20], [23.333333, 26.666667]],
  10: [[16.666667, 20], [23.333333, 26.666667]],
  3: [[0, 3.333333], [6.666667, 10]],
  7: [[0, 3.333333], [6.666667, 10]],
  11: [[0, 3.333333], [6.666667, 10]],
};

// Pushkara Bhaga (exact single degree in each sign)
export const PUSHKARA_BHAGA: Record<number, [number, number]> = {
  0: [21, 22],
  4: [19, 20],
  8: [23, 24],
  1: [14, 15],
  5: [9, 10],
  9: [14, 15],
  2: [18, 19],
  6: [24, 25],
  10: [19, 20],
  3: [8, 9],
  7: [11, 12],
  11: [9, 10],
};

// 60 Shashtiamsha Names (for odd signs 1..60; reversed for even signs)
export const SHASHTIAMSHA_NAMES: Array<{ name: string; nature: 'Benefic' | 'Malefic' }> = [
  { name: 'Ghora', nature: 'Malefic' },
  { name: 'Rakshasa', nature: 'Malefic' },
  { name: 'Deva', nature: 'Benefic' },
  { name: 'Kubera', nature: 'Benefic' },
  { name: 'Yaksha', nature: 'Benefic' },
  { name: 'Kinnara', nature: 'Benefic' },
  { name: 'Bhrashta', nature: 'Malefic' },
  { name: 'Kulaghna', nature: 'Malefic' },
  { name: 'Garala', nature: 'Malefic' },
  { name: 'Vahni', nature: 'Malefic' },
  { name: 'Maya', nature: 'Malefic' },
  { name: 'Purishaka', nature: 'Malefic' },
  { name: 'Apampati', nature: 'Benefic' },
  { name: 'Marut', nature: 'Benefic' },
  { name: 'Kala', nature: 'Malefic' },
  { name: 'Sarpa', nature: 'Malefic' },
  { name: 'Amrita', nature: 'Benefic' },
  { name: 'Indu', nature: 'Benefic' },
  { name: 'Mridu', nature: 'Benefic' },
  { name: 'Komala', nature: 'Benefic' },
  { name: 'Heramba', nature: 'Benefic' },
  { name: 'Brahma', nature: 'Benefic' },
  { name: 'Vishnu', nature: 'Benefic' },
  { name: 'Maheshwara', nature: 'Benefic' },
  { name: 'Deva', nature: 'Benefic' },
  { name: 'Ardra', nature: 'Benefic' },
  { name: 'Kalinasha', nature: 'Benefic' },
  { name: 'Kshitiswara', nature: 'Benefic' },
  { name: 'Kamalakara', nature: 'Benefic' },
  { name: 'Gulika', nature: 'Malefic' },
  { name: 'Mrityu', nature: 'Malefic' },
  { name: 'Kala', nature: 'Malefic' },
  { name: 'Davagni', nature: 'Malefic' },
  { name: 'Ghora', nature: 'Malefic' },
  { name: 'Yama', nature: 'Malefic' },
  { name: 'Kantaka', nature: 'Malefic' },
  { name: 'Sudha', nature: 'Benefic' },
  { name: 'Amrita', nature: 'Benefic' },
  { name: 'Purnachandra', nature: 'Benefic' },
  { name: 'Vishadagdha', nature: 'Malefic' },
  { name: 'Kulanasha', nature: 'Malefic' },
  { name: 'Vamshakshaya', nature: 'Malefic' },
  { name: 'Utpata', nature: 'Malefic' },
  { name: 'Kala', nature: 'Malefic' },
  { name: 'Saumya', nature: 'Benefic' },
  { name: 'Komala', nature: 'Benefic' },
  { name: 'Sheetala', nature: 'Benefic' },
  { name: 'Karaladamshtra', nature: 'Malefic' },
  { name: 'Chandramukhi', nature: 'Benefic' },
  { name: 'Praveena', nature: 'Benefic' },
  { name: 'Kalapavaka', nature: 'Malefic' },
  { name: 'Dandayudha', nature: 'Malefic' },
  { name: 'Nirmala', nature: 'Benefic' },
  { name: 'Saumya', nature: 'Benefic' },
  { name: 'Krura', nature: 'Malefic' },
  { name: 'Atisheetala', nature: 'Benefic' },
  { name: 'Amrita', nature: 'Benefic' },
  { name: 'Payodhi', nature: 'Benefic' },
  { name: 'Bhramana', nature: 'Malefic' },
  { name: 'Chandrarekha', nature: 'Benefic' },
];
