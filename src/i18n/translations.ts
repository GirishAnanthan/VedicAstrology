import type { PlanetId } from '../engine/types';

export type LangCode = 'en' | 'hi' | 'ta' | 'te' | 'kn' | 'ml' | 'bn' | 'mr';

export const LANGUAGES: Array<{ code: LangCode; label: string; native: string }> = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
];

export type TabKey =
  | 'home'
  | 'overview'
  | 'predictions'
  | 'yearly'
  | 'enquiry'
  | 'dashas'
  | 'varshaphala'
  | 'strengths'
  | 'yogas'
  | 'kp_jaimini'
  | 'nadi_prashna'
  | 'gochar'
  | 'milan'
  | 'vastu_geo'
  | 'tools';

export const TAB_TRANSLATIONS: Record<TabKey, Record<LangCode, string>> = {
  home: {
    en: 'Today', hi: 'आज का दिन', ta: 'இன்று', te: 'ఈ రోజు',
    kn: 'ಇಂದು', ml: 'ഇന്ന്', bn: 'আজ', mr: 'आज',
  },
  overview: {
    en: 'Janma Kundali', hi: 'जन्म कुंडली', ta: 'ஜாதகம்', te: 'జన్మ కుండలి',
    kn: 'ಜನ್ಮ ಕುಂಡಲಿ', ml: 'ജാതകം', bn: 'জন্ম কুণ্ডলী', mr: 'जन्म कुंडली',
  },
  predictions: {
    en: 'Predictions & Reports', hi: 'भविष्यफल', ta: 'பலன்கள்', te: 'ఫలితాలు',
    kn: 'ಭವಿಷ್ಯ ಫಲ', ml: 'ഫലങ്ങൾ', bn: 'ভবিষ্যৎ ফল', mr: 'भविष्यफल',
  },
  yearly: {
    en: 'Full Year Predictions', hi: 'वार्षिक भविष्यफल', ta: 'ஆண்டு பலன்கள்', te: 'వార్షిక ఫలితాలు',
    kn: 'ವಾರ್ಷಿಕ ಭವಿಷ್ಯ', ml: 'വാർഷിക ഫലം', bn: 'বাৎসরিক ভবিষ্যৎ', mr: 'वार्षिक भविष्यफल',
  },
  enquiry: {
    en: 'Live Enquiry & AI', hi: 'लाइव प्रश्न व AI', ta: 'கேள்வி & AI', te: 'ప్రశ్నలు & AI',
    kn: 'ಪ್ರಶ್ನೆ & AI', ml: 'ചോദ്യം & AI', bn: 'প্রশ্ন ও AI', mr: 'प्रश्न व AI',
  },
  dashas: {
    en: 'Dashas & Timing', hi: 'दशा फल', ta: 'தசா புத்தி', te: 'దశలు',
    kn: 'ದಶಾ ಫಲ', ml: 'ദശാഫലം', bn: 'দশা ও সময়', mr: 'दशा फळ',
  },
  varshaphala: {
    en: 'Varshaphala & Chakra', hi: 'वर्षफल चक्र', ta: 'வருஷபலம்', te: 'వర్షఫలం',
    kn: 'ವರ್ಷಫಲ', ml: 'വർഷഫലം', bn: 'বর্ষফল চক্র', mr: 'वर्षफल चक्र',
  },
  strengths: {
    en: 'Shadbala & Vargas', hi: 'षड्बल और वर्ग', ta: 'ஷட்பலம் & வர்கம்', te: 'షడ్బలం',
    kn: 'ಷಡ್ಬಲ', ml: 'ഷഡ്ബലം', bn: 'ষড়বল ও বর্গ', mr: 'षड्बल व वर्ग',
  },
  yogas: {
    en: 'Yogas & Doshas', hi: 'योग और दोष', ta: 'யோகம் & தோஷம்', te: 'యోగాలు & దోషాలు',
    kn: 'ಯೋಗ ಮತ್ತು ದೋಷ', ml: 'യോഗവും ദോഷവും', bn: 'যোগ ও দোষ', mr: 'योग व दोष',
  },
  kp_jaimini: {
    en: 'KP & Jaimini', hi: 'केपी और जैमिनी', ta: 'கேபி & ஜைமினி', te: 'కేపీ & జైమిని',
    kn: 'ಕೆಪಿ & ಜೈಮಿನಿ', ml: 'കെപി & ജൈമിനി', bn: 'কেপি ও জৈমিনি', mr: 'केपी व जैमिनी',
  },
  nadi_prashna: {
    en: 'Nadi & Prashna', hi: 'नाड़ी और प्रश्न', ta: 'நாடி & பிரசன்னம்', te: 'నాడి & ప్రశ్న',
    kn: 'ನಾಡಿ & ಪ್ರಶ್ನ', ml: 'നാഡി & പ്രശ്നം', bn: 'নাড়ী ও প্রশ্ন', mr: 'नाडी व प्रश्न',
  },
  gochar: {
    en: 'Panchang, Calendar & Eclipses', hi: 'पंचांग व कैलेंडर', ta: 'பஞ்சாங்கம் & கிரகணம்', te: 'పంచాంగం & క్యాలెండర్',
    kn: 'ಪಂಚಾಂಗ & ಗ್ರಹಣ', ml: 'പഞ്ചാംഗം & ഗ്രഹണം', bn: 'পঞ্জিকা ও গ্রহণ', mr: 'पंचांग व कॅलेंडर',
  },
  milan: {
    en: 'Kundali Milan & Synastry', hi: 'कुंडली मिलान', ta: 'திருமணப் பொருத்தம்', te: 'కుండలి మిలన్',
    kn: 'ಕುಂಡಲಿ ಮಿಲನ', ml: 'ജാതകപ്പൊരുത്തം', bn: 'কুণ্ডলী মিলন', mr: 'कुंडली मिलन',
  },
  vastu_geo: {
    en: 'Vastu & World Map', hi: 'वास्तु व विश्व मानचित्र', ta: 'வாஸ்து & உலகம்', te: 'వాస్తు & ప్రపంచం',
    kn: 'ವಾಸ್ತು & ಜಗತ್ತು', ml: 'വാസ്തു & ലോകം', bn: 'বাস্তু ও মানচিত্র', mr: 'वास्तु व नकाशा',
  },
  tools: {
    en: 'Vault, Numerology & PDF', hi: 'वॉल्ट, अंक व PDF', ta: 'எண் கணிதம் & PDF', te: 'న్యూమరాలజీ & PDF',
    kn: 'ಸಂಖ್ಯಾಶಾಸ್ತ್ರ & PDF', ml: 'സംഖ്യാശാസ്ത്രം & PDF', bn: 'সংখ্যাতত্ত্ব ও PDF', mr: 'अंकशास्त्र व PDF',
  },
};

export const BRAND_TITLES: Record<LangCode, string> = {
  en: 'Jyotish Siddhanta',
  hi: 'ज्योतिष सिद्धान्त',
  ta: 'ஜோதிட சித்தாந்தம்',
  te: 'జ్యోతిష సిద్ధాంతం',
  kn: 'ಜ್ಯೋತಿಷ ಸಿದ್ಧಾಂತ',
  ml: 'ജ്യോതിഷ സിദ്ധാന്തം',
  bn: 'জ্যোতিষ সিদ্ধান্ত',
  mr: 'ज्योतिष सिद्धांत',
};

export const SIGN_NAMES_I18N: Record<LangCode, string[]> = {
  en: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
  hi: ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन'],
  ta: ['மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்', 'சிம்மம்', 'கன்னி', 'துலாம்', 'விருச்சிகம்', 'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்'],
  te: ['మేషం', 'వృషభం', 'మిథునం', 'కర్కాటకం', 'సింహం', 'కన్య', 'తుల', 'వృశ్చికం', 'ధనుస్సు', 'మకరం', 'కుంభం', 'మీనం'],
  kn: ['ಮೇಷ', 'ವೃಷಭ', 'ಮಿಥುನ', 'ಕರ್ಕಾಟಕ', 'ಸಿಂಹ', 'ಕನ್ಯಾ', 'ತುಲಾ', 'ವೃಶ್ಚಿಕ', 'ಧನು', 'ಮಕರ', 'ಕುಂಭ', 'ಮೀನ'],
  ml: ['മേടം', 'ഇടവം', 'മിഥുനം', 'കർക്കടകം', 'ചിങ്ങം', 'കന്നി', 'തുലാം', 'വൃശ്ചികം', 'ധനു', 'മകരം', 'കുംഭം', 'മീനം'],
  bn: ['মেষ', 'বৃষ', 'মিথুন', 'কর্কট', 'সিংহ', 'কন্যা', 'তুলা', 'বৃশ্চিক', 'ধনু', 'মকর', 'কুম্ভ', 'মীন'],
  mr: ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तूळ', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'],
};

export const PLANET_NAMES_I18N: Record<LangCode, Record<PlanetId, string>> = {
  en: { Sun: 'Sun', Moon: 'Moon', Mars: 'Mars', Mercury: 'Mercury', Jupiter: 'Jupiter', Venus: 'Venus', Saturn: 'Saturn', Rahu: 'Rahu', Ketu: 'Ketu' },
  hi: { Sun: 'सूर्य', Moon: 'चन्द्र', Mars: 'मंगल', Mercury: 'बुध', Jupiter: 'गुरु', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहु', Ketu: 'केतु' },
  ta: { Sun: 'சூரியன்', Moon: 'சந்திரன்', Mars: 'செவ்வாய்', Mercury: 'புதன்', Jupiter: 'குரு', Venus: 'சுக்கிரன்', Saturn: 'சனி', Rahu: 'ராகு', Ketu: 'கேது' },
  te: { Sun: 'సూర్యుడు', Moon: 'చంద్రుడు', Mars: 'కుజుడు', Mercury: 'బుధుడు', Jupiter: 'గురువు', Venus: 'శుక్రుడు', Saturn: 'శని', Rahu: 'రాహువు', Ketu: 'కేతువు' },
  kn: { Sun: 'ಸೂರ್ಯ', Moon: 'ಚಂದ್ರ', Mars: 'ಮಂಗಳ', Mercury: 'ಬುಧ', Jupiter: 'ಗುರು', Venus: 'ಶುಕ್ರ', Saturn: 'ಶನಿ', Rahu: 'ರಾಹು', Ketu: 'ಕೇತು' },
  ml: { Sun: 'സൂര്യൻ', Moon: 'ചന്ദ്രൻ', Mars: 'ചൊവ്വ', Mercury: 'ബുധൻ', Jupiter: 'വ്യാഴം', Venus: 'ശുക്രൻ', Saturn: 'ശനി', Rahu: 'രാഹു', Ketu: 'കേതു' },
  bn: { Sun: 'সূর্য', Moon: 'চন্দ্র', Mars: 'মঙ্গল', Mercury: 'বুধ', Jupiter: 'বৃহস্পতি', Venus: 'শুক্র', Saturn: 'শনি', Rahu: 'রাহু', Ketu: 'কেতু' },
  mr: { Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगळ', Mercury: 'बुध', Jupiter: 'गुरू', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहू', Ketu: 'केतू' },
};

export const UI_STRINGS: Record<LangCode, {
  newChart: string;
  edit: string;
  now: string;
  share: string;
  pdf: string;
  lagnaLabel: string;
  moonLabel: string;
  panchangLabel: string;
}> = {
  en: { newChart: 'New Chart', edit: 'Edit', now: 'Now', share: 'Share', pdf: 'PDF', lagnaLabel: 'Lagna (Rising Sign)', moonLabel: 'Moon Sign (Janma Rashi)', panchangLabel: 'Birth Panchang' },
  hi: { newChart: 'नई कुंडली', edit: 'संपादित', now: 'अभी', share: 'साझा', pdf: 'PDF', lagnaLabel: 'लग्न (उदित राशि)', moonLabel: 'चन्द्र राशि (जन्म राशि)', panchangLabel: 'जन्म पंचांग' },
  ta: { newChart: 'புதிய ஜாதகம்', edit: 'திருத்து', now: 'இப்போது', share: 'பகிர்', pdf: 'PDF', lagnaLabel: 'லக்னம்', moonLabel: 'ராசி (சந்திரன்)', panchangLabel: 'பிறந்த பஞ்சாங்கம்' },
  te: { newChart: 'కొత్త కుండలి', edit: 'మార్చు', now: 'ఇప్పుడు', share: 'షేర్', pdf: 'PDF', lagnaLabel: 'లగ్నం', moonLabel: 'జన్మ రాశి', panchangLabel: 'జన్మ పంచాంగం' },
  kn: { newChart: 'ಹೊಸ ಕುಂಡಲಿ', edit: 'ತಿದ್ದು', now: 'ಈಗ', share: 'ಹಂಚು', pdf: 'PDF', lagnaLabel: 'ಲಗ್ನ', moonLabel: 'ಜನ್ಮ ರಾಶಿ', panchangLabel: 'ಜನ್ಮ ಪಂಚಾಂಗ' },
  ml: { newChart: 'പുതിയ ജാതകം', edit: 'തിരുത്തുക', now: 'ഇപ്പോൾ', share: 'പങ്കിടുക', pdf: 'PDF', lagnaLabel: 'ലഗ്നം', moonLabel: 'ജന്മ രാശി', panchangLabel: 'ജന്മ പഞ്ചാംഗം' },
  bn: { newChart: 'নতুন কুণ্ডলী', edit: 'সম্পাদনা', now: 'এখন', share: 'শেয়ার', pdf: 'PDF', lagnaLabel: 'লগ্ন', moonLabel: 'জন্ম রাশি', panchangLabel: 'জন্ম পঞ্জিকা' },
  mr: { newChart: 'नवीन कुंडली', edit: 'संपादन', now: 'आत्ता', share: 'शेअर', pdf: 'PDF', lagnaLabel: 'लग्न', moonLabel: 'जन्म रास', panchangLabel: 'जन्म पंचांग' },
};
