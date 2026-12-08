import type { DignityType, PlanetId, VargaId } from '../engine/types';
import { NAKSHATRAS, SIGNS } from '../engine/constants';
import { PLANET_NAMES_I18N, SIGN_NAMES_I18N, type LangCode } from './translations';

export const PLANET_ABBR_I18N: Record<LangCode, Record<PlanetId, string>> = {
  en: { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' },
  hi: { Sun: 'सू', Moon: 'चं', Mars: 'मं', Mercury: 'बु', Jupiter: 'गु', Venus: 'शु', Saturn: 'श', Rahu: 'रा', Ketu: 'के' },
  ta: { Sun: 'சூ', Moon: 'ச', Mars: 'செ', Mercury: 'பு', Jupiter: 'கு', Venus: 'சு', Saturn: 'சனி', Rahu: 'ரா', Ketu: 'கே' },
  te: { Sun: 'సూ', Moon: 'చం', Mars: 'కు', Mercury: 'బు', Jupiter: 'గు', Venus: 'శు', Saturn: 'శ', Rahu: 'రా', Ketu: 'కే' },
  kn: { Sun: 'ಸೂ', Moon: 'ಚಂ', Mars: 'ಮಂ', Mercury: 'ಬು', Jupiter: 'ಗು', Venus: 'ಶು', Saturn: 'ಶ', Rahu: 'ರಾ', Ketu: 'ಕೇ' },
  ml: { Sun: 'സൂ', Moon: 'ച', Mars: 'ചൊ', Mercury: 'ബു', Jupiter: 'വ്യാ', Venus: 'ശു', Saturn: 'ശ', Rahu: 'രാ', Ketu: 'കേ' },
  bn: { Sun: 'সূ', Moon: 'চ', Mars: 'মং', Mercury: 'বু', Jupiter: 'বৃ', Venus: 'শু', Saturn: 'শ', Rahu: 'রা', Ketu: 'কে' },
  mr: { Sun: 'सू', Moon: 'चं', Mars: 'मं', Mercury: 'बु', Jupiter: 'गु', Venus: 'शु', Saturn: 'श', Rahu: 'रा', Ketu: 'के' },
};

export const NAKSHATRA_NAMES_I18N: Record<LangCode, string[]> = {
  en: NAKSHATRAS.map((n) => n.name),
  hi: [
    'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा',
    'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी', 'हस्त', 'चित्रा', 'स्वाती', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
    'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वभाद्रपद', 'उत्तरभाद्रपद', 'रेवती',
  ],
  ta: [
    'அஸ்வினி', 'பரணி', 'கார்த்திகை', 'ரோகிணி', 'மிருகசீரிஷம்', 'திருவாதிரை', 'புனர்பூசம்', 'பூசம்', 'ஆயில்யம்',
    'மகம்', 'பூரம்', 'உத்திரம்', 'ஹஸ்தம்', 'சித்திரை', 'சுவாதி', 'விசாகம்', 'அனுஷம்', 'கேட்டை',
    'மூலம்', 'பூராடம்', 'உத்திராடம்', 'திருவோணம்', 'அவிட்டம்', 'சதயம்', 'பூரட்டாதி', 'உத்திரட்டாதி', 'ரேவதி',
  ],
  te: [
    'అశ్విని', 'భరణి', 'కృత్తిక', 'రోహిణి', 'మృగశిర', 'ఆర్ద్ర', 'పునర్వసు', 'పుష్యమి', 'ఆశ్లేష',
    'మఘ', 'పూర్వ ఫల్గుణి', 'ఉత్తర ఫల్గుణి', 'హస్త', 'చిత్త', 'స్వాతి', 'విశాఖ', 'అనూరాధ', 'జ్యేష్ఠ',
    'మూల', 'పూర్వాషాఢ', 'ఉత్తరాషాఢ', 'శ్రవణం', 'ధనిష్ఠ', 'శతభిషం', 'పూర్వాభాద్ర', 'ఉత్తరాభాద్ర', 'రేవతి',
  ],
  kn: [
    'ಅಶ್ವಿನಿ', 'ಭರಣಿ', 'ಕೃತ್ತಿಕಾ', 'ರೋಹಿಣಿ', 'ಮೃಗಶಿರಾ', 'ಆರ್ದ್ರಾ', 'ಪುನರ್ವಸು', 'ಪುಷ್ಯ', 'ಆಶ್ಲೇಷ',
    'ಮಘಾ', 'ಪೂರ್ವ ಫಲ್ಗುಣಿ', 'ಉತ್ತರ ಫಲ್ಗುಣಿ', 'ಹಸ್ತಾ', 'ಚಿತ್ರಾ', 'ಸ್ವಾತಿ', 'ವಿಶಾಖಾ', 'ಅನುರಾಧಾ', 'ಜ್ಯೇಷ್ಠಾ',
    'ಮೂಲ', 'ಪೂರ್ವಾಷಾಢ', 'ಉತ್ತರಾಷಾಢ', 'ಶ್ರವಣ', 'ಧನಿಷ್ಠ', 'ಶತಭಿಷ', 'ಪೂರ್ವಭಾದ್ರ', 'ಉತ್ತರಭಾದ್ರ', 'ರೇವತಿ',
  ],
  ml: [
    'അശ്വതി', 'ഭരണി', 'കാർത്തിക', 'രോഹിണി', 'മകയിരം', 'തിരുവാതിര', 'പുണർതം', 'പൂയം', 'ആയില്യം',
    'മകം', 'പൂരം', 'ഉത്രം', 'അത്തം', 'ചിത്തിര', 'ചോതി', 'വിശാഖം', 'അനിഴം', 'തൃക്കേട്ട',
    'മൂലം', 'പൂരാടം', 'ഉത്രാടം', 'തിരുവോണം', 'അവിട്ടം', 'ചതയം', 'പൂരുരുട്ടാതി', 'ഉത്രട്ടാതി', 'രേവതി',
  ],
  bn: [
    'অশ্বিনী', 'ভরণী', 'কৃত্তিকা', 'রোহিণী', 'মৃগশিরা', 'আর্দ্রা', 'পুনর্বসু', 'পুষ্যা', 'অশ্লেষা',
    'মঘা', 'পূর্বফল্গুনী', 'উত্তরফল্গুনী', 'হস্তা', 'চিত্রা', 'স্বাতী', 'বিশাখা', 'অনুরাধা', 'জ্যেষ্ঠা',
    'মূলা', 'পূর্বাষাঢ়া', 'উত্তরাষাঢ়া', 'শ্রবণা', 'ধনিষ্ঠা', 'শতভিষা', 'পূর্বভাদ্রপদ', 'উত্তরভাদ্রপদ', 'রেবতী',
  ],
  mr: [
    'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशीर्ष', 'आर्द्रा', 'पुनर्वसू', 'पुष्य', 'आश्लेषा',
    'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी', 'हस्त', 'चित्रा', 'स्वाती', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
    'मूळ', 'पूर्वाषाढा', 'उत्तराषाढा', 'श्रवण', 'धनिष्ठा', 'शततारका', 'पूर्वा भाद्रपदा', 'उत्तरा भाद्रपदा', 'रेवती',
  ],
};

export const DIGNITY_I18N: Record<LangCode, Record<DignityType, string>> = {
  en: {
    Exalted: 'Exalted', Moolatrikona: 'Moolatrikona', 'Own Sign': 'Own Sign',
    'Great Friend': 'Great Friend', Friend: 'Friend', Neutral: 'Neutral',
    Enemy: 'Enemy', 'Great Enemy': 'Great Enemy', Debilitated: 'Debilitated',
  },
  hi: {
    Exalted: 'उच्च (Exalted)', Moolatrikona: 'मूलत्रिकोण', 'Own Sign': 'स्वराशि',
    'Great Friend': 'अधिमित्र', Friend: 'मित्र', Neutral: 'सम (तटस्थ)',
    Enemy: 'शत्रु', 'Great Enemy': 'अधिशत्रु', Debilitated: 'नीच (Debilitated)',
  },
  ta: {
    Exalted: 'உச்சம்', Moolatrikona: 'மூலதிரிகோணம்', 'Own Sign': 'ஆட்சி (ஸ்வக்ஷேத்திரம்)',
    'Great Friend': 'அதி நட்பு', Friend: 'நட்பு', Neutral: 'சமம்',
    Enemy: 'பகை', 'Great Enemy': 'அதி பகை', Debilitated: 'நீச்சம்',
  },
  te: {
    Exalted: 'ఉచ్చ స్థితి', Moolatrikona: 'మూలత్రికోణం', 'Own Sign': 'స్వక్షేత్రం',
    'Great Friend': 'అధిమిత్రుడు', Friend: 'మిత్రుడు', Neutral: 'సమం',
    Enemy: 'శత్రువు', 'Great Enemy': 'అధిశత్రువు', Debilitated: 'నీచ స్థితి',
  },
  kn: {
    Exalted: 'ಉಚ್ಚ ಸ್ಥಿತಿ', Moolatrikona: 'ಮೂಲತ್ರಿಕೋಣ', 'Own Sign': 'ಸ್ವಕ್ಷೇತ್ರ',
    'Great Friend': 'ಅಧಿಮಿತ್ರ', Friend: 'ಮಿತ್ರ', Neutral: 'ಸಮ',
    Enemy: 'ಶತ್ರು', 'Great Enemy': 'ಅಧಿಶತ್ರು', Debilitated: 'ನೀಚ ಸ್ಥಿತಿ',
  },
  ml: {
    Exalted: 'ഉച്ചം', Moolatrikona: 'മൂലത്രികോണം', 'Own Sign': 'സ്വക്ഷേത്രം',
    'Great Friend': 'അതിമിത്രം', Friend: 'മിത്രം', Neutral: 'സമം',
    Enemy: 'ശത്രു', 'Great Enemy': 'അതിശത്രു', Debilitated: 'നീചം',
  },
  bn: {
    Exalted: 'উচ্চস্থ', Moolatrikona: 'মূলত্রিকোণ', 'Own Sign': 'স্বক্ষেত্র',
    'Great Friend': 'অধিমিত্র', Friend: 'মিত্র', Neutral: 'সম',
    Enemy: 'শত্রু', 'Great Enemy': 'অধিশত্রু', Debilitated: 'নীচস্থ',
  },
  mr: {
    Exalted: 'उच्च रास', Moolatrikona: 'मूळत्रिकोण', 'Own Sign': 'स्वरास',
    'Great Friend': 'अतिमित्र', Friend: 'मित्र', Neutral: 'सम',
    Enemy: 'शत्रू', 'Great Enemy': 'अतिशत्रू', Debilitated: 'नीच रास',
  },
};

export const HOUSE_THEMES_I18N: Record<LangCode, Record<number, string>> = {
  en: {
    1: 'Self, Personality & Vitality', 2: 'Finances, Family & Speech', 3: 'Courage, Skills & Siblings',
    4: 'Home, Mother & Peace of Mind', 5: 'Creativity, Children & Romance', 6: 'Health Habits, Work & Competition',
    7: 'Marriage, Partnerships & Public', 8: 'Transformation, Research & Hidden Assets', 9: 'Fortune, Higher Learning & Faith',
    10: 'Career, Reputation & Authority', 11: 'Gains, Friendships & Ambitions', 12: 'Rest, Foreign Travel & Inner Peace',
  },
  hi: {
    1: 'व्यक्तित्व, स्वास्थ्य व जीवन दिशा', 2: 'धन, परिवार व वाणी', 3: 'साहस, कौशल व भाई-बहन',
    4: 'घर, माता, वाहन व मानसिक शांति', 5: 'बुद्धि, संतान व रचनात्मकता', 6: 'रोग, सेवा व प्रतिस्पर्धा',
    7: 'विवाह, साझेदारी व जनसंपर्क', 8: 'गहन शोध, परिवर्तन व गुप्त धन', 9: 'भाग्य, धर्म व उच्च शिक्षा',
    10: 'करियर, प्रतिष्ठा व कर्मक्षेत्र', 11: 'लाभ, मित्रता व इच्छापूर्ति', 12: 'विदेश यात्रा, विश्राम व मोक्ष',
  },
  ta: {
    1: 'உடல் நலம், ஆளுமை & சுயம்', 2: 'தனம், குடும்பம் & வாக்கு', 3: 'தைரியம், திறன் & சகோதரர்',
    4: 'வீடு, தாய், வாகனம் & சுகம்', 5: 'அறிவு, குழந்தைகள் & கலை', 6: 'உழைப்பு, ஆரோக்கியம் & போட்டி',
    7: 'திருமணம் & கூட்டுறவு', 8: 'மாற்றம், ஆராய்ச்சி & ஆழம்', 9: 'பாக்கியம், அறம் & உயர்கல்வி',
    10: 'தொழில், புகழ் & அதிகாரம்', 11: 'லாபம், நட்பு & வெற்றி', 12: 'வெளிநாடு, ஓய்வு & ஆன்மீகம்',
  },
  te: {
    1: 'వ్యక్తిత్వం, ఆరోగ్యం & ఆత్మవిశ్వాసం', 2: 'ధనం, కుటుంబం & వాక్కు', 3: 'ధైర్యం, నైపుణ్యం & సోదరులు',
    4: 'ఇల్లు, తల్లి, వాహనం & శాంతి', 5: 'సృజనాత్మకత, సంతానం & విద్య', 6: 'ఆరోగ్య అలవాట్లు, ఉద్యోగం & పోటీ',
    7: 'వివాహం & భాగస్వామ్యం', 8: 'పరిశోధన, మార్పులు & ఆకస్మిక ధనం', 9: 'అదృష్టం, ధర్మం & ఉన్నత విద్య',
    10: 'ఉద్యోగం, కీర్తి & అధికారం', 11: 'లాభాలు, స్నేహాలు & ఆశయాలు', 12: 'విదేశీ ప్రయాణం, విశ్రాంతి & మోక్షం',
  },
  kn: {
    1: 'ವ್ಯಕ್ತಿತ್ವ, ಆರೋಗ್ಯ ಮತ್ತು ಜೀವನ ದಿಕ್ಕು', 2: 'ಧನ, ಕುಟುಂಬ ಮತ್ತು ಮಾತು', 3: 'ಧೈರ್ಯ, ಕೌಶಲ್ಯ ಮತ್ತು ಸಹೋದರರು',
    4: 'ಮನೆ, ತಾಯಿ, ವಾಹನ ಮತ್ತು ಶಾಂತಿ', 5: 'ಬುದ್ಧಿ, ಸಂತಾನ ಮತ್ತು ಸೃಜನಶೀಲತೆ', 6: 'ಆರೋಗ್ಯ, ಸೇವೆ ಮತ್ತು ಸ್ಪರ್ಧೆ',
    7: 'ವಿವಾಹ ಮತ್ತು ಪಾಲುದಾರಿಕೆ', 8: 'ಸಂಶೋಧನೆ, ಬದಲಾವಣೆ ಮತ್ತು ರಹಸ್ಯ', 9: 'ಭಾಗ್ಯ, ಧರ್ಮ ಮತ್ತು ಉನ್ನತ ಶಿಕ್ಷಣ',
    10: 'ವೃತ್ತಿ, ಕೀರ್ತಿ ಮತ್ತು ಅಧಿಕಾರ', 11: 'ಲಾಭ, ಸ್ನೇಹ ಮತ್ತು ಆಕಾಂಕ್ಷೆಗಳು', 12: 'ವಿದೇಶ ಪ್ರಯಾಣ, ವಿಶ್ರಾಂತಿ ಮತ್ತು ಮೋಕ್ಷ',
  },
  ml: {
    1: 'വ്യക്തിത്വം, ആരോഗ്യം & ആത്മവിശ്വാസം', 2: 'ധനം, കുടുംബം & വാക്ക്', 3: 'ധൈര്യം, കഴിവ് & സഹോദരങ്ങൾ',
    4: 'വീട്, അമ്മ, വാഹനം & സമാധാനം', 5: 'ബുദ്ധി, സന്താനം & സർഗ്ഗാത്മകത', 6: 'ജോലി, ആരോഗ്യം & മത്സരം',
    7: 'വിവാഹം & പങ്കാളിത്തം', 8: 'ഗവേഷണം, മാറ്റങ്ങൾ & നിഗൂഢത', 9: 'ഭാഗ്യം, ധർമ്മം & ഉന്നതവിദ്യാഭ്യാസം',
    10: 'തൊഴിൽ, പ്രശസ്തി & അധികാരം', 11: 'ലാഭം, സൗഹൃദം & ആഗ്രഹങ്ങൾ', 12: 'വിദേശയാത്ര, വിശ്രമം & മോക്ഷം',
  },
  bn: {
    1: 'ব্যক্তিত্ব, স্বাস্থ্য ও জীবনদিশা', 2: 'অর্থ, পরিবার ও বাণী', 3: 'সাহস, দক্ষতা ও ভ্রাতা-ভগিনী',
    4: 'গৃহ, মাতা, যান ও মানসিক শান্তি', 5: 'মেধা, সন্তান ও সৃজনশীলতা', 6: 'স্বাস্থ্যবিধি, কর্ম ও প্রতিযোগিতা',
    7: 'বিবাহ ও অংশীদারিত্ব', 8: 'গবেষণা, পরিবর্তন ও গুপ্ত ধন', 9: 'ভাগ্য, ধর্ম ও উচ্চশিক্ষা',
    10: 'কর্মজীবন, খ্যাতি ও মর্যাদা', 11: 'আয়, বন্ধুত্ব ও সাফল্য', 12: 'বিদেশ যাত্রা, বিশ্রাম ও মোক্ষ',
  },
  mr: {
    1: 'व्यक्तिमत्व, आरोग्य व जीवनदिशा', 2: 'संपत्ती, कुटुंब व वाणी', 3: 'धैर्य, कौशल्य व भावंडे',
    4: 'घर, माता, वाहन व मनःशांती', 5: 'बुद्धी, संतती व सृजनशीलता', 6: 'आरोग्य, सेवा व स्पर्धा',
    7: 'विवाह व भागीदारी', 8: 'संशोधन, परिवर्तन व गुप्त धन', 9: 'भाग्य, धर्म व उच्च शिक्षण',
    10: 'करिअर, प्रतिष्ठा व अधिकार', 11: 'लाभ, मैत्री व इच्छापूर्ती', 12: 'परदेश प्रवास, विश्रांती व मोक्ष',
  },
};

export const VARA_I18N: Record<LangCode, Record<string, string>> = {
  en: { Sunday: 'Sunday', Monday: 'Monday', Tuesday: 'Tuesday', Wednesday: 'Wednesday', Thursday: 'Thursday', Friday: 'Friday', Saturday: 'Saturday' },
  hi: { Sunday: 'रविवार', Monday: 'सोमवार', Tuesday: 'मंगलवार', Wednesday: 'बुधवार', Thursday: 'गुरुवार', Friday: 'शुक्रवार', Saturday: 'शनिवार' },
  ta: { Sunday: 'ஞாயிறு', Monday: 'திங்கள்', Tuesday: 'செவ்வாய்', Wednesday: 'புதன்', Thursday: 'வியாழன்', Friday: 'வெள்ளி', Saturday: 'சனி' },
  te: { Sunday: 'ఆదివారం', Monday: 'సోమవారం', Tuesday: 'మంగళవారం', Wednesday: 'బుధవారం', Thursday: 'గురువారం', Friday: 'శుక్రవారం', Saturday: 'శనివారం' },
  kn: { Sunday: 'ಭಾನುವಾರ', Monday: 'ಸೋಮವಾರ', Tuesday: 'ಮಂಗಳವಾರ', Wednesday: 'ಬುಧವಾರ', Thursday: 'ಗುರುವಾರ', Friday: 'ಶುಕ್ರವಾರ', Saturday: 'ಶನಿವಾರ' },
  ml: { Sunday: 'ഞായർ', Monday: 'തിങ്കൾ', Tuesday: 'ചൊവ്വ', Wednesday: 'ബുധൻ', Thursday: 'വ്യാഴം', Friday: 'വെള്ളി', Saturday: 'ശനി' },
  bn: { Sunday: 'রবিবার', Monday: 'সোমবার', Tuesday: 'মঙ্গলবার', Wednesday: 'বুধবার', Thursday: 'বৃহস্পতিবার', Friday: 'শুক্রবার', Saturday: 'শনিবার' },
  mr: { Sunday: 'रविवार', Monday: 'सोमवार', Tuesday: 'मंगळवार', Wednesday: 'बुधवार', Thursday: 'गुरुवार', Friday: 'शुक्रवार', Saturday: 'शनिवार' },
};

export const VARGA_NAMES_I18N: Record<LangCode, Partial<Record<VargaId, string>>> = {
  en: { D1: 'Rashi (Birth Chart)', D9: 'Navamsha (Strength & Marriage)', D10: 'Dashamsha (Career)', D2: 'Hora (Wealth)', D3: 'Drekkana (Courage)', D7: 'Saptamsha (Children)', D12: 'Dwadashamsha (Parents)' },
  hi: { D1: 'लग्न / राशि कुंडली (मुख्य)', D9: 'नवमांश (विवाह व बल)', D10: 'दशमांश (करियर)', D2: 'होरा (धन)', D3: 'द्रेष्काण (पराक्रम)', D7: 'सप्तमांश (संतान)', D12: 'द्वादशांश (माता-पिता)' },
  ta: { D1: 'ராசி சக்கரம் (பிறப்பு)', D9: 'நவாம்சம் (திருமணம் & வலிமை)', D10: 'தசாம்சம் (தொழில்)', D2: 'ஹோரை (செல்வம்)', D3: 'திரேக்காணம் (தைரியம்)', D7: 'சப்தாம்சம் (குழந்தைகள்)', D12: 'துவாதசாம்சம் (பெற்றோர்)' },
  te: { D1: 'రాశి చక్రం (జన్మ కుండలి)', D9: 'నవాంశ (వివాహం & బలం)', D10: 'దశాంశ (వృత్తి)', D2: 'హోరా (ధనం)', D3: 'ద్రేక్కాణం (ధైర్యం)', D7: 'సప్తాంశ (సంతానం)', D12: 'ద్వాదశాంశ (తల్లిదండ్రులు)' },
  kn: { D1: 'ರಾಶಿ ಚಕ್ರ (ಜನ್ಮ ಕುಂಡಲಿ)', D9: 'ನವಾಂಶ (ವಿವಾಹ ಮತ್ತು ಬಲ)', D10: 'ದಶಾಂಶ (ವೃತ್ತಿ)', D2: 'ಹೋರಾ (ಧನ)', D3: 'ದ್ರೇಕ್ಕಾಣ (ಧೈರ್ಯ)', D7: 'ಸಪ್ತಾಂಶ (ಸಂತಾನ)', D12: 'ದ್ವಾದಶಾಂಶ (ಪೋಷಕರು)' },
  ml: { D1: 'രാശി ചക്രം (ജാതകം)', D9: 'നവാംശം (വിവാഹം & ബലം)', D10: 'ദശാംശം (തൊഴിൽ)', D2: 'ഹോര (സമ്പത്ത്)', D3: 'ദ്രേക്കാണം (ധൈര്യം)', D7: 'സപ്താംശം (സന്താനം)', D12: 'ദ്വാദശാംശം (മാതാപിതാക്കൾ)' },
  bn: { D1: 'রাশি চক্র (জন্ম কুণ্ডলী)', D9: 'নবাংশ (বিবাহ ও বল)', D10: 'দশাংশ (কর্মজীবন)', D2: 'হোরা (সম্পদ)', D3: 'দ্রেক্কাণ (সাহস)', D7: 'সপ্তাংশ (সন্তান)', D12: 'দ্বাদশাংশ (পিতা-মাতা)' },
  mr: { D1: 'रास कुंडली (मुख्य)', D9: 'नवमांश (विवाह व बळ)', D10: 'दशमांश (करिअर)', D2: 'होरा (संपत्ती)', D3: 'द्रेष्काण (धैर्य)', D7: 'सप्तमांश (संतती)', D12: 'द्वादशांश (माता-पिता)' },
};

export const VERDICT_I18N: Record<LangCode, Record<string, string>> = {
  en: {
    Shukla: 'Shukla', Krishna: 'Krishna',
    Exceptional: 'Exceptional', Strong: 'Strong', Moderate: 'Moderate', Balanced: 'Balanced',
    Developing: 'Developing', 'Needs Care': 'Needs Care', 'Very Strong': 'Very Strong', Supportive: 'Supportive',
    'Green (Peak Day)': 'Green (Peak Day)', 'Amber (Balanced Day)': 'Amber (Balanced Day)', 'Red (Quiet / Mindful Day)': 'Red (Quiet / Mindful Day)',
    'Very Auspicious': 'Very Auspicious', Favorable: 'Favorable', 'Mixed / Caution': 'Mixed / Caution',
    Benefic: 'Benefic', Malefic: 'Malefic', Cancelled: 'Cancelled', Mixed: 'Mixed',
    'Strong Positive Outlook': 'Strong Positive Outlook', 'Positive with Steady Effort': 'Positive with Steady Effort',
    'Mixed & Evolving': 'Mixed & Evolving', 'Patience & Care Advised': 'Patience & Care Advised',
    'Very Supportive': 'Very Supportive', 'Steady Progress': 'Steady Progress', 'Period of Change': 'Period of Change',
    'Steady Growth': 'Steady Growth', 'Mixed & Changing': 'Mixed & Changing', 'Patience Needed': 'Patience Needed',
    'Uttama (Highly Compatible)': 'Uttama (Highly Compatible)', 'Madhyama (Good Match)': 'Madhyama (Good Match)',
    'Samanya (Moderate — Needs Care)': 'Samanya (Moderate — Needs Care)', Challenging: 'Challenging',
    'Strong Promise': 'Strong Promise', 'Moderate / Conditional': 'Moderate / Conditional', 'Delayed or Challenging': 'Delayed or Challenging',
    'Peak Harmony': 'Peak Harmony', 'Growth & Teamwork': 'Growth & Teamwork', 'Needs Patience': 'Needs Patience',
    Auspicious: 'Auspicious', Inauspicious: 'Challenging',
    Best: 'Best', Good: 'Good', Avoid: 'Avoid',
  },
  hi: {
    Shukla: 'शुक्ल पक्ष', Krishna: 'कृष्ण पक्ष',
    Exceptional: 'अत्यंत उत्तम', Strong: 'प्रबल / मजबूत', Moderate: 'मध्यम', Balanced: 'संतुलित',
    Developing: 'विकासशील', 'Needs Care': 'सावधानी अपेक्षित', 'Very Strong': 'अत्यंत सशक्त', Supportive: 'सहायक',
    'Green (Peak Day)': 'शुभ एवं उत्तम दिन', 'Amber (Balanced Day)': 'संतुलित दिन', 'Red (Quiet / Mindful Day)': 'शांत व संयमित दिन',
    'Very Auspicious': 'अत्यंत शुभ', Favorable: 'अनुकूल', 'Mixed / Caution': 'मिश्रित / सावधानी',
    Benefic: 'शुभ', Malefic: 'कठिन', Cancelled: 'भंग (निरस्त)', Mixed: 'मिश्रित',
    'Strong Positive Outlook': 'अत्यंत सकारात्मक योग', 'Positive with Steady Effort': 'प्रयास से सफलता',
    'Mixed & Evolving': 'मिश्रित व प्रगतिशील', 'Patience & Care Advised': 'धैर्य व सावधानी रखें',
    'Very Supportive': 'अत्यंत अनुकूल', 'Steady Progress': 'निरंतर प्रगति', 'Period of Change': 'परिवर्तन का दौर',
    'Steady Growth': 'निरंतर उन्नति', 'Mixed & Changing': 'परिवर्तनशील समय', 'Patience Needed': 'धैर्य आवश्यक',
    'Uttama (Highly Compatible)': 'उत्तम मिलान', 'Madhyama (Good Match)': 'मध्यम (अच्छा मिलान)',
    'Samanya (Moderate — Needs Care)': 'सामान्य (सावधानी सहित)', Challenging: 'चुनौतीपूर्ण',
    'Strong Promise': 'प्रबल संभावना', 'Moderate / Conditional': 'मध्यम / शर्तयुक्त', 'Delayed or Challenging': 'विलंब या संघर्ष',
    'Peak Harmony': 'उत्तम सामंजस्य', 'Growth & Teamwork': 'सहयोग व उन्नति', 'Needs Patience': 'धैर्य अपेक्षित',
    Auspicious: 'शुभ', Inauspicious: 'प्रतिकूल',
    Best: 'अमृत / सर्वोत्तम', Good: 'शुभ / लाभ', Avoid: 'त्याज्य (अशुभ)',
  },
  ta: {
    Shukla: 'வளர்பிறை (சுக்ல)', Krishna: 'தேய்பிறை (கிருஷ்ண)',
    Exceptional: 'மிகச் சிறந்தது', Strong: 'வலிமையானது', Moderate: 'நடுத்தரம்', Balanced: 'சமநிலையானது',
    Developing: 'வளர்ச்சி நிலை', 'Needs Care': 'கவனம் தேவை', 'Very Strong': 'மிக வலிமையானது', Supportive: 'ஆதரவானது',
    'Green (Peak Day)': 'மிகச் சிறந்த நாள்', 'Amber (Balanced Day)': 'சமநிலையான நாள்', 'Red (Quiet / Mindful Day)': 'கவனத்துடன் செயல்படும் நாள்',
    'Very Auspicious': 'மிக மங்களகரமானது', Favorable: 'சாதகமானது', 'Mixed / Caution': 'கலவையான பலன்',
    Benefic: 'சுபர்', Malefic: 'பாபர் / கடினம்', Cancelled: 'நீசபங்கம் / விலகியது', Mixed: 'கலவை',
    'Strong Positive Outlook': 'சிறந்த நேர்மறை பலன்', 'Positive with Steady Effort': 'முயற்சியால் வெற்றி',
    'Mixed & Evolving': 'கலவையான முன்னேற்றம்', 'Patience & Care Advised': 'பொறுமை தேவை',
    'Very Supportive': 'மிக ஆதரவான காலம்', 'Steady Progress': 'சீரான வளர்ச்சி', 'Period of Change': 'மாற்றக் காலம்',
    'Steady Growth': 'தொடர் வளர்ச்சி', 'Mixed & Changing': 'மாறுதலான காலம்', 'Patience Needed': 'பொறுமை அவசியம்',
    'Uttama (Highly Compatible)': 'உத்தமப் பொருத்தம்', 'Madhyama (Good Match)': 'மத்திமப் பொருத்தம்',
    'Samanya (Moderate — Needs Care)': 'சாதாரணப் பொருத்தம்', Challenging: 'சவாலானது',
    'Strong Promise': 'உறுதியான வெற்றி', 'Moderate / Conditional': 'மிதமான / நிபந்தனையுடன்', 'Delayed or Challenging': 'தாமதம் / சவால்',
    'Peak Harmony': 'உச்ச இணக்கம்', 'Growth & Teamwork': 'வளர்ச்சி & ஒற்றுமை', 'Needs Patience': 'பொறுமை தேவை',
    Auspicious: 'சுபம்', Inauspicious: 'தவிர்க்கவும்',
    Best: 'மிகச் சிறப்பு', Good: 'நல்லது', Avoid: 'தவிர்க்கவும்',
  },
  te: {
    Shukla: 'శుక్ల పక్షం', Krishna: 'కృష్ణ పక్షం',
    Exceptional: 'అత్యుత్తమం', Strong: 'బలమైనది', Moderate: 'మధ్యమం', Balanced: 'సమతుల్యం',
    Developing: 'అభివృద్ధి దశ', 'Needs Care': 'జాగ్రత్త అవసరం', 'Very Strong': 'చాలా బలమైనది', Supportive: 'సహాయకరం',
    'Green (Peak Day)': 'అత్యంత శుభదినం', 'Amber (Balanced Day)': 'సమతుల్య దినం', 'Red (Quiet / Mindful Day)': 'జాగ్రత్తగా ఉండాల్సిన దినం',
    'Very Auspicious': 'అత్యంత శుభప్రదం', Favorable: 'అనుకూలం', 'Mixed / Caution': 'మిశ్రమం / జాగ్రత్త',
    Benefic: 'శుభం', Malefic: 'కఠినం', Cancelled: 'దోష నివారణ', Mixed: 'మిశ్రమం',
    'Strong Positive Outlook': 'అద్భుతమైన శుభ ఫలితం', 'Positive with Steady Effort': 'ప్రయత్నంతో విజయం',
    'Mixed & Evolving': 'మిశ్రమ & అభివృద్ధి', 'Patience & Care Advised': 'ఓర్పు అవసరం',
    'Very Supportive': 'చాలా అనుకూలం', 'Steady Progress': 'నిరంతర పురోగతి', 'Period of Change': 'మార్పుల కాలం',
    'Steady Growth': 'నిరంతర వృద్ధి', 'Mixed & Changing': 'మార్పులతో కూడిన సమయం', 'Patience Needed': 'ఓర్పు అవసరం',
    'Uttama (Highly Compatible)': 'ఉత్తమ పొంతన', 'Madhyama (Good Match)': 'మధ్యమ (మంచి పొంతన)',
    'Samanya (Moderate — Needs Care)': 'సామాన్య పొంతన', Challenging: 'సవాలుతో కూడినది',
    'Strong Promise': 'బలమైన యోగం', 'Moderate / Conditional': 'మధ్యమం', 'Delayed or Challenging': 'ఆలస్యం / కష్టం',
    'Peak Harmony': 'ఉత్తమ సామరస్యం', 'Growth & Teamwork': 'అభివృద్ధి & సహకారం', 'Needs Patience': 'ఓర్పు అవసరం',
    Auspicious: 'శుభం', Inauspicious: 'అశుభం',
    Best: 'అత్యుత్తమం', Good: 'మంచిది', Avoid: 'నివారించండి',
  },
  kn: {
    Shukla: 'ಶುಕ್ಲ ಪಕ್ಷ', Krishna: 'ಕೃಷ್ಣ ಪಕ್ಷ',
    Exceptional: 'ಅತ್ಯುತ್ತಮ', Strong: 'ಬಲಿಷ್ಠ', Moderate: 'ಮಧ್ಯಮ', Balanced: 'ಸಮತೋಲಿತ',
    Developing: 'ಅಭಿವೃದ್ಧಿ ಹಂತ', 'Needs Care': 'ಎಚ್ಚರಿಕೆ ಅಗತ್ಯ', 'Very Strong': 'ಅತ್ಯಂತ ಬಲಿಷ್ಠ', Supportive: 'ಸಹಾಯಕ',
    'Green (Peak Day)': 'ಅತ್ಯಂತ ಶುಭ ದಿನ', 'Amber (Balanced Day)': 'ಸಮತೋಲಿತ ದಿನ', 'Red (Quiet / Mindful Day)': 'ಎಚ್ಚರಿಕೆಯ ದಿನ',
    'Very Auspicious': 'ಅತ್ಯಂತ ಶುಭ', Favorable: 'ಅನುಕೂಲಕರ', 'Mixed / Caution': 'ಮಿಶ್ರ / ಎಚ್ಚರಿಕೆ',
    Benefic: 'ಶುಭ', Malefic: 'ಕಠಿಣ', Cancelled: 'ನಿವಾರಣೆಯಾಗಿದೆ', Mixed: 'ಮಿಶ್ರ',
    'Strong Positive Outlook': 'ಅತ್ಯುತ್ತಮ ಶುಭ ಫಲಿತಾಂಶ', 'Positive with Steady Effort': 'ಪ್ರಯತ್ನದಿಂದ ಯಶಸ್ಸು',
    'Mixed & Evolving': 'ಮಿಶ್ರ ಮತ್ತು ಪ್ರಗತಿಪರ', 'Patience & Care Advised': 'ತಾಳ್ಮೆ ಅಗತ್ಯ',
    'Very Supportive': 'ಅತ್ಯಂತ ಪೂರಕ', 'Steady Progress': 'ಸ್ಥಿರ ಪ್ರಗತಿ', 'Period of Change': 'ಬದಲಾವಣೆಯ ಕಾಲ',
    'Steady Growth': 'ಸ್ಥಿರ ವೃದ್ಧಿ', 'Mixed & Changing': 'ಬದಲಾಗುವ ಸಮಯ', 'Patience Needed': 'ತಾಳ್ಮೆ ಬೇಕು',
    'Uttama (Highly Compatible)': 'ಉತ್ತಮ ಹೊಂದಾಣಿಕೆ', 'Madhyama (Good Match)': 'ಮಧ್ಯಮ ಹೊಂದಾಣಿಕೆ',
    'Samanya (Moderate — Needs Care)': 'ಸಾಮಾನ್ಯ ಹೊಂದಾಣಿಕೆ', Challenging: 'ಸವಾಲಿನ',
    'Strong Promise': 'ಬಲವಾದ ಯೋಗ', 'Moderate / Conditional': 'ಮಧ್ಯಮ', 'Delayed or Challenging': 'ವಿಳಂಬ / ಕಠಿಣ',
    'Peak Harmony': 'ಉತ್ತಮ ಸಾಮರಸ್ಯ', 'Growth & Teamwork': 'ಪ್ರಗತಿ ಮತ್ತು ಸಹಕಾರ', 'Needs Patience': 'ತಾಳ್ಮೆ ಅಗತ್ಯ',
    Auspicious: 'ಶುಭ', Inauspicious: 'ಅಶುಭ',
    Best: 'ಶ್ರೇಷ್ಠ', Good: 'ಒಳ್ಳೆಯದು', Avoid: 'ತಪ್ಪಿಸಿ',
  },
  ml: {
    Shukla: 'ശുക്ലപക്ഷം', Krishna: 'കൃഷ്ണപക്ഷം',
    Exceptional: 'അത്യുത്തമം', Strong: 'ശക്തം', Moderate: 'മിതം', Balanced: 'സന്തുലിതം',
    Developing: 'വളർച്ചാ ഘട്ടം', 'Needs Care': 'ശ്രദ്ധ വേണം', 'Very Strong': 'വളരെ ശക്തം', Supportive: 'സഹായകം',
    'Green (Peak Day)': 'അത്യന്തം ശുഭദിവസം', 'Amber (Balanced Day)': 'സന്തുലിത ദിവസം', 'Red (Quiet / Mindful Day)': 'ശ്രദ്ധിക്കേണ്ട ദിവസം',
    'Very Auspicious': 'അത്യുത്തമം', Favorable: 'അനുകൂലം', 'Mixed / Caution': 'സമ്മിശ്രം / ശ്രദ്ധിക്കുക',
    Benefic: 'ശുഭം', Malefic: 'ദോഷകരം', Cancelled: 'ദോഷം നീങ്ങി', Mixed: 'സമ്മിശ്രം',
    'Strong Positive Outlook': 'മികച്ച ശുഭഫലം', 'Positive with Steady Effort': 'പരിശ്രമത്തിലൂടെ വിജയം',
    'Mixed & Evolving': 'സമ്മിശ്ര പുരോഗതി', 'Patience & Care Advised': 'ക്ഷമ ആവശ്യമാണ്',
    'Very Supportive': 'വളരെ അനുകൂലം', 'Steady Progress': 'സ്ഥിരമായ പുരോഗതി', 'Period of Change': 'മാറ്റങ്ങളുടെ കാലം',
    'Steady Growth': 'സ്ഥിരമായ വളർച്ച', 'Mixed & Changing': 'മാറ്റങ്ങളുള്ള സമയം', 'Patience Needed': 'ക്ഷമ വേണം',
    'Uttama (Highly Compatible)': 'ഉത്തമ പൊരുത്തം', 'Madhyama (Good Match)': 'മധ്യമ പൊരുത്തം',
    'Samanya (Moderate — Needs Care)': 'സാമാന്യ പൊരുത്തം', Challenging: 'വെല്ലുവിളി നിറഞ്ഞത്',
    'Strong Promise': 'ഉറച്ച യോഗം', 'Moderate / Conditional': 'മിതം', 'Delayed or Challenging': 'താമസം / തടസ്സം',
    'Peak Harmony': 'മികച്ച ഐക്യം', 'Growth & Teamwork': 'വളർച്ചയും സഹകരണവും', 'Needs Patience': 'ക്ഷമ വേണം',
    Auspicious: 'ശുഭം', Inauspicious: 'അശുഭം',
    Best: 'ശ്രേഷ്ഠം', Good: 'നല്ലത്', Avoid: 'ഒഴിവാക്കുക',
  },
  bn: {
    Shukla: 'শুক্লপক্ষ', Krishna: 'কৃষ্ণপক্ষ',
    Exceptional: 'অত্যন্ত উত্তম', Strong: 'শক্তিশালী', Moderate: 'মধ্যম', Balanced: 'ভারসাম্যপূর্ণ',
    Developing: 'উন্নয়নশীল', 'Needs Care': 'সতর্কতা প্রয়োজন', 'Very Strong': 'অতি শক্তিশালী', Supportive: 'সহায়ক',
    'Green (Peak Day)': 'অত্যন্ত শুভ দিন', 'Amber (Balanced Day)': 'ভারসাম্যপূর্ণ দিন', 'Red (Quiet / Mindful Day)': 'সংযমের দিন',
    'Very Auspicious': 'অত্যন্ত শুভ', Favorable: 'অনুকূল', 'Mixed / Caution': 'মিশ্র / সতর্কতা',
    Benefic: 'শুভ', Malefic: 'কঠিন', Cancelled: 'ভঙ্গ (রহিত)', Mixed: 'মিশ্র',
    'Strong Positive Outlook': 'অত্যন্ত ইতিবাচক যোগ', 'Positive with Steady Effort': 'চেষ্টায় সাফল্য',
    'Mixed & Evolving': 'মিশ্র ও উন্নতিশীল', 'Patience & Care Advised': 'ধৈর্য ও সতর্কতা রাখুন',
    'Very Supportive': 'অত্যন্ত অনুকূল', 'Steady Progress': 'ধারাবাহিক উন্নতি', 'Period of Change': 'পরিবর্তনের সময়',
    'Steady Growth': 'ক্রমাগত উন্নতি', 'Mixed & Changing': 'পরিবর্তনশীল সময়', 'Patience Needed': 'ধৈর্য প্রয়োজন',
    'Uttama (Highly Compatible)': 'উত্তম মিলন', 'Madhyama (Good Match)': 'মধ্যম (ভালো মিলন)',
    'Samanya (Moderate — Needs Care)': 'সাধারণ মিলন', Challenging: 'চ্যালেঞ্জিং',
    'Strong Promise': 'দৃঢ় সম্ভাবনা', 'Moderate / Conditional': 'মধ্যম', 'Delayed or Challenging': 'বিলম্ব বা বাধা',
    'Peak Harmony': 'চূড়ান্ত সামঞ্জস্য', 'Growth & Teamwork': 'উন্নতি ও সহযোগিতা', 'Needs Patience': 'ধৈর্য প্রয়োজন',
    Auspicious: 'শুভ', Inauspicious: 'অশুভ',
    Best: 'সর্বোত্তম', Good: 'শুভ', Avoid: 'বর্জনীয়',
  },
  mr: {
    Shukla: 'शुक्ल पक्ष', Krishna: 'कृष्ण पक्ष',
    Exceptional: 'अत्युत्तम', Strong: 'प्रबळ / मजबूत', Moderate: 'मध्यम', Balanced: 'संतुलित',
    Developing: 'विकासशील', 'Needs Care': 'काळजी आवश्यक', 'Very Strong': 'अतिशय बळकट', Supportive: 'पूरक',
    'Green (Peak Day)': 'अत्यंत शुभ दिवस', 'Amber (Balanced Day)': 'संतुलित दिवस', 'Red (Quiet / Mindful Day)': 'संयमाचा दिवस',
    'Very Auspicious': 'अत्यंत शुभ', Favorable: 'अनुकूल', 'Mixed / Caution': 'मिश्र / सावधगिरी',
    Benefic: 'शुभ', Malefic: 'कठीण', Cancelled: 'भंग (रद्द)', Mixed: 'मिश्र',
    'Strong Positive Outlook': 'अत्यंत सकारात्मक योग', 'Positive with Steady Effort': 'प्रयत्नांनी यश',
    'Mixed & Evolving': 'मिश्र व प्रगतीशील', 'Patience & Care Advised': 'संयम व काळजी घ्या',
    'Very Supportive': 'अत्यंत अनुकूल', 'Steady Progress': 'सातत्यपूर्ण प्रगती', 'Period of Change': 'बदलाचा काळ',
    'Steady Growth': 'निरंतर प्रगती', 'Mixed & Changing': 'बदलणारा काळ', 'Patience Needed': 'धीर आवश्यक',
    'Uttama (Highly Compatible)': 'उत्तम गुणमिलन', 'Madhyama (Good Match)': 'मध्यम (चांगले मिलन)',
    'Samanya (Moderate — Needs Care)': 'सामान्य मिलन', Challenging: 'आव्हानात्मक',
    'Strong Promise': 'प्रबळ शक्यता', 'Moderate / Conditional': 'मध्यम', 'Delayed or Challenging': 'विलंब / संघर्ष',
    'Peak Harmony': 'उत्तम सुसंवाद', 'Growth & Teamwork': 'प्रगती व सहकार्य', 'Needs Patience': 'संयम आवश्यक',
    Auspicious: 'शुभ', Inauspicious: 'अशुभ',
    Best: 'सर्वोत्तम', Good: 'शुभ / लाभ', Avoid: 'टाळावे',
    Excellent: 'उत्कृष्ट',
  },
};

export type TermKey =
  | 'yearlyPredictionsTitle'
  | 'risingSign' | 'moonAndStar' | 'sunAndSoul' | 'birthPanchang'
  | 'mainBirthChart' | 'divisionalChart' | 'clickHouseHint'
  | 'houseDetails' | 'lord' | 'placedInHouse' | 'savPoints' | 'occupants' | 'noneUnoccupied'
  | 'grahaTableTitle' | 'planet' | 'sign' | 'degree' | 'house' | 'nakshatra' | 'pada' | 'dignity' | 'avastha' | 'subLord'
  | 'upagrahasTitle' | 'point'
  | 'dailyAlignment' | 'alignmentScore' | 'powerWindow' | 'cautionWindow' | 'todaysDos' | 'todaysDonts' | 'dailyRitual'
  | 'avakhadaTitle' | 'ascendantReportTitle' | 'moonReportTitle' | 'planetaryConsiderationsTitle' | 'lifeDomainsTitle'
  | 'timelineTitle' | 'bhavaByBhavaTitle' | 'remediesTitle' | 'mantra' | 'gemstone' | 'charity' | 'lifestyle'
  | 'enquiryTitle' | 'askPlaceholder' | 'getReading' | 'savedEnquiries'
  | 'vimshottari' | 'yogini' | 'chara' | 'ashtottari' | 'kalachakra' | 'narayana' | 'charaKarakas'
  | 'start' | 'end' | 'duration' | 'current' | 'runningChapter'
  | 'varshaphalaTitle' | 'solarReturn' | 'muntha' | 'varshesha' | 'muddaDasha' | 'tajikaSahams'
  | 'shadbalaTitle' | 'bhavabalaTitle' | 'ashtakavargaTitle' | 'shodashvargaTitle' | 'vimshopakaTitle'
  | 'yogasTitle' | 'kpTitle' | 'rulingPlanets' | 'eventPromises' | 'arudhaPadas' | 'ishtaDevata'
  | 'nadiTitle' | 'prashnaTitle' | 'karyaSiddhi'
  | 'gocharTitle' | 'sadeSati' | 'choghadiya' | 'muhurtaTitle' | 'calendarTitle' | 'eclipsesTitle'
  | 'milanTitle' | 'totalScore' | 'ashtakoota' | 'dashakoota' | 'manglikCheck' | 'synastryTimeline'
  | 'vastuTitle' | 'astroGeoTitle' | 'bestFacing' | 'bestDesk' | 'bestSleep'
  | 'numerologyTitle' | 'loShuTitle' | 'lalKitabTitle' | 'btrTitle' | 'vaultTitle'
  | 'pdfModalTitle' | 'currentOptionPdf' | 'allOptionsPdf' | 'exportSelectedPdf' | 'downloadHtml'
  | 'summary' | 'score' | 'status' | 'direction' | 'city';

export const CALC_TERMS: Record<LangCode, Record<TermKey, string>> = {
  en: {
    yearlyPredictionsTitle: 'Full Year Horoscope & Planetary Transit Report',
    risingSign: 'Rising Sign (Lagna)', moonAndStar: 'Moon Sign & Birth Star', sunAndSoul: 'Sun Sign & Soul Driver', birthPanchang: 'Birth Day Almanac (Panchang)',
    mainBirthChart: 'Main Birth Chart (D-1)', divisionalChart: 'Divisional Chart', clickHouseHint: 'Click any house to read what it means in plain English',
    houseDetails: 'House Details', lord: 'Ruler (Lord)', placedInHouse: 'Placed in House', savPoints: 'House Strength (SAV)', occupants: 'Planets Inside', noneUnoccupied: 'Empty (Ruled solely by its Lord)',
    grahaTableTitle: 'Planetary Positions (Graha Sphuta)', planet: 'Planet', sign: 'Sign', degree: 'Degree', house: 'House', nakshatra: 'Nakshatra', pada: 'Pada', dignity: 'Dignity', avastha: 'Avastha', subLord: 'KP Sub-Lord',
    upagrahasTitle: 'Upagrahas (Shadow & Sensitive Points)', point: 'Point',
    dailyAlignment: "Today's Personalized Alignment", alignmentScore: 'Alignment Score', powerWindow: 'Power Window', cautionWindow: 'Caution Window', todaysDos: "Today's Do's", todaysDonts: "Today's Don'ts", dailyRitual: 'Daily Ritual & Focus',
    avakhadaTitle: 'Avakhada Chakra (Personal Profile)', ascendantReportTitle: 'Your Rising Sign (Ascendant) Life Report', moonReportTitle: 'Moon Sign & Birth Star Report', planetaryConsiderationsTitle: 'Planetary Considerations (All 9 Planets)', lifeDomainsTitle: 'Detailed Life Domain Reports',
    timelineTitle: '6-Year Breakthrough Roadmap', bhavaByBhavaTitle: '12 Houses (Bhava-by-Bhava Reading)', remediesTitle: 'Personalized Remedies & Practical Upayas', mantra: 'Mantra', gemstone: 'Gemstone', charity: 'Charity (Daan)', lifestyle: 'Daily Action',
    enquiryTitle: 'Ask About Your Horoscope', askPlaceholder: 'Ask about career, marriage, finances, health, travel, or timing...', getReading: 'Get Reading', savedEnquiries: 'Saved Questions & Answers',
    vimshottari: 'Vimshottari Mahadasha (120 Years)', yogini: 'Yogini Dasha (36 Years)', chara: 'Jaimini Chara Rashi Dasha', ashtottari: 'Ashtottari Dasha (108 Years)', kalachakra: 'Kalachakra Dasha', narayana: 'Narayana Rashi Dasha', charaKarakas: '7 Jaimini Chara Karakas',
    start: 'Start', end: 'End', duration: 'Duration', current: 'Active', runningChapter: 'Current Chapter',
    varshaphalaTitle: 'Annual Solar Return (Varshaphala)', solarReturn: 'Solar Return Moment', muntha: 'Muntha (Annual Spotlight)', varshesha: 'Varshesha (Year Lord)', muddaDasha: 'Mudda Dasha (365 Days)', tajikaSahams: 'Tajika Sahams & Annual Yogas',
    shadbalaTitle: 'Shadbala (Six-Fold Planetary Strength)', bhavabalaTitle: 'Bhavabala (House Strength)', ashtakavargaTitle: 'Ashtakavarga Points (SAV = 337)', shodashvargaTitle: 'Shodashvarga (16 Divisional Charts)', vimshopakaTitle: 'Vimshopaka Dignity (/20)',
    yogasTitle: 'Classical Yogas & Doshas', kpTitle: 'Krishnamurti Paddhati (KP System)', rulingPlanets: 'KP Ruling Planets', eventPromises: 'KP Event Promises', arudhaPadas: '12 Jaimini Arudha Padas', ishtaDevata: 'Ishta Devata (Guiding Deity)',
    nadiTitle: 'Bhrigu Nandi Nadi & BCP Age Wheel', prashnaTitle: 'Keraleeya Ashtamangala Prashna', karyaSiddhi: 'Success Score (Karya Siddhi)',
    gocharTitle: 'Live Gochar (Planetary Transits)', sadeSati: 'Saturn Sade Sati Status', choghadiya: 'Day & Night Choghadiya', muhurtaTitle: 'Shubha Muhurta Finder', calendarTitle: '30-Day Hindu Vrata & Moon Calendar', eclipsesTitle: 'Upcoming Solar & Lunar Eclipses',
    milanTitle: 'Kundali Milan (36-Guna Match)', totalScore: 'Total Compatibility Score', ashtakoota: 'Ashtakoota (36 Points)', dashakoota: 'Dashakoota (10 Checks)', manglikCheck: 'Manglik & Papa Samya Check', synastryTimeline: 'Multi-Year Synastry Timeline',
    vastuTitle: 'Personalized Vastu Shastra', astroGeoTitle: 'Global Astro-Cartography (Relocation)', bestFacing: 'Best Home Facing', bestDesk: 'Best Work Desk Facing', bestSleep: 'Best Sleeping Head Direction',
    numerologyTitle: 'Vedic Numerology & Name Vibration', loShuTitle: 'Lo Shu 3x3 Magic Square', lalKitabTitle: 'Lal Kitab Pakka Ghar & Karmic Rins', btrTitle: 'Birth Time Rectification (BTR)', vaultTitle: 'Family Vault & Alerts',
    pdfModalTitle: 'Download / Print PDF Report', currentOptionPdf: 'Current Option PDF', allOptionsPdf: 'Complete All-Options PDF', exportSelectedPdf: 'Export Selected PDF', downloadHtml: 'Download Offline HTML',
    summary: 'Summary', score: 'Score', status: 'Status', direction: 'Direction', city: 'City',
  },
  hi: {
    yearlyPredictionsTitle: 'संपूर्ण वार्षिक राशिफल एवं गोचर भविष्यवाणी',
    risingSign: 'लग्न (उदित राशि)', moonAndStar: 'चन्द्र राशि व नक्षत्र', sunAndSoul: 'सूर्य राशि व आत्मकारक', birthPanchang: 'जन्म पंचांग',
    mainBirthChart: 'मुख्य जन्म कुंडली (D-1)', divisionalChart: 'वर्ग कुंडली', clickHouseHint: 'सरल अर्थ जानने के लिए किसी भी भाव पर क्लिक करें',
    houseDetails: 'भाव विवरण', lord: 'भाव स्वामी', placedInHouse: 'स्थित भाव', savPoints: 'भाव बल (SAV बिंदु)', occupants: 'स्थित ग्रह', noneUnoccupied: 'कोई ग्रह नहीं (स्वामी द्वारा संचालित)',
    grahaTableTitle: 'ग्रह स्पष्ट (नवग्रह स्थिति)', planet: 'ग्रह', sign: 'राशि', degree: 'अंश', house: 'भाव', nakshatra: 'नक्षत्र', pada: 'चरण', dignity: 'स्थिति / बल', avastha: 'अवस्था', subLord: 'KP उप-स्वामी',
    upagrahasTitle: 'उपग्रह (गुलिक, मंदी आदि)', point: 'बिंदु',
    dailyAlignment: 'आज का व्यक्तिगत राशि-संरेखण', alignmentScore: 'दैनिक अंक', powerWindow: 'शुभ समय', cautionWindow: 'सावधानी समय', todaysDos: 'आज क्या करें', todaysDonts: 'आज क्या टालें', dailyRitual: 'दैनिक ध्यान व उपाय',
    avakhadaTitle: 'अवखड़ा चक्र (व्यक्तिगत पहचान)', ascendantReportTitle: 'लग्न व व्यक्तित्व पूर्ण फलादेश', moonReportTitle: 'चन्द्र राशि व जन्म नक्षत्र फल', planetaryConsiderationsTitle: 'नवग्रह फलादेश (सभी 9 ग्रह)', lifeDomainsTitle: 'प्रमुख जीवन क्षेत्र फलादेश',
    timelineTitle: 'आगामी 6 वर्षों का जीवन मार्ग', bhavaByBhavaTitle: 'द्वादश भाव फल (सभी 12 भाव)', remediesTitle: 'व्यक्तिगत उपाय व मार्गदर्शन', mantra: 'मंत्र', gemstone: 'रत्न', charity: 'दान', lifestyle: 'दैनिक आचरण',
    enquiryTitle: 'अपनी कुंडली से प्रश्न पूछें', askPlaceholder: 'करियर, विवाह, धन, स्वास्थ्य, विदेश यात्रा या समय के बारे में पूछें...', getReading: 'उत्तर प्राप्त करें', savedEnquiries: 'सहेजे गए प्रश्न व उत्तर',
    vimshottari: 'विंशोत्तरी महादशा (120 वर्ष)', yogini: 'योगिनी दशा (36 वर्ष)', chara: 'जैमिनी चर राशि दशा', ashtottari: 'अष्टोत्तरी दशा (108 वर्ष)', kalachakra: 'कालचक्र दशा', narayana: 'नारायण राशि दशा', charaKarakas: '7 जैमिनी चर कारक',
    start: 'प्रारंभ', end: 'समाप्ति', duration: 'अवधि', current: 'वर्तमान', runningChapter: 'वर्तमान दशा अध्याय',
    varshaphalaTitle: 'वार्षिक वर्षफल (ताजिक कुंडली)', solarReturn: 'सौर वर्ष प्रवेश समय', muntha: 'मुन्था (वार्षिक केंद्र बिंदु)', varshesha: 'वर्षेश (वर्ष स्वामी)', muddaDasha: 'मुद्दा दशा (365 दिन)', tajikaSahams: 'ताजिक सहम व योग',
    shadbalaTitle: 'षड्बल (छह-स्तरीय ग्रह बल)', bhavabalaTitle: 'भावबल (भाव शक्ति)', ashtakavargaTitle: 'अष्टकवर्ग तालिका (SAV = 337)', shodashvargaTitle: 'षोडशवर्ग (16 वर्ग कुंडलियां)', vimshopakaTitle: 'विंशोपक बल (/20)',
    yogasTitle: 'प्रमुख राजयोग, धनयोग व दोष', kpTitle: 'कृष्णमूर्ति पद्धति (KP सिस्टम)', rulingPlanets: 'KP रूलिंग प्लैनेट्स', eventPromises: 'KP घटना फल (Sub-Lord)', arudhaPadas: '12 आरूढ़ पद', ishtaDevata: 'इष्ट देवता मार्गदर्शन',
    nadiTitle: 'भृगु नंदी नाड़ी व आयु चक्र (BCP)', prashnaTitle: 'केरलीय अष्टमंगल प्रश्न (कवड़ी)', karyaSiddhi: 'कार्य सिद्धि अंक',
    gocharTitle: 'वर्तमान गोचर फल (ग्रह पारगमन)', sadeSati: 'शनि साढ़ेसाती स्थिति', choghadiya: 'दिन व रात्रि चौघड़िया', muhurtaTitle: 'शुभ मुहूर्त खोजक', calendarTitle: '30 दिवसीय व्रत व पंचांग कैलेंडर', eclipsesTitle: 'आगामी सूर्य व चंद्र ग्रहण',
    milanTitle: 'अष्टकूट कुंडली मिलान (36 गुण)', totalScore: 'कुल मिलान अंक', ashtakoota: 'अष्टकूट (36 गुण)', dashakoota: 'दशकूट (10 जांच)', manglikCheck: 'मांगलिक व पाप साम्य जांच', synastryTimeline: 'बहु-वर्षीय युगल तालमेल',
    vastuTitle: 'व्यक्तिगत वास्तु शास्त्र', astroGeoTitle: 'एस्ट्रो-कार्टोग्राफी (शुभ शहर)', bestFacing: 'सर्वोत्तम घर दिशा', bestDesk: 'कार्य डेस्क दिशा', bestSleep: 'सोने की उत्तम दिशा',
    numerologyTitle: 'वैदिक अंकशास्त्र व नाम अंक', loShuTitle: 'लो शू 3x3 अंक ग्रिड', lalKitabTitle: 'लाल किताब पक्का घर व ऋण', btrTitle: 'जन्म समय संशोधन (BTR)', vaultTitle: 'परिवार वॉल्ट व अलर्ट',
    pdfModalTitle: 'PDF रिपोर्ट डाउनलोड / प्रिंट करें', currentOptionPdf: 'वर्तमान टैब PDF', allOptionsPdf: 'सम्पूर्ण कुंडली PDF (सभी विकल्प)', exportSelectedPdf: 'चयनित PDF डाउनलोड करें', downloadHtml: 'ऑफ़लाइन HTML सहेजें',
    summary: 'सारांश', score: 'अंक', status: 'स्थिति', direction: 'दिशा', city: 'शहर',
  },
  ta: {
    yearlyPredictionsTitle: 'முழு ஆண்டு ஜாதகம் & கோச்சார பலன்கள்',
    risingSign: 'லக்னம் (Rising Sign)', moonAndStar: 'சந்திர ராசி & நட்சத்திரம்', sunAndSoul: 'சூரிய ராசி & ஆத்மகாரகன்', birthPanchang: 'பிறந்த நாள் பஞ்சாங்கம்',
    mainBirthChart: 'முதன்மை ஜாதகம் (D-1)', divisionalChart: 'வர்க்க சக்கரம்', clickHouseHint: 'எளிய விளக்கத்தை அறிய எந்த பாவத்தையும் கிளிக் செய்யவும்',
    houseDetails: 'பாவ விவரங்கள்', lord: 'அதிபதி', placedInHouse: 'அமர்ந்த பாவம்', savPoints: 'பாவ பலம் (SAV)', occupants: 'உள்ள கிரகங்கள்', noneUnoccupied: 'கிரகம் இல்லை (அதிபதி ஆட்சி)',
    grahaTableTitle: 'கிரக நிலைகள் (கிரக ஸ்புடம்)', planet: 'கிரகம்', sign: 'ராசி', degree: 'பாகை', house: 'பாவம்', nakshatra: 'நட்சத்திரம்', pada: 'பாதம்', dignity: 'நிலை / வலிமை', avastha: 'அவஸ்தை', subLord: 'KP உப-அதிபதி',
    upagrahasTitle: 'உபகிரகங்கள் (குளிகன், மாந்தி)', point: 'புள்ளி',
    dailyAlignment: 'இன்றைய தனிப்பட்ட கோள் பலன்', alignmentScore: 'இன்றைய மதிப்பெண்', powerWindow: 'சிறந்த நேரம்', cautionWindow: 'கவன நேரம்', todaysDos: 'இன்று செய்ய வேண்டியவை', todaysDonts: 'இன்று தவிர்க்க வேண்டியவை', dailyRitual: 'தினசரி வழிபாடு & கவனம்',
    avakhadaTitle: 'அவகஹட சக்கரம்', ascendantReportTitle: 'லக்னம் & ஆளுமை விரிவான பலன்', moonReportTitle: 'ராசி & நட்சத்திர பலன்', planetaryConsiderationsTitle: 'நவக்கிரக விரிவான பலன்கள்', lifeDomainsTitle: 'வாழ்க்கை துறை பலன்கள்',
    timelineTitle: 'அடுத்த 6 ஆண்டு வாழ்க்கை வரைபடம்', bhavaByBhavaTitle: '12 பாவங்களின் பலன்கள்', remediesTitle: 'தனிப்பட்ட பரிகாரங்கள் & வழிகாட்டுதல்', mantra: 'மந்திரம்', gemstone: 'ரத்தினம்', charity: 'தானம்', lifestyle: 'தினசரி செயல்',
    enquiryTitle: 'உங்கள் ஜாதக கேள்வி பதில்', askPlaceholder: 'தொழில், திருமணம், பணம், ஆரோக்கியம் அல்லது நேரம் பற்றி கேளுங்கள்...', getReading: 'பதில் பெறுக', savedEnquiries: 'சேமிக்கப்பட்ட கேள்விகள்',
    vimshottari: 'விம்சோத்தரி மகா தசை (120 ஆண்டு)', yogini: 'யோகினி தசை (36 ஆண்டு)', chara: 'ஜைமினி சர தசை', ashtottari: 'அஷ்டோத்தரி தசை (108 ஆண்டு)', kalachakra: 'காலசக்கர தசை', narayana: 'நாராயண தசை', charaKarakas: '7 ஜைமினி சர காரகர்கள்',
    start: 'தொடக்கம்', end: 'முடிவு', duration: 'கால அளவு', current: 'நடப்பு', runningChapter: 'தற்போதைய தசா காலம்',
    varshaphalaTitle: 'வருஷபலம் (ஆண்டு சூரிய பலன்)', solarReturn: 'சூரிய திரும்பும் நேரம்', muntha: 'முந்தா (ஆண்டு மையம்)', varshesha: 'வர்ஷேசன் (ஆண்டு அதிபதி)', muddaDasha: 'முத்தா தசை', tajikaSahams: 'தாஜிக சகாம் & யோகங்கள்',
    shadbalaTitle: 'ஷட்பலம் (அறுவகை கிரக பலம்)', bhavabalaTitle: 'பாவ பலம்', ashtakavargaTitle: 'அஷ்டகவர்க்கம் (SAV = 337)', shodashvargaTitle: 'ஷோடசவர்க்கம் (16 சக்கரங்கள்)', vimshopakaTitle: 'விம்சோபக பலம் (/20)',
    yogasTitle: 'யோகங்கள் & தோஷங்கள்', kpTitle: 'கிருஷ்ணமூர்த்தி பத்ததி (KP)', rulingPlanets: 'ஆளும் கிரகங்கள் (RP)', eventPromises: 'KP நிகழ்வு பலன்', arudhaPadas: '12 ஆரூட பாதங்கள்', ishtaDevata: 'இஷ்ட தெய்வம்',
    nadiTitle: 'பிருகு நந்தி நாடி & BCP', prashnaTitle: 'கேரள அஷ்டமங்கள பிரசன்னம்', karyaSiddhi: 'காரிய சித்தி மதிப்பெண்',
    gocharTitle: 'கோச்சார கிரக பெயர்ச்சி', sadeSati: 'சனி சதி / ஏழரை சனி நிலை', choghadiya: 'சோகாடியா நல்ல நேரம்', muhurtaTitle: 'சுப முகூர்த்தம்', calendarTitle: '30 நாள் விரத & பஞ்சாங்கம்', eclipsesTitle: 'வரவிருக்கும் கிரகணங்கள்',
    milanTitle: 'திருமணப் பொருத்தம் (36 புள்ளிகள்)', totalScore: 'மொத்த பொருத்த மதிப்பெண்', ashtakoota: 'அஷ்டகூட பொருத்தம்', dashakoota: 'தசகூட பொருத்தம்', manglikCheck: 'செவ்வாய் & பாப சாம்ய தோஷம்', synastryTimeline: 'கூட்டு வாழ்க்கை காலவரிசை',
    vastuTitle: 'தனிப்பட்ட வாஸ்து சாஸ்திரம்', astroGeoTitle: 'உலக நகரப் பொருத்தம்', bestFacing: 'சிறந்த வீட்டு திசை', bestDesk: 'வேலை மேசை திசை', bestSleep: 'தூங்கும் திசை',
    numerologyTitle: 'வேத எண் கணிதம்', loShuTitle: 'லோ ஷு 3x3 கட்டம்', lalKitabTitle: 'லால் கிதாப் & பரிகாரம்', btrTitle: 'பிறந்த நேர திருத்தம்', vaultTitle: 'குடும்ப சேமிப்பகம்',
    pdfModalTitle: 'PDF அறிக்கை பதிவிறக்கம் / அச்சிடு', currentOptionPdf: 'தற்போதைய பகுதி PDF', allOptionsPdf: 'முழு ஜாதக PDF (அனைத்தும்)', exportSelectedPdf: 'தேர்ந்தெடுத்த PDF பெறுக', downloadHtml: 'ஆஃப்லைன் HTML சேமி',
    summary: 'சுருக்கம்', score: 'மதிப்பெண்', status: 'நிலை', direction: 'திசை', city: 'நகரம்',
  },
  te: {
    yearlyPredictionsTitle: 'పూర్తి వార్షిక జాతకం & గోచార ఫలితాలు',
    risingSign: 'లగ్నం (Rising Sign)', moonAndStar: 'చంద్ర రాశి & జన్మ నక్షత్రం', sunAndSoul: 'సూర్య రాశి & ఆత్మకారకుడు', birthPanchang: 'జన్మ పంచాంగం',
    mainBirthChart: 'ప్రధాన జన్మ కుండలి (D-1)', divisionalChart: 'వర్గ చక్రం', clickHouseHint: 'సరళమైన అర్థం కోసం ఏదైనా భావంపై క్లిక్ చేయండి',
    houseDetails: 'భావ వివరాలు', lord: 'భావాధిపతి', placedInHouse: 'ఉన్న స్థానం', savPoints: 'భావ బలం (SAV)', occupants: 'ఉన్న గ్రహాలు', noneUnoccupied: 'గ్రహాలు లేవు (అధిపతి ఆధీనం)',
    grahaTableTitle: 'గ్రహ స్థితులు (గ్రహ స్ఫుటం)', planet: 'గ్రహం', sign: 'రాశి', degree: 'డిగ్రీలు', house: 'భావం', nakshatra: 'నక్షత్రం', pada: 'పాదం', dignity: 'స్థితి / బలం', avastha: 'అవస్థ', subLord: 'KP ఉప-అధిపతి',
    upagrahasTitle: 'ఉపగ్రహాలు (గులిక, మాంది)', point: 'బిందువు',
    dailyAlignment: 'నేటి వ్యక్తిగత రాశి ఫలం', alignmentScore: 'నేటి స్కోరు', powerWindow: 'శుభ సమయం', cautionWindow: 'జాగ్రత్త సమయం', todaysDos: 'నేడు చేయదగినవి', todaysDonts: 'నేడు నివారించాల్సినవి', dailyRitual: 'రోజువారీ సాధన',
    avakhadaTitle: 'అవకహడ చక్రం', ascendantReportTitle: 'లగ్నం & వ్యక్తిత్వ పూర్తి ఫలితాలు', moonReportTitle: 'చంద్ర రాశి & నక్షత్ర ఫలితం', planetaryConsiderationsTitle: 'నవగ్రహ విశ్లేషణ', lifeDomainsTitle: 'జీవిత విభాగాల ఫలితాలు',
    timelineTitle: 'వచ్చే 6 ఏళ్ల భవిష్యత్ ప్రణాళిక', bhavaByBhavaTitle: '12 భావాల ఫలితాలు', remediesTitle: 'వ్యక్తిగత పరిహారాలు & సూచనలు', mantra: 'మంత్రం', gemstone: 'రత్నం', charity: 'దానం', lifestyle: 'జీవన విధానం',
    enquiryTitle: 'మీ జాతకం గురించి అడగండి', askPlaceholder: 'కెరీర్, వివాహం, ధనం, ఆరోగ్యం లేదా సమయం గురించి అడగండి...', getReading: 'సమాధానం పొందండి', savedEnquiries: 'సేవ్ చేసిన ప్రశ్నలు',
    vimshottari: 'వింశోత్తరి మహాదశ (120 ఏళ్లు)', yogini: 'యోగిని దశ (36 ఏళ్లు)', chara: 'జైమిని చర దశ', ashtottari: 'అష్టోత్తరి దశ (108 ఏళ్లు)', kalachakra: 'కాలచక్ర దశ', narayana: 'నారాయణ దశ', charaKarakas: '7 చర కారకులు',
    start: 'ప్రారంభం', end: 'ముగింపు', duration: 'కాలం', current: 'ప్రస్తుత', runningChapter: 'ప్రస్తుత దశ అధ్యాయం',
    varshaphalaTitle: 'వార్షిక వర్షఫలం (సౌర చక్రం)', solarReturn: 'సూర్య ప్రవేశ సమయం', muntha: 'ముంథా (వార్షిక స్థానం)', varshesha: 'వర్షేశుడు', muddaDasha: 'ముద్దా దశ', tajikaSahams: 'తాజిక సహంలు & యోగాలు',
    shadbalaTitle: 'షడ్బలం (గ్రహ బలం)', bhavabalaTitle: 'భావ బలం', ashtakavargaTitle: 'అష్టకవర్గ (SAV = 337)', shodashvargaTitle: 'షోడశవర్గ (16 చక్రాలు)', vimshopakaTitle: 'వింశోపక బలం (/20)',
    yogasTitle: 'ప్రముఖ యోగాలు & దోషాలు', kpTitle: 'కృష్ణమూర్తి పద్ధతి (KP)', rulingPlanets: 'రూలింగ్ ప్లానెట్స్', eventPromises: 'KP ఫలితాలు', arudhaPadas: '12 ఆరూఢ పదాలు', ishtaDevata: 'ఇష్ట దేవత',
    nadiTitle: 'భృగు నంది నాడి & BCP', prashnaTitle: 'కేరళ అష్టమంగళ ప్రశ్న', karyaSiddhi: 'కార్య సిద్ధి స్కోరు',
    gocharTitle: 'గోచార గ్రహ సంచారం', sadeSati: 'ఏలినాటి శని స్థితి', choghadiya: 'చోఘడియా శుభ సమయాలు', muhurtaTitle: 'శుభ ముహూర్తాలు', calendarTitle: '30 రోజుల వ్రత క్యాలెండర్', eclipsesTitle: 'రాబోయే గ్రహణాలు',
    milanTitle: 'కుండలి మిలన్ (36 గుణాలు)', totalScore: 'మొత్తం పొంతన స్కోరు', ashtakoota: 'అష్టకూట (36)', dashakoota: 'దశకూట (10)', manglikCheck: 'కుజ దోష & పాప సామ్యం', synastryTimeline: 'దాంపత్య కాలక్రమం',
    vastuTitle: 'వ్యక్తిగత వాస్తు శాస్త్రం', astroGeoTitle: 'ప్రపంచ నగర అనుకూలత', bestFacing: 'ఉత్తమ ఇంటి దిశ', bestDesk: 'పని డెస్క్ దిశ', bestSleep: 'నిద్రించే దిశ',
    numerologyTitle: 'వేద సంఖ్యాశాస్త్రం', loShuTitle: 'లో షూ 3x3 గ్రిడ్', lalKitabTitle: 'లాల్ కితాబ్ & పరిహారాలు', btrTitle: 'జన్మ సమయ సవరణ', vaultTitle: 'కుటుంబ వాల్ట్',
    pdfModalTitle: 'PDF నివేదిక డౌన్‌లోడ్ / ప్రింట్', currentOptionPdf: 'ప్రస్తుత విభాగం PDF', allOptionsPdf: 'పూర్తి కుండలి PDF (అన్నీ)', exportSelectedPdf: 'ఎంచుకున్న PDF పొందండి', downloadHtml: 'ఆఫ్‌లైన్ HTML సేవ్',
    summary: 'సారాంశం', score: 'స్కోరు', status: 'స్థితి', direction: 'దిశ', city: 'నగరం',
  },
  kn: {
    yearlyPredictionsTitle: 'ಸಂಪೂರ್ಣ ವಾರ್ಷಿಕ ಜಾತಕ ಮತ್ತು ಗೋಚಾರ ಭವಿಷ್ಯ',
    risingSign: 'ಲಗ್ನ (Rising Sign)', moonAndStar: 'ಚಂದ್ರ ರಾಶಿ ಮತ್ತು ನಕ್ಷತ್ರ', sunAndSoul: 'ಸೂರ್ಯ ರಾಶಿ ಮತ್ತು ಆತ್ಮಕಾರಕ', birthPanchang: 'ಜನ್ಮ ಪಂಚಾಂಗ',
    mainBirthChart: 'ಮುಖ್ಯ ಜನ್ಮ ಕುಂಡಲಿ (D-1)', divisionalChart: 'ವರ್ಗ ಕುಂಡಲಿ', clickHouseHint: 'ಸರಳ ಅರ್ಥಕ್ಕಾಗಿ ಯಾವುದೇ ಭಾವವನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ',
    houseDetails: 'ಭಾವ ವಿವರಗಳು', lord: 'ಭಾವಾಧಿಪತಿ', placedInHouse: 'ಸ್ಥಿತ ಭಾವ', savPoints: 'ಭಾವ ಬಲ (SAV)', occupants: 'ಇರುವ ಗ್ರಹಗಳು', noneUnoccupied: 'ಖಾಲಿ (ಅಧಿಪತಿ ಆಡಳಿತ)',
    grahaTableTitle: 'ಗ್ರಹ ಸ್ಥಿತಿಗಳು (ಗ್ರಹ ಸ್ಫುಟ)', planet: 'ಗ್ರಹ', sign: 'ರಾಶಿ', degree: 'ಅಂಶ', house: 'ಭಾವ', nakshatra: 'ನಕ್ಷತ್ರ', pada: 'ಪಾದ', dignity: 'ಸ್ಥಿತಿ / ಬಲ', avastha: 'ಅವಸ್ಥೆ', subLord: 'KP ಉಪ-ಅಧಿಪತಿ',
    upagrahasTitle: 'ಉಪಗ್ರಹಗಳು (ಗುಲಿಕ, ಮಾಂದಿ)', point: 'ಬಿಂದು',
    dailyAlignment: 'ಇಂದಿನ ವೈಯಕ್ತಿಕ ಜಾತಕ ಫಲ', alignmentScore: 'ಇಂದಿನ ಅಂಕ', powerWindow: 'ಶುಭ ಸಮಯ', cautionWindow: 'ಎಚ್ಚರಿಕೆ ಸಮಯ', todaysDos: 'ಇಂದು ಮಾಡಬಹುದಾದುದು', todaysDonts: 'ಇಂದು ತಪ್ಪಿಸಬೇಕಾದುದು', dailyRitual: 'ದೈನಂದಿನ ಆಚರಣೆ',
    avakhadaTitle: 'ಅವಕಹಡ ಚಕ್ರ', ascendantReportTitle: 'ಲಗ್ನ ಮತ್ತು ವ್ಯಕ್ತಿತ್ವ ವರದಿ', moonReportTitle: 'ಚಂದ್ರ ರಾಶಿ ಮತ್ತು ನಕ್ಷತ್ರ ವರದಿ', planetaryConsiderationsTitle: 'ನವಗ್ರಹ ವಿಶ್ಲೇಷಣೆ', lifeDomainsTitle: 'ಜೀವನ ವಿಭಾಗಗಳ ವರದಿ',
    timelineTitle: 'ಮುಂದಿನ 6 ವರ್ಷಗಳ ಮುನ್ನೋಟ', bhavaByBhavaTitle: '12 ಭಾವಗಳ ಫಲ', remediesTitle: 'ವೈಯಕ್ತಿಕ ಪರಿಹಾರಗಳು', mantra: 'ಮಂತ್ರ', gemstone: 'ರತ್ನ', charity: 'ದಾನ', lifestyle: 'ದೈನಂದಿನ ನಡವಳಿಕೆ',
    enquiryTitle: 'ನಿಮ್ಮ ಜಾತಕ ಪ್ರಶ್ನೋತ್ತರ', askPlaceholder: 'ವೃತ್ತಿ, ವಿವಾಹ, ಹಣಕಾಸು, ಆರೋಗ್ಯದ ಬಗ್ಗೆ ಕೇಳಿ...', getReading: 'ಉತ್ತರ ಪಡೆಯಿರಿ', savedEnquiries: 'ಉಳಿಸಿದ ಪ್ರಶ್ನೆಗಳು',
    vimshottari: 'ವಿಂಶೋತ್ತರಿ ಮಹಾದಶೆ (120 ವರ್ಷ)', yogini: 'ಯೋಗಿನಿ ದಶೆ (36 ವರ್ಷ)', chara: 'ಜೈಮಿನಿ ಚರ ದಶೆ', ashtottari: 'ಅಷ್ಟೋತ್ತರಿ ದಶೆ', kalachakra: 'ಕಾಲಚಕ್ರ ದಶೆ', narayana: 'ನಾರಾಯಣ ದಶೆ', charaKarakas: '7 ಚರ ಕಾರಕರು',
    start: 'ಪ್ರಾರಂಭ', end: 'ಅಂತ್ಯ', duration: 'ಅವಧಿ', current: 'ಪ್ರಸ್ತುತ', runningChapter: 'ಪ್ರಸ್ತುತ ದಶಾ ಅವಧಿ',
    varshaphalaTitle: 'ವಾರ್ಷಿಕ ವರ್ಷಫಲ', solarReturn: 'ಸೌರ ಮರುಪ್ರವೇಶ ಸಮಯ', muntha: 'ಮುಂಥಾ', varshesha: 'ವರ್ಷೇಶ', muddaDasha: 'ಮುದ್ದಾ ದಶೆ', tajikaSahams: 'ತಾಜಿಕ ಸಹಮ್ ಮತ್ತು ಯೋಗಗಳು',
    shadbalaTitle: 'ಷಡ್ಬಲ (ಗ್ರಹ ಶಕ್ತಿ)', bhavabalaTitle: 'ಭಾವಬಲ', ashtakavargaTitle: 'ಅಷ್ಟಕವರ್ಗ (SAV = 337)', shodashvargaTitle: 'ಷೋಡಶವರ್ಗ (16 ಚಕ್ರಗಳು)', vimshopakaTitle: 'ವಿಂಶೋಪಕ ಬಲ (/20)',
    yogasTitle: 'ಯೋಗಗಳು ಮತ್ತು ದೋಷಗಳು', kpTitle: 'ಕೆಪಿ (KP) ಪದ್ಧತಿ', rulingPlanets: 'ರೂಲಿಂಗ್ ಪ್ಲಾನೆಟ್ಸ್', eventPromises: 'KP ಫಲಿತಾಂಶ', arudhaPadas: '12 ಆರೂಢ ಪದಗಳು', ishtaDevata: 'ಇಷ್ಟ ದೇವತೆ',
    nadiTitle: 'ಭೃಗು ನಂದಿ ನಾಡಿ ಮತ್ತು BCP', prashnaTitle: 'ಕೇರಳೀಯ ಅಷ್ಟಮಂಗಳ ಪ್ರಶ್ನೆ', karyaSiddhi: 'ಕಾರ್ಯ ಸಿದ್ಧಿ ಅಂಕ',
    gocharTitle: 'ಗೋಚಾರ ಗ್ರಹ ಸಂಚಾರ', sadeSati: 'ಸಾಡೇಸಾತಿ ಶನಿ ಸ್ಥಿತಿ', choghadiya: 'ಚೋಘಡಿಯಾ ಸಮಯ', muhurtaTitle: 'ಶುಭ ಮುಹೂರ್ತ', calendarTitle: '30 ದಿನಗಳ ವ್ರತ ಕ್ಯಾಲೆಂಡರ್', eclipsesTitle: 'ಮುಂಬರುವ ಗ್ರಹಣಗಳು',
    milanTitle: 'ಕುಂಡಲಿ ಮಿಲನ (36 ಗುಣ)', totalScore: 'ಒಟ್ಟು ಅಂಕಗಳು', ashtakoota: 'ಅಷ್ಟಕೂಟ (36)', dashakoota: 'ದಶಕೂಟ (10)', manglikCheck: 'ಕುಜ ದೋಷ ಮತ್ತು ಪಾಪ ಸಾಮ್ಯ', synastryTimeline: 'ದಾಂಪತ್ಯ ಕಾಲಾನುಕ್ರಮ',
    vastuTitle: 'ವೈಯಕ್ತಿಕ ವಾಸ್ತು ಶಾಸ್ತ್ರ', astroGeoTitle: 'ಜಾಗತಿಕ ನಗರ ಹೊಂದಾಣಿಕೆ', bestFacing: 'ಉತ್ತಮ ಮನೆ ದಿಕ್ಕು', bestDesk: 'ಕೆಲಸದ ಮೇಜಿನ ದಿಕ್ಕು', bestSleep: 'ಮಲಗುವ ದಿಕ್ಕು',
    numerologyTitle: 'ವೈದಿಕ ಸಂಖ್ಯಾಶಾಸ್ತ್ರ', loShuTitle: 'ಲೋ ಶೂ 3x3 ಗ್ರಿಡ್', lalKitabTitle: 'ಲಾಲ್ ಕಿತಾಬ್ ಮತ್ತು ಪರಿಹಾರ', btrTitle: 'ಜನ್ಮ ಸಮಯ ತಿದ್ದುಪಡಿ', vaultTitle: 'ಕುಟುಂಬ ವಾಲ್ಟ್',
    pdfModalTitle: 'PDF ವರದಿ ಡೌನ್‌ಲೋಡ್ / ಪ್ರಿಂಟ್', currentOptionPdf: 'ಪ್ರಸ್ತುತ ಆಯ್ಕೆ PDF', allOptionsPdf: 'ಸಂಪೂರ್ಣ ಕುಂಡಲಿ PDF (ಎಲ್ಲವೂ)', exportSelectedPdf: 'ಆಯ್ದ PDF ರಫ್ತು', downloadHtml: 'ಆಫ್‌ಲೈನ್ HTML ಉಳಿಸಿ',
    summary: 'ಸಾರಾಂಶ', score: 'ಅಂಕ', status: 'ಸ್ಥಿತಿ', direction: 'ದಿಕ್ಕು', city: 'ನಗರ',
  },
  ml: {
    yearlyPredictionsTitle: 'സമ്പൂർണ്ണ വാർഷിക ജാതകവും ഗോചര ഫലങ്ങളും',
    risingSign: 'ലഗ്നം (Rising Sign)', moonAndStar: 'ചന്ദ്ര രാശി & നക്ഷത്രം', sunAndSoul: 'സൂര്യ രാശി & ആത്മകാരകൻ', birthPanchang: 'ജന്മ പഞ്ചാംഗം',
    mainBirthChart: 'പ്രധാന ജാതക ചക്രം (D-1)', divisionalChart: 'വർഗ്ഗ ചക്രം', clickHouseHint: 'ലളിതമായ അർത്ഥം കാണാൻ ഏതെങ്കിലും ഭാവത്തിൽ ക്ലിക്ക് ചെയ്യുക',
    houseDetails: 'ഭാവ വിവരങ്ങൾ', lord: 'ഭാവാധിപൻ', placedInHouse: 'നിൽക്കുന്ന ഭാവം', savPoints: 'ഭാവബലം (SAV)', occupants: 'നിൽക്കുന്ന ഗ്രഹങ്ങൾ', noneUnoccupied: 'ഗ്രഹങ്ങളില്ല (അധിപൻ ഭരിക്കുന്നു)',
    grahaTableTitle: 'ഗ്രഹ നില (ഗ്രഹ സ്ഫുടം)', planet: 'ഗ്രഹം', sign: 'രാശി', degree: 'ഡിഗ്രി', house: 'ഭാവം', nakshatra: 'നക്ഷത്രം', pada: 'പാദം', dignity: 'ബലം / നില', avastha: 'അവസ്ഥ', subLord: 'KP സബ്-ലോർഡ്',
    upagrahasTitle: 'ഉപഗ്രഹങ്ങൾ (ഗുളികൻ, മാന്ദി)', point: 'ബിന്ദു',
    dailyAlignment: 'ഇന്നത്തെ ജ്യോതിഷ പൊരുത്തം', alignmentScore: 'ഇന്നത്തെ സ്കോർ', powerWindow: 'ശുഭ സമയം', cautionWindow: 'ശ്രദ്ധിക്കേണ്ട സമയം', todaysDos: 'ഇന്ന് ചെയ്യാവുന്നവ', todaysDonts: 'ഇന്ന് ഒഴിവാക്കേണ്ടവ', dailyRitual: 'ദൈനംദിന പ്രാർത്ഥന',
    avakhadaTitle: 'അവകഹഡ ചക്രം', ascendantReportTitle: 'ലഗ്നവും വ്യക്തിത്വ ഫലവും', moonReportTitle: 'രാശി & നക്ഷത്ര ഫലം', planetaryConsiderationsTitle: 'നവഗ്രഹ ഫലങ്ങൾ', lifeDomainsTitle: 'ജീവിത മേഖലകളിലെ ഫലം',
    timelineTitle: 'അടുത്ത 6 വർഷത്തെ പ്രവചനം', bhavaByBhavaTitle: '12 ഭാവങ്ങളുടെ ഫലം', remediesTitle: 'പരിഹാരങ്ങളും നിർദ്ദേശങ്ങളും', mantra: 'മന്ത്രം', gemstone: 'രത്നം', charity: 'ദാനം', lifestyle: 'ജീവിതരീതി',
    enquiryTitle: 'ജാതക സംശയങ്ങൾ ചോദിക്കാം', askPlaceholder: 'തൊഴിൽ, വിവാഹം, ധനം, ആരോഗ്യം എന്നിവയെക്കുറിച്ച് ചോദിക്കുക...', getReading: 'ഫലം കാണുക', savedEnquiries: 'സൂക്ഷിച്ച ചോദ്യങ്ങൾ',
    vimshottari: 'വിംശോത്തരി മഹാദശ (120 വർഷം)', yogini: 'യോഗിനി ദശ (36 വർഷം)', chara: 'ജൈമിനി ചര ദശ', ashtottari: 'അഷ്ടോത്തരി ദശ', kalachakra: 'കാലചക്ര ദശ', narayana: 'നാരായണ ദശ', charaKarakas: '7 ചര കാരകന്മാർ',
    start: 'തുടക്കം', end: 'അവസാനം', duration: 'കാലാവധി', current: 'നിലവിലെ', runningChapter: 'നിലവിലെ ദശാഘട്ടം',
    varshaphalaTitle: 'വാർഷിക വർഷഫലം', solarReturn: 'സൂര്യ സംക്രമ സമയം', muntha: 'മുന്ഥ', varshesha: 'വർഷാധിപൻ', muddaDasha: 'മുദ്ദാ ദശ', tajikaSahams: 'താജിക സഹം & യോഗങ്ങൾ',
    shadbalaTitle: 'ഷഡ്ബലം (ഗ്രഹ ശക്തി)', bhavabalaTitle: 'ഭാവബലം', ashtakavargaTitle: 'അഷ്ടകവർഗ്ഗം (SAV = 337)', shodashvargaTitle: 'ഷോഡശവർഗ്ഗം (16 ചക്രങ്ങൾ)', vimshopakaTitle: 'വിംശോപക ബലം (/20)',
    yogasTitle: 'യോഗങ്ങളും ദോഷങ്ങളും', kpTitle: 'കെപി (KP) രീതി', rulingPlanets: 'ഭരിക്കുന്ന ഗ്രഹങ്ങൾ', eventPromises: 'KP സംഭവ ഫലങ്ങൾ', arudhaPadas: '12 ആരൂഢ പദങ്ങൾ', ishtaDevata: 'ഇഷ്ടദേവത',
    nadiTitle: 'ഭൃഗു നന്ദി നാഡി & BCP', prashnaTitle: 'കേരളീയ അഷ്ടമംഗല പ്രശ്നം', karyaSiddhi: 'കാര്യസിദ്ധി സ്കോർ',
    gocharTitle: 'ഗോചര ഗ്രഹനില', sadeSati: 'ശനിദോഷം / കണ്ടകശനി', choghadiya: 'ശുഭ സമയങ്ങൾ', muhurtaTitle: 'ശുഭ മുഹൂർത്തം', calendarTitle: '30 ദിവസത്തെ പഞ്ചാംഗം', eclipsesTitle: 'വരാനിരിക്കുന്ന ഗ്രഹണങ്ങൾ',
    milanTitle: 'ജാതകപ്പൊരുത്തം (36 പോയിന്റ്)', totalScore: 'ആകെ പൊരുത്തം', ashtakoota: 'അഷ്ടകൂടം (36)', dashakoota: 'ദശകൂടം (10)', manglikCheck: 'ചൊവ്വാദോഷം & പാപസാമ്യം', synastryTimeline: 'ദാമ്പത്യ കാലഘട്ടങ്ങൾ',
    vastuTitle: 'വ്യക്തിഗത വാസ്തു ശാസ്ത്രം', astroGeoTitle: 'ലോക നഗര പൊരുത്തം', bestFacing: 'മികച്ച വീടിന്റെ ദിശ', bestDesk: 'ജോലി മേശയുടെ ദിശ', bestSleep: 'ഉറങ്ങേണ്ട ദിശ',
    numerologyTitle: 'സംഖ്യാശാസ്ത്രം', loShuTitle: 'ലോ ഷു 3x3 ചതുരം', lalKitabTitle: 'ലാൽ കിതാബ് & പരിഹാരങ്ങൾ', btrTitle: 'ജനനസമയ പരിശോധന', vaultTitle: 'കുടുംബ ശേഖരം',
    pdfModalTitle: 'PDF റിപ്പോർട്ട് ഡൗൺലോഡ് / പ്രിന്റ്', currentOptionPdf: 'നിലവിലെ വിഭാഗം PDF', allOptionsPdf: 'മുഴുവൻ ജാതക PDF (എല്ലാം)', exportSelectedPdf: 'തിരഞ്ഞെടുത്ത PDF', downloadHtml: 'ഓഫ്‌ലൈൻ HTML',
    summary: 'സംഗ്രഹം', score: 'സ്കോർ', status: 'നില', direction: 'ദിശ', city: 'നഗരം',
  },
  bn: {
    yearlyPredictionsTitle: 'সম্পূর্ণ বাৎসরিক কোষ্ঠী ও গোচর ভবিষ্যৎবাণী',
    risingSign: 'লগ্ন (Rising Sign)', moonAndStar: 'চন্দ্র রাশি ও নক্ষত্র', sunAndSoul: 'সূর্য রাশি ও আত্মকারক', birthPanchang: 'জন্ম পঞ্জিকা',
    mainBirthChart: 'মূল জন্ম কুণ্ডলী (D-1)', divisionalChart: 'বর্গ কুণ্ডলী', clickHouseHint: 'সহজ ব্যাখ্যার জন্য যেকোনো ভাবে ক্লিক করুন',
    houseDetails: 'ভাবের বিবরণ', lord: 'ভাবাধিপতি', placedInHouse: 'অবস্থান ভাব', savPoints: 'ভাব বল (SAV)', occupants: 'অবস্থিত গ্রহ', noneUnoccupied: 'খালি (অধিপতি শাসিত)',
    grahaTableTitle: 'গ্রহ স্ফুট (নবগ্রহ অবস্থান)', planet: 'গ্রহ', sign: 'রাশি', degree: 'ডিগ্রি', house: 'ভাব', nakshatra: 'নক্ষত্র', pada: 'পাদ', dignity: 'অবস্থা / বল', avastha: 'অবস্থা', subLord: 'KP উপ-অধিপতি',
    upagrahasTitle: 'উপগ্রহ (গুলিক, মান্দি)', point: 'বিন্দু',
    dailyAlignment: 'আজকের ব্যক্তিগত রাশিফল', alignmentScore: 'আজকের স্কোর', powerWindow: 'শুভ সময়', cautionWindow: 'সতর্ক সময়', todaysDos: 'আজ করণীয়', todaysDonts: 'আজ বর্জনীয়', dailyRitual: 'দৈনিক অনুশীলন',
    avakhadaTitle: 'অবকহড়া চক্র', ascendantReportTitle: 'লগ্ন ও ব্যক্তিত্বের সম্পূর্ণ বিবরণ', moonReportTitle: 'চন্দ্র রাশি ও নক্ষত্র ফল', planetaryConsiderationsTitle: 'নবগ্রহ বিচার', lifeDomainsTitle: 'জীবনের বিভিন্ন ক্ষেত্রের ফল',
    timelineTitle: 'আগামী ৬ বছরের জীবন রূপরেখা', bhavaByBhavaTitle: '১২ ভাবের ফল', remediesTitle: 'ব্যক্তিগত প্রতিকার ও উপায়', mantra: 'মন্ত্র', gemstone: 'রত্ন', charity: 'দান', lifestyle: 'দৈনন্দিন অভ্যাস',
    enquiryTitle: 'আপনার কুণ্ডলী নিয়ে প্রশ্ন করুন', askPlaceholder: 'কর্মজীবন, বিবাহ, অর্থ, স্বাস্থ্য বা সময় নিয়ে জিজ্ঞাসা করুন...', getReading: 'উত্তর জানুন', savedEnquiries: 'সংরক্ষিত প্রশ্নোত্তর',
    vimshottari: 'বিংশোত্তরী মহাদশা (১২০ বছর)', yogini: 'যোগিনী দশা (৩৬ বছর)', chara: 'জৈমিনি চর দশা', ashtottari: 'অষ্টোত্তরী দশা', kalachakra: 'কালচক্র দশা', narayana: 'নারায়ণ দশা', charaKarakas: '৭ চর কারক',
    start: 'শুরু', end: 'শেষ', duration: 'সময়কাল', current: 'চলমান', runningChapter: 'বর্তমান দশা অধ্যায়',
    varshaphalaTitle: 'বার্ষিক বর্ষফল', solarReturn: 'সৌর প্রত্যাবর্তন সময়', muntha: 'মুন্থা', varshesha: 'বর্ষেশ', muddaDasha: 'মুদ্দা দশা', tajikaSahams: 'তাজিক সহম ও যোগ',
    shadbalaTitle: 'ষড়বল (গ্রহের ৬ বল)', bhavabalaTitle: 'ভাববল', ashtakavargaTitle: 'অষ্টকবর্গ (SAV = ৩৩৭)', shodashvargaTitle: 'ষোড়শবর্গ (১৬ ছক)', vimshopakaTitle: 'বিংশোপক বল (/২০)',
    yogasTitle: 'রাজযোগ ও দোষ বিচার', kpTitle: 'কৃষ্ণমূর্তি পদ্ধতি (KP)', rulingPlanets: 'শাসক গ্রহ (RP)', eventPromises: 'KP ঘটনা ফল', arudhaPadas: '১২ আরূঢ় পদ', ishtaDevata: 'ইষ্ট দেবতা',
    nadiTitle: 'ভৃগু নন্দী নাড়ী ও BCP', prashnaTitle: 'কেরলীয় অষ্টমঙ্গল প্রশ্ন', karyaSiddhi: 'কার্যসিদ্ধি স্কোর',
    gocharTitle: 'বর্তমান গোচর ফল', sadeSati: 'শনি সাড়েসাতি বিচার', choghadiya: 'চৌঘড়িয়া শুভ সময়', muhurtaTitle: 'শুভ মুহূর্ত', calendarTitle: '৩০ দিনের ব্রত ও পঞ্জিকা', eclipsesTitle: 'আসন্ন সূর্য ও চন্দ্রগ্রহণ',
    milanTitle: 'কুণ্ডলী মিলন (৩৬ গুণ)', totalScore: 'মোট মিলন স্কোর', ashtakoota: 'অষ্টকূট (৩৬)', dashakoota: 'দশকূট (১০)', manglikCheck: 'মাঙ্গলিক ও পাপসাম্য', synastryTimeline: 'যৌথ জীবন সময়রেখা',
    vastuTitle: 'ব্যক্তিগত বাস্তু শাস্ত্র', astroGeoTitle: 'গ্লোবাল শহর সামঞ্জস্য', bestFacing: 'শ্রেষ্ঠ গৃহমুখ', bestDesk: 'কাজের ডেস্কের দিক', bestSleep: 'শয়নের দিক',
    numerologyTitle: 'বৈদিক সংখ্যাতত্ত্ব', loShuTitle: 'লো শু ৩x৩ গ্রিড', lalKitabTitle: 'লাল কিতাব ও প্রতিকার', btrTitle: 'জন্ম সময় সংশোধন', vaultTitle: 'পারিবারিক ভল্ট',
    pdfModalTitle: 'PDF রিপোর্ট ডাউনলোড / প্রিন্ট', currentOptionPdf: 'বর্তমান অপশন PDF', allOptionsPdf: 'সম্পূর্ণ কুণ্ডলী PDF (সব অপশন)', exportSelectedPdf: 'নির্বাচিত PDF ডাউনলোড', downloadHtml: 'অফলাইন HTML সেভ',
    summary: 'সারসংক্ষেপ', score: 'স্কোর', status: 'অবস্থা', direction: 'দিক', city: 'শহর',
  },
  mr: {
    yearlyPredictionsTitle: 'संपूर्ण वार्षिक कुंडली व गोचर भविष्यवाणी',
    risingSign: 'लग्न (Rising Sign)', moonAndStar: 'चंद्र रास व जन्म नक्षत्र', sunAndSoul: 'सूर्य रास व आत्मकारक', birthPanchang: 'जन्म पंचांग',
    mainBirthChart: 'मुख्य जन्म कुंडली (D-1)', divisionalChart: 'वर्ग कुंडली', clickHouseHint: 'सोपा अर्थ वाचण्यासाठी कोणत्याही स्थानावर क्लिक करा',
    houseDetails: 'स्थान तपशील', lord: 'स्थानाधिपती', placedInHouse: 'स्थित स्थान', savPoints: 'स्थान बळ (SAV)', occupants: 'स्थित ग्रह', noneUnoccupied: 'रिक्त (स्वामी नियंत्रित)',
    grahaTableTitle: 'ग्रह स्पष्ट (नवग्रह स्थिती)', planet: 'ग्रह', sign: 'रास', degree: 'अंश', house: 'स्थान', nakshatra: 'नक्षत्र', pada: 'चरण', dignity: 'स्थिती / बळ', avastha: 'अवस्था', subLord: 'KP उप-स्वामी',
    upagrahasTitle: 'उपग्रह (गुलिक, मांदी)', point: 'बिंदू',
    dailyAlignment: 'आजचे वैयक्तिक ग्रहमान', alignmentScore: 'आजचे गुण', powerWindow: 'शुभ वेळ', cautionWindow: 'सावधगिरीची वेळ', todaysDos: 'आज काय करावे', todaysDonts: 'आज काय टाळावे', dailyRitual: 'दैनिक उपासना',
    avakhadaTitle: 'अवकहडा चक्र', ascendantReportTitle: 'लग्न व व्यक्तिमत्व सखोल फळ', moonReportTitle: 'चंद्र रास व नक्षत्र फळ', planetaryConsiderationsTitle: 'नवग्रह फलादेश', lifeDomainsTitle: 'जीवन क्षेत्र फलादेश',
    timelineTitle: 'पुढील ६ वर्षांचा मार्ग', bhavaByBhavaTitle: '१२ स्थानांचे फलादेश', remediesTitle: 'वैयक्तिक उपाय व मार्गदर्शन', mantra: 'मंत्र', gemstone: 'रत्न', charity: 'दान', lifestyle: 'दैनंदिन आचरण',
    enquiryTitle: 'तुमच्या कुंडलीबद्दल प्रश्न विचारा', askPlaceholder: 'करिअर, विवाह, पैसा, आरोग्य किंवा वेळेबद्दल विचारा...', getReading: 'उत्तर मिळवा', savedEnquiries: 'जतन केलेले प्रश्नोत्तर',
    vimshottari: 'विंशोत्तरी महादशा (१२० वर्षे)', yogini: 'योगिनी दशा (३६ वर्षे)', chara: 'जैमिनी चर दशा', ashtottari: 'अष्टोत्तरी दशा', kalachakra: 'कालचक्र दशा', narayana: 'नारायण दशा', charaKarakas: '७ चर कारक',
    start: 'सुरुवात', end: 'समाप्ती', duration: 'कालावधी', current: 'सध्याचा', runningChapter: 'सध्याचा दशा अध्याय',
    varshaphalaTitle: 'वार्षिक वर्षफल (ताजिक कुंडली)', solarReturn: 'सौर वर्ष प्रवेश', muntha: 'मुंथा', varshesha: 'वर्षेश', muddaDasha: 'मुद्दा दशा', tajikaSahams: 'ताजिक सहम व योग',
    shadbalaTitle: 'षड्बल (ग्रह शक्ती)', bhavabalaTitle: 'भावबल', ashtakavargaTitle: 'अष्टकवर्ग (SAV = ३३७)', shodashvargaTitle: 'षोडशवर्ग (१६ कुंडल्या)', vimshopakaTitle: 'विंशोपक बळ (/२०)',
    yogasTitle: 'प्रमुख योग व दोष', kpTitle: 'कृष्णमूर्ती पद्धती (KP)', rulingPlanets: 'रुलिंग प्लॅनेट्स', eventPromises: 'KP घटना फळ', arudhaPadas: '१२ आरूढ पदे', ishtaDevata: 'इष्ट देवता',
    nadiTitle: 'भृगू नंदी नाडी व BCP', prashnaTitle: 'केरळ अष्टमंगल प्रश्न', karyaSiddhi: 'कार्यसिद्धी गुण',
    gocharTitle: 'गोचर ग्रह भ्रमण', sadeSati: 'शनि साडेसाती स्थिती', choghadiya: 'चौघडिया शुभ वेळा', muhurtaTitle: 'शुभ मुहूर्त', calendarTitle: '३० दिवसांचे पंचांग व व्रत', eclipsesTitle: 'आगामी सूर्य व चंद्रग्रहण',
    milanTitle: 'कुंडली मिलन (३६ गुण)', totalScore: 'एकूण गुणमिलन', ashtakoota: 'अष्टकूट (३६)', dashakoota: 'दशकूट (१०)', manglikCheck: 'मंगळ व पापसाम्य तपासणी', synastryTimeline: 'सहजीवनाचा काळ',
    vastuTitle: 'वैयक्तिक वास्तुशास्त्र', astroGeoTitle: 'जागतिक शहर सुसंगती', bestFacing: 'उत्तम घर दिशा', bestDesk: 'कामाच्या टेबलाची दिशा', bestSleep: 'झोपण्याची उत्तम दिशा',
    numerologyTitle: 'वैदिक अंकशास्त्र', loShuTitle: 'लो शू ३x३ ग्रिड', lalKitabTitle: 'लाल किताब व उपाय', btrTitle: 'जन्मवेळ दुरुस्ती', vaultTitle: 'कुटुंब व्हॉल्ट',
    pdfModalTitle: 'PDF अहवाल डाउनलोड / प्रिंट करा', currentOptionPdf: 'सध्याचा विभाग PDF', allOptionsPdf: 'संपूर्ण कुंडली PDF (सर्व पर्याय)', exportSelectedPdf: 'निवडलेला PDF काढा', downloadHtml: 'ऑफलाइन HTML जतन करा',
    summary: 'सारांश', score: 'गुण', status: 'स्थिती', direction: 'दिशा', city: 'शहर',
  },
};

export function localizeSignName(signIndexOrName: number | string, lang: LangCode): string {
  if (typeof signIndexOrName === 'number') {
    const idx = ((signIndexOrName % 12) + 12) % 12;
    return SIGN_NAMES_I18N[lang]?.[idx] ?? SIGNS[idx].name;
  }
  const foundIdx = SIGNS.findIndex(
    (s) => s.name.toLowerCase() === signIndexOrName.toLowerCase() || s.sanskrit.toLowerCase() === signIndexOrName.toLowerCase()
  );
  if (foundIdx >= 0) return SIGN_NAMES_I18N[lang]?.[foundIdx] ?? signIndexOrName;
  return signIndexOrName;
}

export function localizePlanetName(planet: PlanetId, lang: LangCode): string {
  return PLANET_NAMES_I18N[lang]?.[planet] ?? planet;
}

export function localizePlanetAbbr(planet: PlanetId, lang: LangCode): string {
  return PLANET_ABBR_I18N[lang]?.[planet] ?? PLANET_ABBR_I18N.en[planet];
}

export function localizeNakshatraName(idxOrName: number | string, lang: LangCode): string {
  if (typeof idxOrName === 'number') {
    const idx = Math.max(0, Math.min(26, idxOrName));
    return NAKSHATRA_NAMES_I18N[lang]?.[idx] ?? NAKSHATRAS[idx].name;
  }
  const foundIdx = NAKSHATRAS.findIndex((n) => n.name.toLowerCase() === idxOrName.toLowerCase());
  if (foundIdx >= 0) return NAKSHATRA_NAMES_I18N[lang]?.[foundIdx] ?? idxOrName;
  return idxOrName;
}

export function localizeDignity(dignity: DignityType, lang: LangCode): string {
  return DIGNITY_I18N[lang]?.[dignity] ?? dignity;
}

export function localizeHouseTheme(house: number, lang: LangCode): string {
  return HOUSE_THEMES_I18N[lang]?.[house] ?? HOUSE_THEMES_I18N.en[house] ?? `House ${house}`;
}

export function localizeVerdict(text: string, lang: LangCode): string {
  return VERDICT_I18N[lang]?.[text] ?? text;
}

export function localizeVara(vara: string, lang: LangCode): string {
  return VARA_I18N[lang]?.[vara] ?? vara;
}

export function localizeTerm(key: TermKey, lang: LangCode): string {
  return CALC_TERMS[lang]?.[key] ?? CALC_TERMS.en[key];
}
