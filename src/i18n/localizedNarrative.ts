import type { KundaliChart, PlanetId } from '../engine/types';
import type { DailyCosmicAlignment } from '../engine/dailyCosmic';
import type { VarshaphalaResult } from '../engine/varshaphala';
import type { MilanResult } from '../engine/compatibility';
import type { EnquiryResponse } from '../engine/enquiry';
import type {
  YearlyAstronomicalAlert,
  YearlyCategoryScore,
  YearlyHoroscopeReport,
  YearlyMajorTransit,
  YearlyMonthForecast,
  YearlyQuarterlyOutlook,
} from '../engine/yearlyPredictions';
import type { LangCode } from './translations';
import { formatDateDMY, formatDatesInText } from '../utils/dateFormat';
import {
  localizeDignity,
  localizeHouseTheme,
  localizeNakshatraName,
  localizePlanetName,
  localizeSignName,
  localizeVerdict,
} from './astroDictionaries';

const DOMAIN_NAMES_I18N: Record<LangCode, Record<string, string>> = {
  en: { career: 'Career & Calling', finance: 'Wealth & Prosperity', love: 'Love, Marriage & Relationships', health: 'Health & Vitality', education: 'Education & Intellect', spirituality: 'Dharma & Inner Peace' },
  hi: { career: 'करियर व आजीविका', finance: 'धन व समृद्धि', love: 'प्रेम, विवाह व संबंध', health: 'स्वास्थ्य व ऊर्जा', education: 'शिक्षा व बुद्धि', spirituality: 'धर्म, आध्यात्म व शांति' },
  ta: { career: 'தொழில் & பதவி', finance: 'செல்வம் & பொருளாதாரம்', love: 'காதல், திருமணம் & உறவுகள்', health: 'ஆரோக்கியம் & ஆற்றல்', education: 'கல்வி & அறிவு', spirituality: 'ஆன்மீகம் & மன அமைதி' },
  te: { career: 'ఉద్యోగం & వృత్తి', finance: 'ధనం & సంపద', love: 'ప్రేమ, వివాహం & సంబంధాలు', health: 'ఆరోగ్యం & శక్తి', education: 'విద్య & మేధస్సు', spirituality: 'ధర్మం & మనశ్శాంతి' },
  kn: { career: 'ವೃತ್ತಿ ಮತ್ತು ಜೀವನೋಪಾಯ', finance: 'ಧನ ಮತ್ತು ಸಮೃದ್ಧಿ', love: 'ಪ್ರೀತಿ, ವಿವಾಹ ಮತ್ತು ಸಂಬಂಧ', health: 'ಆರೋಗ್ಯ ಮತ್ತು ಚೈತನ್ಯ', education: 'ಶಿಕ್ಷಣ ಮತ್ತು ಬುದ್ಧಿವಂತಿಕೆ', spirituality: 'ಧರ್ಮ ಮತ್ತು ಮನಃಶಾಂತಿ' },
  ml: { career: 'തൊഴിലും കരിയറും', finance: 'ധനവും സമൃദ്ധിയും', love: 'പ്രണയവും വിവാഹവും', health: 'ആരോഗ്യവും ഊർജ്ജവും', education: 'വിദ്യാഭ്യാസവും ബുദ്ധിയും', spirituality: 'ആത്മീയതയും മനസ്സമാധാനവും' },
  bn: { career: 'কর্মজীবন ও পেশা', finance: 'ধন ও সমৃদ্ধি', love: 'প্রেম, বিবাহ ও সম্পর্ক', health: 'স্বাস্থ্য ও প্রাণশক্তি', education: 'শিক্ষা ও মেধা', spirituality: 'ধর্ম ও মানসিক শান্তি' },
  mr: { career: 'करिअर व व्यवसाय', finance: 'संपत्ती व समृद्धी', love: 'प्रेम, विवाह व नातेसंबंध', health: 'आरोग्य व उत्साह', education: 'शिक्षण व बुद्धिमत्ता', spirituality: 'धर्म व मनःशांती' },
};

export function localizeDomainTitle(id: string, fallback: string, lang: LangCode): string {
  return DOMAIN_NAMES_I18N[lang]?.[id] ?? fallback;
}

export function localizeHouseReadingText(chart: KundaliChart, house: number, englishFallback: string, lang: LangCode): string {
  if (lang === 'en') return englishFallback;
  const bhava = chart.bhavas[house - 1];
  const sign = localizeSignName(bhava.signIndex, lang);
  const lord = localizePlanetName(bhava.lord, lang);
  const theme = localizeHouseTheme(house, lang);
  const targetTheme = localizeHouseTheme(bhava.lordHouse, lang);
  const occupants = bhava.occupants.map((p) => localizePlanetName(p, lang)).join(', ');

  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `${house}वें भाव (${theme}) में ${sign} राशि है। इस भाव के स्वामी ${lord} ${bhava.lordHouse}वें भाव (${targetTheme}) में स्थित हैं। ${occupants ? `इस भाव में स्थित ग्रह (${occupants}) सीधे इन विषयों को सक्रिय करते हैं।` : 'यह भाव मुख्य रूप से अपने स्वामी की स्थिति से फल देता है।'} अष्टकवर्ग बल: ${bhava.savBindus} बिंदु।`,
    ta: `${house}-ம் பாவத்தில் (${theme}) ${sign} ராசி உள்ளது. இதன் அதிபதி ${lord} ${bhava.lordHouse}-ம் பாவத்தில் (${targetTheme}) அமர்ந்துள்ளார். ${occupants ? `இங்கு உள்ள கிரகங்கள் (${occupants}) இப்பாவ பலன்களை நேரடியாக இயக்குகின்றன.` : 'இப்பாவ பலன்கள் அதிபதியின் நிலையைப் பொறுத்து அமையும்.'} அஷ்டகவர்க்க பலம்: ${bhava.savBindus} புள்ளிகள்.`,
    te: `${house}వ భావంలో (${theme}) ${sign} రాశి ఉంది. ఈ భావాధిపతి ${lord} ${bhava.lordHouse}వ భావంలో (${targetTheme}) స్థితి చెందారు. ${occupants ? `ఇక్కడ ఉన్న గ్రహాలు (${occupants}) ఈ ఫలితాలను ప్రత్యక్షంగా ప్రేరేపిస్తాయి.` : 'ఈ భావ ఫలితాలు ప్రధానంగా భావాధిపతి బలంపై ఆధారపడతాయి.'} అష్టకవర్గ బలం: ${bhava.savBindus} బిందువులు.`,
    kn: `${house}ನೇ ಭಾವದಲ್ಲಿ (${theme}) ${sign} ರಾಶಿ ಇದೆ. ಈ ಭಾವದ ಅಧಿಪತಿ ${lord} ${bhava.lordHouse}ನೇ ಭಾವದಲ್ಲಿ (${targetTheme}) ಸ್ಥಿತರಾಗಿದ್ದಾರೆ. ${occupants ? `ಇಲ್ಲಿರುವ ಗ್ರಹಗಳು (${occupants}) ಈ ವಿಷಯಗಳನ್ನು ನೇರವಾಗಿ ಪ್ರಭಾವಿಸುತ್ತವೆ.` : 'ಈ ಭಾವವು ತನ್ನ ಅಧಿಪತಿಯ ಬಲದ ಮೂಲಕ ಫಲ ನೀಡುತ್ತದೆ.'} ಅಷ್ಟಕವರ್ಗ ಬಲ: ${bhava.savBindus} ಬಿಂದುಗಳು.`,
    ml: `${house}-ാം ഭാവത്തിൽ (${theme}) ${sign} രാശിയാണ്. ഈ ഭാവാധിപൻ ${lord} ${bhava.lordHouse}-ാം ഭാവത്തിൽ (${targetTheme}) നിൽക്കുന്നു. ${occupants ? `ഇവിടെ നിൽക്കുന്ന ഗ്രഹങ്ങൾ (${occupants}) ഈ ഫലങ്ങളെ നേരിട്ട് സ്വാധീനിക്കുന്നു.` : 'ഈ ഭാവത്തിന്റെ ഫലം ഭാവാധിപന്റെ ബലത്തെ ആശ്രയിച്ചിരിക്കുന്നു.'} അഷ്ടകവർഗ്ഗ ബലം: ${bhava.savBindus} ബിന്ദുക്കൾ.`,
    bn: `${house}ম ভাবে (${theme}) ${sign} রাশি অবস্থিত। এই ভাবের অধিপতি ${lord} ${bhava.lordHouse}ম ভাবে (${targetTheme}) অবস্থান করছেন। ${occupants ? `এখানে অবস্থিত গ্রহগুলি (${occupants}) সরাসরি এই ক্ষেত্রটিকে সক্রিয় করে।` : 'এই ভাবটি মূলত এর অধিপতির অবস্থানের মাধ্যমে ফল প্রদান করে।'} অষ্টকবর্গ বল: ${bhava.savBindus} বিন্দু।`,
    mr: `${house}व्या स्थानात (${theme}) ${sign} रास आहे. या स्थानाचा स्वामी ${lord} हा ${bhava.lordHouse}व्या स्थानात (${targetTheme}) स्थित आहे. ${occupants ? `येथे असलेले ग्रह (${occupants}) या फलांना थेट चालना देतात.` : 'हे स्थान प्रामुख्याने आपल्या स्वामीच्या स्थितीनुसार फळ देते.'} अष्टकवर्ग बळ: ${bhava.savBindus} बिंदू.`,
  };
  return T[lang];
}

export function localizeAscendantParagraphs(
  chart: KundaliChart,
  fallback: { headline: string; p1: string; p2: string; p3: string; p4: string },
  lang: LangCode
): { headline: string; p1: string; p2: string; p3: string; p4: string } {
  if (lang === 'en') return fallback;
  const lagnaSign = localizeSignName(chart.ascendant.signIndex, lang);
  const lagnaLord = localizePlanetName(chart.ascendant.lord, lang);
  const lagnaBhava = chart.planets[chart.ascendant.lord]?.houseWholeSign ?? 1;
  const lagnaTheme = localizeHouseTheme(lagnaBhava, lang);
  const h10Lord = localizePlanetName(chart.bhavas[9].lord, lang);
  const h7Lord = localizePlanetName(chart.bhavas[6].lord, lang);

  const map: Record<Exclude<LangCode, 'en'>, { headline: string; p1: string; p2: string; p3: string; p4: string }> = {
    hi: {
      headline: `${lagnaSign} लग्न संपूर्ण फलादेश`,
      p1: `आपका जन्म ${lagnaSign} लग्न में हुआ है, जिसके स्वामी ${lagnaLord} ${lagnaBhava}वें भाव (${lagnaTheme}) में स्थित हैं। यह संयोग आपके स्वभाव, आत्मविश्वास और जीवन के मुख्य उद्देश्य को दर्शाता है।`,
      p2: `करियर व कर्मक्षेत्र (10वां भाव) के स्वामी ${h10Lord} ${chart.bhavas[9].lordHouse}वें भाव में हैं, जो आपके कार्य-कौशल, प्रतिष्ठा और व्यावसायिक उन्नति की दिशा तय करते हैं।`,
      p3: `विवाह व साझेदारी (7वां भाव) के स्वामी ${h7Lord} ${chart.bhavas[6].lordHouse}वें भाव में स्थित होकर रिश्तों में संतुलन, संवाद और आपसी समझ को महत्वपूर्ण बनाते हैं।`,
      p4: `स्वास्थ्य और मानसिक शांति के लिए नियमित दिनचर्या, प्राणायाम और संतुलित आहार इस लग्न के लिए विशेष लाभकारी रहता है।`,
    },
    ta: {
      headline: `${lagnaSign} லக்னம் முழுப் பலன்கள்`,
      p1: `உங்கள் ஜாதகம் ${lagnaSign} லக்னத்தில் அமைந்துள்ளது. லக்னாதிபதி ${lagnaLord} ${lagnaBhava}-ம் பாவத்தில் (${lagnaTheme}) உள்ளார். இது உங்கள் ஆளுமை மற்றும் வாழ்க்கை நோக்கத்தை வடிவமைக்கிறது.`,
      p2: `தொழில் ஸ்தானமான 10-ம் பாவ அதிபதி ${h10Lord} ${chart.bhavas[9].lordHouse}-ம் பாவத்தில் இருப்பதால் உங்கள் பணி மற்றும் புகழ் அந்தத் துறையின் வழியே வளரும்.`,
      p3: `திருமண மற்றும் கூட்டுறவு பாவமான 7-ம் அதிபதி ${h7Lord} ${chart.bhavas[6].lordHouse}-ம் பாவத்தில் உள்ளதால் உறவுகளில் புரிதலும் சமநிலையும் அவசியமாகிறது.`,
      p4: `உடல் நலம் மற்றும் மன அமைதிக்கு முறையான ஓய்வும் தினசரி தியானமும் சிறந்த பலனைத் தரும்.`,
    },
    te: {
      headline: `${lagnaSign} లగ్న పూర్తి ఫలితాలు`,
      p1: `మీరు ${lagnaSign} లగ్నంలో జన్మించారు. లగ్నాధిపతి ${lagnaLord} ${lagnaBhava}వ భావంలో (${lagnaTheme}) ఉండటం మీ వ్యక్తిత్వం మరియు జీవిత దిశను సూచిస్తుంది.`,
      p2: `ఉద్యోగ స్థానం (10వ భావం) అధిపతి ${h10Lord} ${chart.bhavas[9].lordHouse}వ భావంలో ఉండి వృత్తిపరమైన పురోగతిని నడిపిస్తారు.`,
      p3: `వివాహం & భాగస్వామ్య స్థానం (7వ భావం) అధిపతి ${h7Lord} ${chart.bhavas[6].lordHouse}వ భావంలో ఉండటం వల్ల సంబంధాల్లో సహనం, స్పష్టమైన సంభాషణ శుభాన్నిస్తాయి.`,
      p4: `ఆరోగ్యం మరియు మానసిక ప్రశాంతత కోసం సమతుల్య జీవనశైలి పాటించడం మేలు చేస్తుంది.`,
    },
    kn: {
      headline: `${lagnaSign} ಲಗ್ನ ಸಂಪೂರ್ಣ ಫಲ`,
      p1: `ನಿಮ್ಮ ಜನ್ಮ ${lagnaSign} ಲಗ್ನದಲ್ಲಾಗಿದೆ. ಲಗ್ನಾಧಿಪತಿ ${lagnaLord} ${lagnaBhava}ನೇ ಭಾವದಲ್ಲಿ (${lagnaTheme}) ನೆಲೆಸಿದ್ದಾರೆ. ಇದು ನಿಮ್ಮ ಸ್ವಭಾವ ಮತ್ತು ಗುರಿಯನ್ನು ತೋರಿಸುತ್ತದೆ.`,
      p2: `ವೃತ್ತಿ ಸ್ಥಾನದ (10ನೇ ಭಾವ) ಅಧಿಪತಿ ${h10Lord} ${chart.bhavas[9].lordHouse}ನೇ ಭಾವದಲ್ಲಿರುವುದರಿಂದ ನಿಮ್ಮ ವೃತ್ತಿಜೀವನ ಮತ್ತು ಗೌರವ ಬೆಳೆಯುತ್ತದೆ.`,
      p3: `ವಿವಾಹ ಮತ್ತು ಪಾಲುದಾರಿಕೆಯ 7ನೇ ಭಾವದ ಅಧಿಪತಿ ${h7Lord} ${chart.bhavas[6].lordHouse}ನೇ ಭಾವದಲ್ಲಿದ್ದು ಸಂಬಂಧಗಳಲ್ಲಿ ಪರಸ್ಪರ ವಿಶ್ವಾಸವನ್ನು ಬಯಸುತ್ತದೆ.`,
      p4: `ಉತ್ತಮ ಆರೋಗ್ಯಕ್ಕಾಗಿ ನಿಯಮಿತ ದಿನಚರಿ ಮತ್ತು ಪ್ರಾಣಾಯಾಮ ಸಹಕಾರಿ.`,
    },
    ml: {
      headline: `${lagnaSign} ലഗ്ന സമ്പൂർണ്ണ ഫലം`,
      p1: `നിങ്ങളുടെ ജാതകം ${lagnaSign} ലഗ്നത്തിലാണ്. ലഗ്നാധിപൻ ${lagnaLord} ${lagnaBhava}-ാം ഭാവത്തിൽ (${lagnaTheme}) നിൽക്കുന്നത് നിങ്ങളുടെ വ്യക്തിത്വത്തെയും ജീവിതലക്ഷ്യത്തെയും രൂപപ്പെടുത്തുന്നു.`,
      p2: `തൊഴിൽ ഭാവമായ 10-ാം ഭാവാധിപൻ ${h10Lord} ${chart.bhavas[9].lordHouse}-ാം ഭാവത്തിൽ നിൽക്കുന്നത് കരിയറിലെ വളർച്ചയ്ക്ക് ദിശ നൽകുന്നു.`,
      p3: `വിവാഹ ഭാവമായ 7-ാം ഭാവാധിപൻ ${h7Lord} ${chart.bhavas[6].lordHouse}-ാം ഭാവത്തിൽ നിൽക്കുന്നത് ബന്ധങ്ങളിൽ ക്ഷമയും പരസ്പര ധാരണയും നൽകുന്നു.`,
      p4: `ആരോഗ്യത്തിനും മനസ്സമാധാനത്തിനുമായി ചിട്ടയായ ജീവിതശൈലിയും ധ്യാനവും ഉത്തമമാണ്.`,
    },
    bn: {
      headline: `${lagnaSign} লগ্নের সম্পূর্ণ ফলাফল`,
      p1: `আপনার জন্ম ${lagnaSign} লগ্নে এবং লগ্নাধিপতি ${lagnaLord} ${lagnaBhava}ম ভাবে (${lagnaTheme}) অবস্থান করছেন। এটি আপনার স্বভাব ও জীবনের মূল দিশা নির্ধারণ করে।`,
      p2: `কর্মস্থানের (১০ম ভাব) অধিপতি ${h10Lord} ${chart.bhavas[9].lordHouse}ম ভাবে থেকে আপনার কর্মজীবন ও সামাজিক প্রতিষ্ঠাকে এগিয়ে নিয়ে যান।`,
      p3: `দাম্পত্য ও অংশীদারিত্বের ৭ম পতি ${h7Lord} ${chart.bhavas[6].lordHouse}ম ভাবে থাকায় সম্পর্কের ক্ষেত্রে পারস্পরিক বোঝাপড়া গুরুত্বপূর্ণ।`,
      p4: `সুস্থ শরীর ও প্রশান্ত মনের জন্য নিয়মিত দিনচর্চা এবং যোগাভ্যাস বিশেষভাবে উপকারী।`,
    },
    mr: {
      headline: `${lagnaSign} लग्न संपूर्ण फलादेश`,
      p1: `तुमचा जन्म ${lagnaSign} लग्नात झाला असून लग्नाधिपती ${lagnaLord} हा ${lagnaBhava}व्या स्थानात (${lagnaTheme}) आहे. हे तुमच्या व्यक्तिमत्वाची आणि जीवनप्रवासाची दिशा दर्शवते.`,
      p2: `कर्मस्थान (१०वे स्थान) स्वामी ${h10Lord} हा ${chart.bhavas[9].lordHouse}व्या स्थानात असल्याने तुमच्या करिअर व प्रतिष्ठेची वाढ त्या दिशेने होते.`,
      p3: `सप्तमेश (विवाह स्थान स्वामी) ${h7Lord} हा ${chart.bhavas[6].lordHouse}व्या स्थानात असल्याने नातेसंबंधांमध्ये संवाद व समजूतदारपणा महत्वाचा ठरतो.`,
      p4: `आरोग्य व मनःशांतीसाठी नियमित व्यायाम, ध्यान व संतुलित आहार उपयुक्त ठरतो.`,
    },
  };
  return map[lang];
}

export function localizeMoonParagraphs(
  chart: KundaliChart,
  fallback: { headline: string; p1: string; p2: string; p3: string },
  lang: LangCode
): { headline: string; p1: string; p2: string; p3: string } {
  if (lang === 'en') return fallback;
  const moonSign = localizeSignName(chart.planets.Moon.signIndex, lang);
  const nakName = localizeNakshatraName(chart.planets.Moon.nakshatraIndex, lang);
  const nakLord = localizePlanetName(chart.planets.Moon.nakshatraLord, lang);
  const moonHouse = chart.planets.Moon.houseWholeSign;
  const pada = chart.planets.Moon.nakshatraPada;

  const map: Record<Exclude<LangCode, 'en'>, { headline: string; p1: string; p2: string; p3: string }> = {
    hi: {
      headline: `${moonSign} राशि · ${nakName} नक्षत्र (चरण ${pada})`,
      p1: `आपकी जन्म राशि ${moonSign} है और चंद्रमा कुंडली के ${moonHouse}वें भाव में स्थित होकर आपके मन, भावनाओं और निर्णय क्षमता को प्रभावित कर रहे हैं।`,
      p2: `आपका जन्म ${nakName} नक्षत्र में हुआ है जिसके स्वामी ${nakLord} हैं। यह नक्षत्र आपकी अंतर्ज्ञान शक्ति, स्वभाव और जीवन की लय तय करता है।`,
      p3: `${nakName} नक्षत्र के ${pada}वें चरण में जन्म होने से आपके विचारों में स्पष्टता व विशेष रचनात्मक ऊर्जा रहती है।`,
    },
    ta: {
      headline: `${moonSign} ராசி · ${nakName} நட்சத்திரம் (பாதம் ${pada})`,
      p1: `உங்கள் சந்திர ராசி ${moonSign} ஆகும். சந்திரன் ${moonHouse}-ம் பாவத்தில் இருப்பது உங்கள் மனம் மற்றும் உணர்வுகளை வழிநடத்துகிறது.`,
      p2: `உங்கள் ஜென்ம நட்சத்திரம் ${nakName}, இதன் அதிபதி ${nakLord}. இது உங்கள் இயல்பான திறமை மற்றும் மனோபலத்தை காட்டுகிறது.`,
      p3: `${pada}-ம் பாதம் உங்கள் சிந்தனையிலும் செயலிலும் தனித்துவமான நுட்பத்தை வழங்குகிறது.`,
    },
    te: {
      headline: `${moonSign} రాశి · ${nakName} నక్షత్రం (పాదం ${pada})`,
      p1: `మీ జన్మ రాశి ${moonSign}. చంద్రుడు ${moonHouse}వ భావంలో ఉండటం మీ మనస్సు మరియు భావోద్వేగాలను ప్రభావితం చేస్తుంది.`,
      p2: `మీ జన్మ నక్షత్రం ${nakName} (అధిపతి ${nakLord}). ఇది మీ సహజ ప్రతిభను మరియు అంతర్దృష్టిని సూచిస్తుంది.`,
      p3: `${pada}వ పాదం మీ ఆలోచనా విధానంలో స్థిరత్వం మరియు ప్రత్యేక లక్ష్యాన్ని ఇస్తుంది.`,
    },
    kn: {
      headline: `${moonSign} ರಾಶಿ · ${nakName} ನಕ್ಷತ್ರ (ಪಾದ ${pada})`,
      p1: `ನಿಮ್ಮ ಜನ್ಮ ರಾಶಿ ${moonSign}. ಚಂದ್ರನು ${moonHouse}ನೇ ಭಾವದಲ್ಲಿರುವುದು ನಿಮ್ಮ ಮನಸ್ಸು ಮತ್ತು ಭಾವನೆಗಳನ್ನು ರೂಪಿಸುತ್ತದೆ.`,
      p2: `ನಿಮ್ಮ ಜನ್ಮ ನಕ್ಷತ್ರ ${nakName}, ಇದರ ಅಧಿಪತಿ ${nakLord}. ಇದು ನಿಮ್ಮ ಸ್ವಾಭಾವಿಕ ಗುಣ ಮತ್ತು ಬುದ್ಧಿವಂತಿಕೆಯನ್ನು ತೋರಿಸುತ್ತದೆ.`,
      p3: `${pada}ನೇ ಪಾದವು ನಿಮ್ಮ ಚಿಂತನೆ ಮತ್ತು ಕಾರ್ಯಶೈಲಿಗೆ ವಿಶೇಷ ಬಲ ನೀಡುತ್ತದೆ.`,
    },
    ml: {
      headline: `${moonSign} രാശി · ${nakName} നക്ഷത്രം (പാദം ${pada})`,
      p1: `നിങ്ങളുടെ ജന്മരാശി ${moonSign} ആണ്. ചന്ദ്രൻ ${moonHouse}-ാം ഭാവത്തിൽ നിൽക്കുന്നത് നിങ്ങളുടെ മനസ്സിനെയും വികാരങ്ങളെയും നയിക്കുന്നു.`,
      p2: `ജന്മനക്ഷത്രം ${nakName} (അധിപൻ ${nakLord}). ഇത് നിങ്ങളുടെ സഹജമായ കഴിവുകളും ആന്തരിക ശക്തിയും കാണിക്കുന്നു.`,
      p3: `${pada}-ാം പാദം ചിന്തകളിൽ വ്യക്തതയും ക്രിയാത്മകതയും നൽകുന്നു.`,
    },
    bn: {
      headline: `${moonSign} রাশি · ${nakName} নক্ষত্র (পাদ ${pada})`,
      p1: `আপনার জন্ম রাশি ${moonSign}। কুণ্ডলীর ${moonHouse}ম ভাবে চন্দ্র অবস্থিত হওয়ায় তা আপনার মন ও মানসিক প্রবণতা পরিচালনা করে।`,
      p2: `আপনার জন্ম নক্ষত্র ${nakName} এবং অধিপতি ${nakLord}। এই নক্ষত্র আপনার সহজাত প্রতিভা ও স্বভাব নির্ধারণ করে।`,
      p3: `${pada}ম পাদে জন্ম হওয়ায় আপনার চিন্তাধারায় সূক্ষ্ম বোধ ও সৃজনশীলতা প্রকাশ পায়।`,
    },
    mr: {
      headline: `${moonSign} रास · ${nakName} नक्षत्र (चरण ${pada})`,
      p1: `तुमची जन्म रास ${moonSign} आहे. चंद्र ${moonHouse}व्या स्थानात असल्याने तुमच्या मनाची घडण व भावना यावरून समजतात.`,
      p2: `तुमचे जन्म नक्षत्र ${nakName} असून त्याचे स्वामी ${nakLord} आहेत. हे तुमची अंतर्ज्ञानी शक्ती व स्वभाव दर्शवते.`,
      p3: `${pada}व्या चरणामुळे तुमच्या विचारांमध्ये स्पष्टता आणि सर्जनशीलता दिसून येते.`,
    },
  };
  return map[lang];
}

export function localizePlanetConsiderationNarrative(
  chart: KundaliChart,
  planet: PlanetId,
  englishFallback: string,
  lang: LangCode
): string {
  if (lang === 'en') return englishFallback;
  const p = chart.planets[planet];
  const pName = localizePlanetName(planet, lang);
  const sign = localizeSignName(p.signIndex, lang);
  const dignity = localizeDignity(p.dignity, lang);
  const theme = localizeHouseTheme(p.houseWholeSign, lang);
  const nak = localizeNakshatraName(p.nakshatraIndex, lang);

  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `${pName} आपकी कुंडली में ${sign} राशि के ${p.houseWholeSign}वें भाव (${theme}) में ${dignity} अवस्था में ${nak} नक्षत्र में स्थित हैं। यह स्थिति जीवन के ${theme} से जुड़े क्षेत्रों में अपना प्रभाव दिखाती है।`,
    ta: `${pName} உங்கள் ஜாதகத்தில் ${sign} ராசியில் ${p.houseWholeSign}-ம் பாவத்தில் (${theme}) ${dignity} நிலையில் ${nak} நட்சத்திரத்தில் உள்ளார். இது ${theme} சார்ந்த பலன்களை வழங்குகிறது.`,
    te: `${pName} మీ కుండలిలో ${sign} రాశిలో ${p.houseWholeSign}వ భావంలో (${theme}) ${dignity} స్థితిలో ${nak} నక్షత్రంలో ఉన్నారు. ఇది ${theme} సంబంధిత విషయాలను ప్రభావితం చేస్తుంది.`,
    kn: `${pName} ನಿಮ್ಮ ಜಾತಕದಲ್ಲಿ ${sign} ರಾಶಿಯ ${p.houseWholeSign}ನೇ ಭಾವದಲ್ಲಿ (${theme}) ${dignity} ಸ್ಥಿತಿಯಲ್ಲಿ ${nak} ನಕ್ಷತ್ರದಲ್ಲಿದ್ದಾರೆ. ಇದು ${theme} ಕ್ಷೇತ್ರದ ಮೇಲೆ ಪ್ರಭಾವ ಬೀರುತ್ತದೆ.`,
    ml: `${pName} നിങ്ങളുടെ ജാതകത്തിൽ ${sign} രാശിയിൽ ${p.houseWholeSign}-ാം ഭാവത്തിൽ (${theme}) ${dignity} അവസ്ഥയിൽ ${nak} നക്ഷത്രത്തിൽ നിൽക്കുന്നു.`,
    bn: `${pName} আপনার কুণ্ডলীতে ${sign} রাশির ${p.houseWholeSign}ম ভাবে (${theme}) ${dignity} অবস্থায় ${nak} নক্ষত্রে অবস্থান করছেন।`,
    mr: `${pName} तुमच्या कुंडलीत ${sign} राशीत ${p.houseWholeSign}व्या स्थानात (${theme}) ${dignity} अवस्थेत ${nak} नक्षत्रात आहे.`,
  };
  return T[lang];
}

export function localizeDomainNarrative(
  domainId: string,
  rating: string,
  englishFallback: string,
  lang: LangCode
): string {
  if (lang === 'en') return englishFallback;
  const dName = localizeDomainTitle(domainId, domainId, lang);
  const rLabel = localizeVerdict(rating, lang);
  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `${dName} का क्षेत्र आपकी कुंडली में "${rLabel}" श्रेणी में आता है। संबंधित भाव स्वामी, कारक ग्रह और चल रही दशा के अनुसार नियमित प्रयास और शुभ समय के उपयोग से श्रेष्ठ परिणाम प्राप्त होंगे।`,
    ta: `உங்கள் ஜாதகத்தில் ${dName} துறை "${rLabel}" நிலையில் உள்ளது. பாவ அதிபதி, காரகர் மற்றும் நடப்பு தசா புத்தி வழிகாட்டுதலுடன் செயல்படும்போது சிறந்த பலன் கிடைக்கும்.`,
    te: `మీ జాతకంలో ${dName} రంగం "${rLabel}" స్థితిలో ఉంది. సంబంధిత భావాధిపతి మరియు ప్రస్తుత దశా బలంతో క్రమబద్ధమైన ప్రయత్నం మంచి ఫలితాలనిస్తుంది.`,
    kn: `ನಿಮ್ಮ ಜಾತಕದಲ್ಲಿ ${dName} ಕ್ಷೇತ್ರವು "${rLabel}" ಮಟ್ಟದಲ್ಲಿದೆ. ಸಂಬಂಧಿತ ಭಾವಾಧಿಪತಿ ಮತ್ತು ದಶಾ ಬಲದೊಂದಿಗೆ ಪ್ರಯತ್ನಿಸಿದರೆ ಉತ್ತಮ ಯಶಸ್ಸು ಸಿಗುತ್ತದೆ.`,
    ml: `നിങ്ങളുടെ ജാതകത്തിൽ ${dName} മേഖല "${rLabel}" നിലയിലാണ്. ഭാവാധിപന്റെയും ദശാനാഥന്റെയും പിന്തുണയോടെ മുന്നേറാൻ സാധിക്കും.`,
    bn: `আপনার কুণ্ডলীতে ${dName} ক্ষেত্রটি "${rLabel}" অবস্থানে রয়েছে। সংশ্লিষ্ট ভাবাধিপতি ও চলমান দশার অনুকূল সময়ে সঠিক প্রচেষ্টায় উত্তম ফল পাওয়া যাবে।`,
    mr: `तुमच्या कुंडलीत ${dName} हे क्षेत्र "${rLabel}" श्रेणीत आहे. संबंधित स्थानाधिपती व चालू दशा काळानुसार सातत्यपूर्ण प्रयत्नांनी उत्तम यश मिळेल.`,
  };
  return T[lang];
}

export function localizeDashaChapterSummary(chart: KundaliChart, englishFallback: string, lang: LangCode): string {
  if (lang === 'en') return englishFallback;
  const md = chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0];
  const ad = md?.children?.find((a) => a.isCurrent) ?? md?.children?.[0];
  const mdName = localizePlanetName(md.planet, lang);
  const adName = ad ? localizePlanetName(ad.planet, lang) : mdName;
  const mdHouse = chart.planets[md.planet]?.houseWholeSign ?? 1;

  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `वर्तमान में ${mdName} की महादशा (${mdHouse}वां भाव) और ${adName} की अंतर्दशा चल रही है। यह समय ${mdName} से जुड़े कर्म और अवसरों को आगे बढ़ाने के लिए प्रमुख है।`,
    ta: `தற்போது ${mdName} மகா தசையும் (${mdHouse}-ம் பாவம்) ${adName} புத்தியும் நடைபெறுகிறது. ${mdName} தொடர்பான முயற்சிகளில் கவனம் செலுத்த சிறந்த காலம்.`,
    te: `ప్రస్తుతం ${mdName} మహాదశ (${mdHouse}వ భావం) మరియు ${adName} అంతర్దశ నడుస్తున్నాయి. ${mdName} సంబంధిత పనులకు ఇది ప్రధాన సమయం.`,
    kn: `ಪ್ರಸ್ತುತ ${mdName} ಮಹಾದಶೆ (${mdHouse}ನೇ ಭಾವ) ಮತ್ತು ${adName} ಅಂತರ್ದಶೆ ನಡೆಯುತ್ತಿದೆ. ${mdName} ಸಂಬಂಧಿತ ಕಾರ್ಯಗಳಿಗೆ ಇದು ಮುಖ್ಯ ಅವಧಿಯಾಗಿದೆ.`,
    ml: `നിലവിൽ ${mdName} മഹാദശയും (${mdHouse}-ാം ഭാവം) ${adName} അപഹാരവും നടക്കുന്നു. ${mdName} സംബന്ധമായ കാര്യങ്ങളിൽ ശ്രദ്ധ കേന്ദ്രീകരിക്കുക.`,
    bn: `বর্তমানে ${mdName} মহাদশা (${mdHouse}ম ভাব) ও ${adName} অন্তর্দশা চলছে। এই অধ্যায়ে ${mdName} সম্পর্কিত ক্ষেত্রে বিশেষ অগ্রগতি দেখা যায়।`,
    mr: `सध्या ${mdName} महादशा (${mdHouse}वे स्थान) आणि ${adName} अंतर्दशा सुरू आहे. ${mdName} संबंधित क्षेत्रात प्रगतीसाठी हा महत्वाचा टप्पा आहे.`,
  };
  return T[lang];
}

export function localizeDailyCosmicSummary(daily: DailyCosmicAlignment, lang: LangCode): {
  headline: string;
  guidance: string;
} {
  if (lang === 'en') {
    return { headline: `${daily.dayRating} · ${daily.score}/100`, guidance: `${daily.taraBala.meaning} ${daily.chandrabala.meaning}` };
  }
  const mSign = localizeSignName(daily.todayMoonSign, lang);
  const mNak = localizeNakshatraName(daily.todayNakshatra, lang);
  const rLabel = localizeVerdict(daily.dayRating, lang);

  const map: Record<Exclude<LangCode, 'en'>, { headline: string; guidance: string }> = {
    hi: {
      headline: `${rLabel} · दैनिक अंक ${daily.score}/100`,
      guidance: `आज चंद्रमा ${mSign} राशि (${mNak} नक्षत्र) में गोचर कर रहे हैं। ताराबल: ${daily.taraBala.name} · चंद्रबल: जन्म राशि से ${daily.chandrabala.houseFromNatalMoon}वां स्थान।`,
    },
    ta: {
      headline: `${rLabel} · இன்றைய மதிப்பெண் ${daily.score}/100`,
      guidance: `இன்று சந்திரன் ${mSign} ராசியில் (${mNak} நட்சத்திரம்) சஞ்சரிக்கிறார். தாராபலம்: ${daily.taraBala.name} · சந்திரபலம்: ${daily.chandrabala.houseFromNatalMoon}-ம் இடம்.`,
    },
    te: {
      headline: `${rLabel} · నేటి స్కోరు ${daily.score}/100`,
      guidance: `ఈరోజు చంద్రుడు ${mSign} రాశిలో (${mNak} నక్షత్రం) సంచరిస్తున్నారు. తారాబలం: ${daily.taraBala.name} · చంద్రబలం: ${daily.chandrabala.houseFromNatalMoon}వ స్థానం.`,
    },
    kn: {
      headline: `${rLabel} · ಇಂದಿನ ಅಂಕ ${daily.score}/100`,
      guidance: `ಇಂದು ಚಂದ್ರನು ${mSign} ರಾಶಿಯಲ್ಲಿ (${mNak} ನಕ್ಷತ್ರ) ಸಂಚರಿಸುತ್ತಿದ್ದಾನೆ. ತಾರಾಬಲ: ${daily.taraBala.name} · ಚಂದ್ರಬಲ: ${daily.chandrabala.houseFromNatalMoon}ನೇ ಮನೆ.`,
    },
    ml: {
      headline: `${rLabel} · ഇന്നത്തെ സ്കോർ ${daily.score}/100`,
      guidance: `ഇന്ന് ചന്ദ്രൻ ${mSign} രാശിയിൽ (${mNak} നക്ഷത്രം) സഞ്ചരിക്കുന്നു. താരാബലം: ${daily.taraBala.name} · ചന്ദ്രബലം: ${daily.chandrabala.houseFromNatalMoon}-ാം ഭാവം.`,
    },
    bn: {
      headline: `${rLabel} · আজকের স্কোর ${daily.score}/100`,
      guidance: `আজ চন্দ্র ${mSign} রাশিতে (${mNak} নক্ষত্রে) অবস্থান করছেন। তারাবল: ${daily.taraBala.name} · চন্দ্রবল: ${daily.chandrabala.houseFromNatalMoon}ম স্থান।`,
    },
    mr: {
      headline: `${rLabel} · आजचे गुण ${daily.score}/100`,
      guidance: `आज चंद्र ${mSign} राशीत (${mNak} नक्षत्र) भ्रमण करत आहे. ताराबळ: ${daily.taraBala.name} · चंद्रबळ: ${daily.chandrabala.houseFromNatalMoon}वे स्थान.`,
    },
  };
  return map[lang];
}

export function localizeVarshaSummary(varsha: VarshaphalaResult, lang: LangCode): string {
  if (lang === 'en') return varsha.annualSummary;
  const asc = localizeSignName(varsha.varshaChart.ascendant.signIndex, lang);
  const muntha = localizeSignName(varsha.muntha.signIndex, lang);
  const varshesha = localizePlanetName(varsha.varshesha.planet, lang);
  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `वर्ष ${varsha.targetYear} (आयु ${varsha.ageAtReturn} वर्ष) की वर्षफल कुंडली में वार्षिक लग्न ${asc} है। मुन्था ${muntha} राशि (${varsha.muntha.houseInVarsha}वां भाव) में स्थित है और वर्षेश ${varshesha} इस पूरे वर्ष का मार्गदर्शन कर रहे हैं।`,
    ta: `${varsha.targetYear}-ம் ஆண்டு (வயது ${varsha.ageAtReturn}) வருஷபல சக்கரத்தில் லக்னம் ${asc}, முந்தா ${muntha} (${varsha.muntha.houseInVarsha}-ம் பாவம்), மற்றும் வர்ஷேசன் ${varshesha} இவ்வாண்டை வழிநடத்துகிறார்.`,
    te: `${varsha.targetYear} సంవత్సర (వయస్సు ${varsha.ageAtReturn}) వర్షఫలంలో వార్షిక లగ్నం ${asc}. ముంథా ${muntha} (${varsha.muntha.houseInVarsha}వ భావం) లో ఉండి వర్షేశుడు ${varshesha} ఈ ఏడాదిని నడిపిస్తారు.`,
    kn: `${varsha.targetYear}ನೇ ವರ್ಷದ (ವಯಸ್ಸು ${varsha.ageAtReturn}) ವರ್ಷಫಲದಲ್ಲಿ ಲಗ್ನ ${asc}, ಮುಂಥಾ ${muntha} (${varsha.muntha.houseInVarsha}ನೇ ಭಾವ) ಮತ್ತು ವರ್ಷೇಶ ${varshesha} ಪ್ರಮುಖರಾಗಿದ್ದಾರೆ.`,
    ml: `${varsha.targetYear} വർഷത്തെ (വയസ്സ് ${varsha.ageAtReturn}) വർഷഫലത്തിൽ ലഗ്നം ${asc}, മുന്ഥ ${muntha} (${varsha.muntha.houseInVarsha}-ാം ഭാവം), വർഷാധിപൻ ${varshesha} എന്നിവർ ഈ വർഷത്തെ ഫലം നിർണ്ണയിക്കുന്നു.`,
    bn: `${varsha.targetYear} সালের (বয়স ${varsha.ageAtReturn}) বর্ষফলে বার্ষিক লগ্ন ${asc}, মুন্থা ${muntha} (${varsha.muntha.houseInVarsha}ম ভাব) এবং বর্ষেশ ${varshesha} সারা বছরের দিকনির্দেশনা দিচ্ছেন।`,
    mr: `${varsha.targetYear} वर्षाच्या (वय ${varsha.ageAtReturn}) वर्षफलात वार्षिक लग्न ${asc}, मुंथा ${muntha} (${varsha.muntha.houseInVarsha}वे स्थान) आणि वर्षेश ${varshesha} या वर्षाचे मार्गदर्शन करत आहेत.`,
  };
  return T[lang];
}

export function localizeMilanSummary(milan: MilanResult, name1: string, name2: string, lang: LangCode): string {
  if (lang === 'en') return milan.overallSummary;
  const verdict = localizeVerdict(milan.verdict, lang);
  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `${name1} और ${name2} की कुंडली मिलान में कुल ${milan.totalPoints}/36 गुण प्राप्त हुए हैं (${verdict})। दशकूट स्कोर ${milan.dashakoota.score}/${milan.dashakoota.maxScore} है।`,
    ta: `${name1} மற்றும் ${name2} ஜாதகப் பொருத்தத்தில் மொத்தம் ${milan.totalPoints}/36 புள்ளிகள் கிடைத்துள்ளன (${verdict}). தசகூட மதிப்பெண் ${milan.dashakoota.score}/${milan.dashakoota.maxScore}.`,
    te: `${name1} మరియు ${name2} జాతక పొంతనలో మొత్తం ${milan.totalPoints}/36 గుణాలు వచ్చాయి (${verdict}). దశకూట స్కోరు ${milan.dashakoota.score}/${milan.dashakoota.maxScore}.`,
    kn: `${name1} ಮತ್ತು ${name2} ಕುಂಡಲಿ ಮಿಲನದಲ್ಲಿ ಒಟ್ಟು ${milan.totalPoints}/36 ಗುಣಗಳು ಬಂದಿವೆ (${verdict}). ದಶಕೂಟ ಅಂಕ ${milan.dashakoota.score}/${milan.dashakoota.maxScore}.`,
    ml: `${name1}, ${name2} എന്നിവരുടെ ജാതകപ്പൊരുത്തത്തിൽ ആകെ ${milan.totalPoints}/36 പോയിന്റുകൾ ലഭിച്ചു (${verdict}). ദശകൂടം ${milan.dashakoota.score}/${milan.dashakoota.maxScore}.`,
    bn: `${name1} ও ${name2}-এর কুণ্ডলী মিলনে মোট ${milan.totalPoints}/36 গুণ অর্জিত হয়েছে (${verdict})। দশকূট স্কোর ${milan.dashakoota.score}/${milan.dashakoota.maxScore}।`,
    mr: `${name1} आणि ${name2} यांच्या कुंडली मिलनात एकूण ${milan.totalPoints}/36 गुण मिळाले आहेत (${verdict}). दशकूट गुण ${milan.dashakoota.score}/${milan.dashakoota.maxScore}.`,
  };
  return T[lang];
}

export function localizeEnquiryAnswer(resp: EnquiryResponse, chart: KundaliChart, lang: LangCode): {
  verdict: string;
  directAnswer: string;
} {
  if (lang === 'en') return { verdict: resp.verdict, directAnswer: resp.directAnswer };
  const verdict = localizeVerdict(resp.verdict, lang);
  const md = chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0];
  const mdName = localizePlanetName(md.planet, lang);
  const win = resp.timingWindows[0];
  const winTxt = win ? `${win.label} (${formatDateDMY(win.startDate)} – ${formatDateDMY(win.endDate)})` : '';

  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `निष्कर्ष: ${verdict}। वर्तमान महादशा (${mdName}) और संबंधित भाव बल के आधार पर यह प्रश्न "${resp.topicLabel}" क्षेत्र से जुड़ा है। ${winTxt ? `प्रमुख समय: ${winTxt}।` : ''} (${formatDatesInText(resp.directAnswer)})`,
    ta: `முடிவு: ${verdict}. தற்போதைய ${mdName} மகா தசை மற்றும் பாவ வலிமையின் அடிப்படையில் "${resp.topicLabel}" பிரிவின் பலன் காணப்படுகிறது. ${winTxt ? `சிறந்த காலம்: ${winTxt}.` : ''}`,
    te: `ఫలితం: ${verdict}. ప్రస్తుత ${mdName} మహాదశ మరియు భావ బలం ఆధారంగా "${resp.topicLabel}" అంశంపై శుభ సూచనలు ఉన్నాయి. ${winTxt ? `ప్రధాన సమయం: ${winTxt}.` : ''}`,
    kn: `ತೀರ್ಮಾನ: ${verdict}. ಪ್ರಸ್ತುತ ${mdName} ಮಹಾದಶೆ ಮತ್ತು ಭಾವ ಬಲದ ಆಧಾರದ ಮೇಲೆ "${resp.topicLabel}" ವಿಷಯದ ಫಲವಿದೆ. ${winTxt ? `ಮುಖ್ಯ ಅವಧಿ: ${winTxt}.` : ''}`,
    ml: `ഫലം: ${verdict}. നിലവിലെ ${mdName} മഹാദശയും ഭാവബലവും അടിസ്ഥാനമാക്കി "${resp.topicLabel}" വിഷയത്തിൽ വ്യക്തമായ സൂചനയുണ്ട്. ${winTxt ? `പ്രധാന സമയം: ${winTxt}.` : ''}`,
    bn: `ফলাফল: ${verdict}। বর্তমান ${mdName} মহাদশা ও ভাব বলের ভিত্তিতে "${resp.topicLabel}" বিষয়ে এই নির্দেশনা পাওয়া যাচ্ছে। ${winTxt ? `গুরুত্বপূর্ণ সময়: ${winTxt}।` : ''}`,
    mr: `निष्कर्ष: ${verdict}. सध्याची ${mdName} महादशा व स्थान बळानुसार "${resp.topicLabel}" विषयाचे हे फळ दिसते. ${winTxt ? `महत्वाचा काळ: ${winTxt}.` : ''}`,
  };
  return { verdict, directAnswer: T[lang] };
}

const MONTH_NAMES_I18N: Record<LangCode, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  ta: ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'],
  te: ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'],
  kn: ['ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'],
  ml: ['ജനുവരി', 'ഫെബ്രുവരി', 'മാർച്ച്', 'ഏപ്രിൽ', 'മേയ്', 'ജൂൺ', 'ജൂലൈ', 'ഓഗസ്റ്റ്', 'സെപ്റ്റംബർ', 'ഒക്ടോബർ', 'നവംബർ', 'ഡിസംബർ'],
  bn: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
  mr: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
};

const YEARLY_VERDICT_I18N: Record<Exclude<LangCode, 'en'>, Record<string, string>> = {
  hi: {
    'Golden Growth Year': 'स्वर्णिम उन्नति वर्ष',
    'Progressive & Supportive': 'प्रगतिशील एवं सहायक वर्ष',
    'Mixed — Effort & Strategy': 'मिश्रित — प्रयास एवं रणनीति वर्ष',
    'Karmic Restructuring': 'कर्म-पुनर्गठन वर्ष',
    'Peak Month': 'सर्वोत्तम माह',
    Excellent: 'अत्यंत उत्तम',
    Favorable: 'अनुकूल',
    Balanced: 'संतुलित',
    Mindful: 'सावधानी अपेक्षित',
    'Needs Care': 'ध्यान व सावधानी आवश्यक',
  },
  ta: {
    'Golden Growth Year': 'பொற்கால வளர்ச்சி ஆண்டு',
    'Progressive & Supportive': 'முன்னேற்றம் மற்றும் ஆதரவான ஆண்டு',
    'Mixed — Effort & Strategy': 'கலவையான — முயற்சி மற்றும் திட்டமிடல் ஆண்டு',
    'Karmic Restructuring': 'கர்ம சீரமைப்பு ஆண்டு',
    'Peak Month': 'மிகச் சிறந்த மாதம்',
    Excellent: 'மிகச் சிறந்தது',
    Favorable: 'சாதகமானது',
    Balanced: 'சமநிலையானது',
    Mindful: 'கவனம் தேவை',
    'Needs Care': 'கவனமும் பரிகாரமும் தேவை',
  },
  te: {
    'Golden Growth Year': 'స్వర్ణ వృద్ధి సంవత్సరం',
    'Progressive & Supportive': 'ప్రగతిశీల & సహాయక సంవత్సరం',
    'Mixed — Effort & Strategy': 'మిశ్రమం — ప్రయత్నం & వ్యూహ సంవత్సరం',
    'Karmic Restructuring': 'కర్మ పునర్నిర్మాణ సంవత్సరం',
    'Peak Month': 'ఉత్తమ నెల',
    Excellent: 'అత్యుత్తమం',
    Favorable: 'అనుకూలం',
    Balanced: 'సమతుల్యం',
    Mindful: 'జాగ్రత్త అవసరం',
    'Needs Care': 'శ్రద్ధ & జాగ్రత్త అవసరం',
  },
  kn: {
    'Golden Growth Year': 'ಸುವರ್ಣ ಅಭಿವೃದ್ಧಿ ವರ್ಷ',
    'Progressive & Supportive': 'ಪ್ರಗತಿಪರ ಮತ್ತು ಸಹಾಯಕ ವರ್ಷ',
    'Mixed — Effort & Strategy': 'ಮಿಶ್ರ — ಪ್ರಯತ್ನ ಮತ್ತು ತಂತ್ರ ವರ್ಷ',
    'Karmic Restructuring': 'ಕರ್ಮ ಪುನರ್ನಿರ್ಮಾಣ ವರ್ಷ',
    'Peak Month': 'ಅತ್ಯುತ್ತಮ ತಿಂಗಳು',
    Excellent: 'ಅತ್ಯುತ್ತಮ',
    Favorable: 'ಅನುಕೂಲಕರ',
    Balanced: 'ಸಮತೋಲಿತ',
    Mindful: 'ಎಚ್ಚರಿಕೆ ಅಗತ್ಯ',
    'Needs Care': 'ಕಾಳಜಿ ಮತ್ತು ಎಚ್ಚರಿಕೆ ಅಗತ್ಯ',
  },
  ml: {
    'Golden Growth Year': 'സുവർണ്ണ വളർച്ചാ വർഷം',
    'Progressive & Supportive': 'പുരോഗമനപരവും സഹായകവുമായ വർഷം',
    'Mixed — Effort & Strategy': 'സമ്മിശ്രം — പരിശ്രമവും തന്ത്രവും വർഷം',
    'Karmic Restructuring': 'കർമ്മ പുനഃസംഘടനാ വർഷം',
    'Peak Month': 'മികച്ച മാസം',
    Excellent: 'അത്യുത്തമം',
    Favorable: 'അനുകൂലം',
    Balanced: 'സന്തുലിതം',
    Mindful: 'ശ്രദ്ധ ആവശ്യം',
    'Needs Care': 'പ്രത്യേക ശ്രദ്ധ ആവശ്യം',
  },
  bn: {
    'Golden Growth Year': 'স্বর্ণালি উন্নতির বছর',
    'Progressive & Supportive': 'প্রগতিশীল ও সহায়ক বছর',
    'Mixed — Effort & Strategy': 'মিশ্র — প্রচেষ্টা ও কৌশলের বছর',
    'Karmic Restructuring': 'কর্ম পুনর্গঠন বছর',
    'Peak Month': 'সেরা মাস',
    Excellent: 'অত্যন্ত উত্তম',
    Favorable: 'অনুকূল',
    Balanced: 'সুষম',
    Mindful: 'সতর্কতা প্রয়োজন',
    'Needs Care': 'যত্ন ও সতর্কতা প্রয়োজন',
  },
  mr: {
    'Golden Growth Year': 'सुवर्ण प्रगतीचे वर्ष',
    'Progressive & Supportive': 'प्रगतीशील व सहाय्यक वर्ष',
    'Mixed — Effort & Strategy': 'मिश्र — प्रयत्न आणि नियोजन वर्ष',
    'Karmic Restructuring': 'कर्म पुनर्रचना वर्ष',
    'Peak Month': 'सर्वोत्तम महिना',
    Excellent: 'अत्युत्तम',
    Favorable: 'अनुकूल',
    Balanced: 'संतुलित',
    Mindful: 'काळजी आवश्यक',
    'Needs Care': 'विशेष काळजी आवश्यक',
  },
};

export function localizeYearlyVerdict(verdict: string, lang: LangCode): string {
  if (lang === 'en') return verdict;
  return YEARLY_VERDICT_I18N[lang]?.[verdict] ?? localizeVerdict(verdict, lang);
}

export function localizeYearlyMonthName(monthIndex1to12: number, lang: LangCode): string {
  const idx = Math.max(0, Math.min(11, monthIndex1to12 - 1));
  return MONTH_NAMES_I18N[lang]?.[idx] ?? MONTH_NAMES_I18N.en[idx];
}

export function localizeYearlyExecutive(
  yr: YearlyHoroscopeReport,
  chart: KundaliChart,
  lang: LangCode
): { overallVerdict: string; executiveSummary: string } {
  if (lang === 'en') {
    return { overallVerdict: yr.overallVerdict, executiveSummary: yr.executiveSummary };
  }
  const overallVerdict = localizeYearlyVerdict(yr.overallVerdict, lang);
  const lagna = localizeSignName(chart.ascendant.signIndex, lang);
  const rashi = localizeSignName(chart.planets.Moon.signIndex, lang);
  const mdName = yr.activeDashaWindows[0]
    ? localizePlanetName(chart.vimshottariDashas.find((d) => d.isCurrent)?.planet ?? chart.vimshottariDashas[0].planet, lang)
    : localizePlanetName(chart.vimshottariDashas[0].planet, lang);
  const dtTxt = yr.doubleTransitHouses.length > 0 ? `H${yr.doubleTransitHouses.join(', H')}` : '';
  const peakLocalized = yr.peakMonths
    .map((mn) => {
      const idx = MONTH_NAMES_I18N.en.indexOf(mn);
      return idx >= 0 ? MONTH_NAMES_I18N[lang][idx] : mn;
    })
    .join(', ');

  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `${yr.targetYear} (${lagna} लग्न, ${rashi} चंद्र राशि) का वार्षिक संरेखण स्कोर ${yr.overallScore}/100 (${overallVerdict}) है। इस वर्ष ${mdName} महादशा और गुरु-शनि-राहु गोचर प्रमुख परिणाम देंगे। सर्वश्रेष्ठ माह: ${peakLocalized}।${dtTxt ? ` डबल ट्रांजिट सक्रिय भाव: ${dtTxt}।` : ''}`,
    ta: `${yr.targetYear} (${lagna} லக்னம், ${rashi} ராசி) ஆண்டு மதிப்பெண் ${yr.overallScore}/100 (${overallVerdict}). ${mdName} தசை மற்றும் குரு-சனி-ராகு பெயர்ச்சிகள் பலன்களை வழிநடத்தும். சிறந்த மாதங்கள்: ${peakLocalized}.${dtTxt ? ` இரட்டைப் பெயர்ச்சி வீடுகள்: ${dtTxt}.` : ''}`,
    te: `${yr.targetYear} (${lagna} లగ్నం, ${rashi} రాశి) వార్షిక స్కోరు ${yr.overallScore}/100 (${overallVerdict}). ${mdName} మహాదశ మరియు గురు-శని-రాహు గోచారాలు ఫలితాలను ఇస్తాయి. ఉత్తమ నెలలు: ${peakLocalized}.${dtTxt ? ` డబుల్ ట్రాన్సిట్ స్థానాలు: ${dtTxt}.` : ''}`,
    kn: `${yr.targetYear} (${lagna} ಲಗ್ನ, ${rashi} ರಾಶಿ) ವಾರ್ಷಿಕ ಅಂಕ ${yr.overallScore}/100 (${overallVerdict}). ${mdName} ಮಹಾದಶೆ ಹಾಗೂ ಗುರು-ಶನಿ-ರಾಹು ಗೋಚಾರ ಫಲ ನೀಡುತ್ತವೆ. ಉತ್ತಮ ತಿಂಗಳುಗಳು: ${peakLocalized}.${dtTxt ? ` ಡಬಲ್ ಟ್ರಾನ್ಸಿಟ್ ಭಾವಗಳು: ${dtTxt}.` : ''}`,
    ml: `${yr.targetYear} (${lagna} ലഗ്നം, ${rashi} രാശി) വാർഷിക സ്കോർ ${yr.overallScore}/100 (${overallVerdict}). ${mdName} മഹാദശയും വ്യാഴ-ശനി-രാഹു ചാരവും ഫലങ്ങൾ നിർണ്ണയിക്കും. മികച്ച മാസങ്ങൾ: ${peakLocalized}.${dtTxt ? ` ഡബിൾ ട്രാൻസിറ്റ് ഭാവങ്ങൾ: ${dtTxt}.` : ''}`,
    bn: `${yr.targetYear} (${lagna} লগ্ন, ${rashi} রাশি) বার্ষিক স্কোর ${yr.overallScore}/100 (${overallVerdict})। ${mdName} মহাদশা ও বৃহস্পতি-শনি-রাহু গোচর মূল ফল দেবে। সেরা মাস: ${peakLocalized}।${dtTxt ? ` ডাবল ট্রানজিট ভাব: ${dtTxt}।` : ''}`,
    mr: `${yr.targetYear} (${lagna} लग्न, ${rashi} रास) वार्षिक गुणांकन ${yr.overallScore}/100 (${overallVerdict}). ${mdName} महादशा व गुरू-शनी-राहू गोचर मुख्य फळ देतील. सर्वोत्तम महिने: ${peakLocalized}.${dtTxt ? ` दुहेरी गोचर स्थाने: ${dtTxt}.` : ''}`,
  };
  return { overallVerdict, executiveSummary: T[lang] };
}

export function localizeYearlyCategory(
  cat: YearlyCategoryScore,
  lang: LangCode
): { title: string; headline: string; verdict: string; detailedReading: string; tips: string[] } {
  if (lang === 'en') {
    return {
      title: cat.title,
      headline: cat.headline,
      verdict: cat.verdict,
      detailedReading: cat.detailedReading,
      tips: cat.tips,
    };
  }
  const title = DOMAIN_NAMES_I18N[lang]?.[cat.id] ?? cat.title;
  const verdict = localizeYearlyVerdict(cat.verdict, lang);
  const T: Record<Exclude<LangCode, 'en'>, { headline: string; reading: string; tip: string }> = {
    hi: {
      headline: `${title} — ${verdict} (${cat.score}/100)`,
      reading: `${title} क्षेत्र में इस वर्ष ${verdict} स्तर का प्रभाव है (${cat.score}/100)। संतुलित योजना और शुभ महीनों के उपयोग से श्रेष्ठ लाभ मिलेगा।`,
      tip: `सलाह: ${title} के महत्वपूर्ण निर्णय शुभ माहों में लें और नियमित अनुशासन बनाए रखें।`,
    },
    ta: {
      headline: `${title} — ${verdict} (${cat.score}/100)`,
      reading: `${title} பிரிவில் இந்த ஆண்டு ${verdict} பலன் கிடைக்கும் (${cat.score}/100). சரியான திட்டமிடலுடன் செயல்படுவது சிறந்தது.`,
      tip: `ஆலோசனை: ${title} தொடர்பான முக்கிய முடிவுகளை சுப மாதங்களில் மேற்கொள்ளுங்கள்.`,
    },
    te: {
      headline: `${title} — ${verdict} (${cat.score}/100)`,
      reading: `${title} రంగంలో ఈ సంవత్సరం ${verdict} ఫలితం ఉంది (${cat.score}/100). శుభ నెలల్లో తీసుకునే నిర్ణయాలు మంచి ఫలితాలిస్తాయి.`,
      tip: `సూచన: ${title} విషయంలో క్రమబద్ధమైన ప్రణాళికతో ముందుకు సాగండి.`,
    },
    kn: {
      headline: `${title} — ${verdict} (${cat.score}/100)`,
      reading: `${title} ಕ್ಷೇತ್ರದಲ್ಲಿ ಈ ವರ್ಷ ${verdict} ಫಲಿತಾಂಶವಿದೆ (${cat.score}/100). ಶುಭ ತಿಂಗಳುಗಳಲ್ಲಿ ಪ್ರಯತ್ನಿಸಿದರೆ ಉತ್ತಮ ಫಲ ಸಿಗುತ್ತದೆ.`,
      tip: `ಸಲಹೆ: ${title} ಕುರಿತ ಪ್ರಮುಖ ನಿರ್ಧಾರಗಳನ್ನು ಅನುಕೂಲಕರ ತಿಂಗಳುಗಳಲ್ಲಿ ತೆಗೆದುಕೊಳ್ಳಿ.`,
    },
    ml: {
      headline: `${title} — ${verdict} (${cat.score}/100)`,
      reading: `${title} മേഖലയിൽ ഈ വർഷം ${verdict} ഫലം ലഭിക്കും (${cat.score}/100). ശുഭ മാസങ്ങളിൽ പുതിയ തുടക്കങ്ങൾ ഗുണകരമാകും.`,
      tip: `നിർദ്ദേശം: ${title} മേഖലയിൽ സ്ഥിരതയും ആസൂത്രണവും പാലിക്കുക.`,
    },
    bn: {
      headline: `${title} — ${verdict} (${cat.score}/100)`,
      reading: `${title} ক্ষেত্রে এই বছর ${verdict} ফল দেখা যাচ্ছে (${cat.score}/100)। অনুকূল মাসে পরিকল্পিত পদক্ষেপ নিলে সাফল্য আসবে।`,
      tip: `পরামর্শ: ${title} সংক্রান্ত বড় সিদ্ধান্ত শুভ মাসগুলোতে গ্রহণ করুন।`,
    },
    mr: {
      headline: `${title} — ${verdict} (${cat.score}/100)`,
      reading: `${title} क्षेत्रात या वर्षी ${verdict} प्रभाव राहील (${cat.score}/100). शुभ महिन्यांत घेतलेले निर्णय अधिक लाभदायक ठरतील.`,
      tip: `सल्ला: ${title} बाबतचे महत्त्वाचे निर्णय अनुकूल कालावधीत घ्या.`,
    },
  };
  return {
    title,
    headline: T[lang].headline,
    verdict,
    detailedReading: T[lang].reading,
    tips: [T[lang].tip],
  };
}

export function localizeYearlyMonthSummary(
  m: YearlyMonthForecast,
  targetYear: number,
  lang: LangCode
): { monthTitle: string; rating: string; summary: string } {
  const monthName = localizeYearlyMonthName(m.month, lang);
  const monthTitle = `${monthName} ${targetYear}`;
  if (lang === 'en') {
    return { monthTitle, rating: m.rating, summary: m.summary };
  }
  const rating = localizeYearlyVerdict(m.rating, lang);
  const md = localizePlanetName(m.activeMD, lang);
  const ad = localizePlanetName(m.activeAD, lang);
  const pd = localizePlanetName(m.activePD, lang);

  const T: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `${monthName} में ${md}/${ad}/${pd} दशा और चंद्र से गुरु (भाव ${m.jupiterHouseMoon}) व शनि (भाव ${m.saturnHouseMoon}) गोचर के प्रभाव से स्कोर ${m.score}/100 (${rating}) है। प्रमुख क्षेत्र: ${m.focusArea}।`,
    ta: `${monthName} மாதத்தில் ${md}/${ad}/${pd} தசை மற்றும் சந்திரனில் இருந்து குரு (வீடு ${m.jupiterHouseMoon}), சனி (வீடு ${m.saturnHouseMoon}) பெயர்ச்சியால் மதிப்பெண் ${m.score}/100 (${rating}). கவனம்: ${m.focusArea}.`,
    te: `${monthName}లో ${md}/${ad}/${pd} దశ మరియు చంద్రుని నుండి గురు (స్థానం ${m.jupiterHouseMoon}), శని (స్థానం ${m.saturnHouseMoon}) గోచారంతో స్కోరు ${m.score}/100 (${rating}). ప్రధానాంశం: ${m.focusArea}.`,
    kn: `${monthName} ತಿಂಗಳಲ್ಲಿ ${md}/${ad}/${pd} ದಶೆ ಮತ್ತು ಚಂದ್ರನಿಂದ ಗುರು (ಭಾವ ${m.jupiterHouseMoon}), ಶನಿ (ಭಾವ ${m.saturnHouseMoon}) ಗೋಚಾರದಿಂದ ಅಂಕ ${m.score}/100 (${rating}). ಗಮನ: ${m.focusArea}.`,
    ml: `${monthName} മാസത്തിൽ ${md}/${ad}/${pd} ദശയും ചന്ദ്രനിൽ നിന്നുള്ള വ്യാഴ (ഭാവം ${m.jupiterHouseMoon}), ശനി (ഭാവം ${m.saturnHouseMoon}) ചാരവും മൂലം സ്കോർ ${m.score}/100 (${rating}). ശ്രദ്ധ: ${m.focusArea}.`,
    bn: `${monthName} মাসে ${md}/${ad}/${pd} দশা এবং চন্দ্র থেকে বৃহস্পতি (ভাব ${m.jupiterHouseMoon}) ও শনি (ভাব ${m.saturnHouseMoon}) গোচরের প্রভাবে স্কোর ${m.score}/100 (${rating})। প্রধান ক্ষেত্র: ${m.focusArea}।`,
    mr: `${monthName} मध्ये ${md}/${ad}/${pd} दशा आणि चंद्रापासून गुरू (स्थान ${m.jupiterHouseMoon}) व शनी (स्थान ${m.saturnHouseMoon}) गोचरामुळे गुण ${m.score}/100 (${rating}). मुख्य भर: ${m.focusArea}.`,
  };
  return { monthTitle, rating, summary: T[lang] };
}

export function localizeYearlyTransit(
  mt: YearlyMajorTransit,
  lang: LangCode
): { headline: string; reading: string; remedyNote: string } {
  if (lang === 'en') {
    return { headline: mt.headline, reading: mt.reading, remedyNote: mt.remedyNote };
  }
  const pName = localizePlanetName(mt.planet, lang);
  const first = mt.spans[0];
  const signNames = mt.spans.map((s) => localizeSignName(s.signIndex, lang)).join(' -> ');
  const hTheme = localizeHouseTheme(first.houseFromLagna, lang);
  const fav = mt.spans.some((s) => s.isFavorableFromMoon);

  const T: Record<Exclude<LangCode, 'en'>, { headline: string; reading: string; remedy: string }> = {
    hi: {
      headline: `${pName}: ${signNames} (भाव ${first.houseFromLagna} / चंद्र से ${first.houseFromMoon})`,
      reading: `${pName} का गोचर ${signNames} से होते हुए ${hTheme} को प्रभावित करेगा। SAV बल ${first.savBindus} बिंदु है${fav ? ' और यह चंद्र से शुभ स्थिति में है।' : ' — धैर्य और नियमित प्रयास लाभ देंगे।'}`,
      remedy: `${pName} की शांति और शुभ फलों के लिए नियमित उपासना व दान करें।`,
    },
    ta: {
      headline: `${pName}: ${signNames} (பாவம் ${first.houseFromLagna} / ராசியிலிருந்து ${first.houseFromMoon})`,
      reading: `${pName} பெயர்ச்சி ${signNames} வழியாக ${hTheme} பகுதியை இயக்கும். SAV வலிமை ${first.savBindus} புள்ளிகள்${fav ? ' — சந்திரனில் இருந்து சாதகமான காலம்.' : ' — நிதானமும் முயற்சியும் வெற்றி தரும்.'}`,
      remedy: `${pName} கிரக அருளுக்காக வழிபாடும் நற்செயல்களும் உதவும்.`,
    },
    te: {
      headline: `${pName}: ${signNames} (స్థానం ${first.houseFromLagna} / రాశి నుండి ${first.houseFromMoon})`,
      reading: `${pName} గోచారం ${signNames} లో ${hTheme} అంశాలను ప్రభావితం చేస్తుంది. SAV బలం ${first.savBindus}${fav ? ' — చంద్రుని నుండి అనుకూల ఫలితాలు ఉన్నాయి.' : ' — ఓర్పుతో వ్యవహరించడం మంచిది.'}`,
      remedy: `${pName} శుభ ఫలితాల కోసం ప్రార్థన మరియు సేవాభావం పాటించండి.`,
    },
    kn: {
      headline: `${pName}: ${signNames} (ಭಾವ ${first.houseFromLagna} / ಚಂದ್ರನಿಂದ ${first.houseFromMoon})`,
      reading: `${pName} ಗೋಚಾರ ${signNames} ಮೂಲಕ ${hTheme} ಕ್ಷೇತ್ರವನ್ನು ಪ್ರಭಾವಿಸುತ್ತದೆ. SAV ಬಿಂದುಗಳು ${first.savBindus}${fav ? ' — ಚಂದ್ರನಿಂದ ಶುಭ ಫಲವಿದೆ.' : ' — ತಾಳ್ಮೆ ಮತ್ತು ಯೋಜನೆ ಅಗತ್ಯ.'}`,
      remedy: `${pName} ಅನುಗ್ರಹಕ್ಕಾಗಿ ನಿಯಮಿತ ಪ್ರಾರ್ಥನೆ ಮತ್ತು ಸತ್ಕರ್ಮ ಮಾಡಿ.`,
    },
    ml: {
      headline: `${pName}: ${signNames} (ഭാവം ${first.houseFromLagna} / ചന്ദ്രനിൽ നിന്ന് ${first.houseFromMoon})`,
      reading: `${pName} ചാരം ${signNames} വഴി ${hTheme} മേഖലയിൽ ഫലങ്ങൾ നൽകും. SAV ബലം ${first.savBindus}${fav ? ' — ചന്ദ്രനിൽ നിന്ന് അനുകൂലമാണ്.' : ' — ശ്രദ്ധയും ആസൂത്രണവും വേണം.'}`,
      remedy: `${pName} പ്രീതിക്കായി പ്രാർത്ഥനയും സത്പ്രവൃത്തികളും ശീലിക്കുക.`,
    },
    bn: {
      headline: `${pName}: ${signNames} (ভাব ${first.houseFromLagna} / চন্দ্র থেকে ${first.houseFromMoon})`,
      reading: `${pName}-এর গোচর ${signNames} রাশিতে ${hTheme} ক্ষেত্রকে সক্রিয় করবে। SAV শক্তি ${first.savBindus}${fav ? ' — চন্দ্র থেকে শুভ ফলদায়ক।' : ' — ধৈর্য ও পরিকল্পিত পরিশ্রম প্রয়োজন।'}`,
      remedy: `${pName}-এর শুভ প্রভাব বাড়াতে নিয়মিত প্রার্থনা ও দান করুন।`,
    },
    mr: {
      headline: `${pName}: ${signNames} (स्थान ${first.houseFromLagna} / चंद्रापासून ${first.houseFromMoon})`,
      reading: `${pName} चे ${signNames} मधील गोचर ${hTheme} क्षेत्रावर प्रभाव टाकेल. SAV बिंदू ${first.savBindus}${fav ? ' असून चंद्रापासून अनुकूल स्थिती आहे.' : ' असून संयमाने प्रगती साधता येईल.'}`,
      remedy: `${pName} च्या शुभ फळासाठी नियमित उपासना व सत्कार्य करावे.`,
    },
  };
  return { headline: T[lang].headline, reading: T[lang].reading, remedyNote: T[lang].remedy };
}

export function localizeYearlyQuarter(
  q: YearlyQuarterlyOutlook,
  lang: LangCode
): { theme: string; summary: string; bestFor: string } {
  if (lang === 'en') {
    return { theme: q.theme, summary: q.summary, bestFor: q.bestFor };
  }
  const expandLabel: Record<Exclude<LangCode, 'en'>, string> = {
    hi: q.score >= 70 ? 'उन्नति व विस्तार' : q.score >= 58 ? 'स्थिर प्रगति' : 'संयोजन व देखभाल',
    ta: q.score >= 70 ? 'வளர்ச்சி & செயல்பாடு' : q.score >= 58 ? 'சீரான முன்னேற்றம்' : 'கவனம் & நிலைத்தன்மை',
    te: q.score >= 70 ? 'వృద్ధి & విస్తరణ' : q.score >= 58 ? 'స్థిరమైన పురోగతి' : 'జాగ్రత్త & స్థిరత్వం',
    kn: q.score >= 70 ? 'ಅಭಿವೃದ್ಧಿ ಮತ್ತು ಕಾರ್ಯ' : q.score >= 58 ? 'ಸ್ಥಿರ ಪ್ರಗತಿ' : 'ಎಚ್ಚರಿಕೆ ಮತ್ತು ಸಂಯೋಜನೆ',
    ml: q.score >= 70 ? 'വളർച്ചയും മുന്നേറ്റവും' : q.score >= 58 ? 'സ്ഥിരമായ പുരോഗതി' : 'ശ്രദ്ധയും ഏകോപനവും',
    bn: q.score >= 70 ? 'সম্প্রসারণ ও সাফল্য' : q.score >= 58 ? 'ধারাবাহিক অগ্রগতি' : 'সতর্কতা ও সংহতি',
    mr: q.score >= 70 ? 'विस्तार व प्रगती' : q.score >= 58 ? 'स्थिर वाटचाल' : 'संयम व दृढीकरण',
  };
  const sumLabel: Record<Exclude<LangCode, 'en'>, string> = {
    hi: `इस तिमाही का औसत संरेखण ${q.score}/100 है। श्रेष्ठ समय: ${q.bestFor}।`,
    ta: `இந்த காலாண்டின் சராசரி மதிப்பெண் ${q.score}/100. சிறந்த மாதம்: ${q.bestFor}.`,
    te: `ఈ త్రైమాసిక సగటు స్కోరు ${q.score}/100. ఉత్తమ సమయం: ${q.bestFor}.`,
    kn: `ಈ ತ್ರೈಮಾಸಿಕದ ಸರಾಸರಿ ಅಂಕ ${q.score}/100. ಉತ್ತಮ ಅವಧಿ: ${q.bestFor}.`,
    ml: `ഈ പാദത്തിലെ ശരാശരി സ്കോർ ${q.score}/100. മികച്ച സമയം: ${q.bestFor}.`,
    bn: `এই ত্রৈমাসিকের গড় স্কোর ${q.score}/100। সেরা সময়: ${q.bestFor}।`,
    mr: `या तिमाहीचा सरासरी गुणांक ${q.score}/100 आहे. उत्तम काळ: ${q.bestFor}.`,
  };
  return { theme: expandLabel[lang], summary: sumLabel[lang], bestFor: q.bestFor };
}

export function localizeYearlyAlert(
  al: YearlyAstronomicalAlert,
  lang: LangCode
): { kind: string; advice: string } {
  if (lang === 'en') return { kind: al.kind, advice: al.advice };
  const isRetro = al.kind === 'Retrograde (Vakri)';
  const pName = localizePlanetName(al.planet, lang);
  const T: Record<Exclude<LangCode, 'en'>, { kind: string; advice: string }> = {
    hi: {
      kind: isRetro ? 'वक्री अवस्था (Retrograde)' : 'तारा अस्त / दग्ध (Combustion)',
      advice: isRetro
        ? `${pName} वक्री है — अधूरे कार्यों की समीक्षा और सुधार के लिए उत्तम समय; बड़े नए आरंभ सोच-समझकर करें।`
        : `${pName} सूर्य के समीप अस्त (तारा अस्त) है — बड़े मांगलिक कार्य या बड़े अनुबंध टालना श्रेष्ठ रहेगा।`,
    },
    ta: {
      kind: isRetro ? 'வக்ர நிலை (Retrograde)' : 'அஸ்தங்கம் / தாரா அஸ்தம்',
      advice: isRetro
        ? `${pName} வக்ர சஞ்சாரம் — பழைய திட்டங்களை சீரமைக்க உகந்தது; அவசர முடிவுகளை தவிர்க்கவும்.`
        : `${pName} அஸ்தங்க காலம் — சுப நிகழ்வுகள் மற்றும் பெரிய ஒப்பந்தங்களை ஒத்திவைப்பது நலம்.`,
    },
    te: {
      kind: isRetro ? 'వక్ర గమనం (Retrograde)' : 'తారా అస్తమయం (Combustion)',
      advice: isRetro
        ? `${pName} వక్ర స్థితి — పాత పనుల సమీక్షకు మంచిది; తొందరపాటు నిర్ణయాలు వద్దు.`
        : `${pName} తారా అస్తమయ కాలం — పెద్ద శుభకార్యాలు లేదా ఒప్పందాలు వాయిదా వేయడం మేలు.`,
    },
    kn: {
      kind: isRetro ? 'ವಕ್ರ ಗತಿ (Retrograde)' : 'ತಾರಾ ಅಸ್ತ (Combustion)',
      advice: isRetro
        ? `${pName} ವಕ್ರ ಸ್ಥಿತಿ — ಹಳೆಯ ಯೋಜನೆಗಳ ಪರಿಶೀಲನೆಗೆ ಉತ್ತಮ; ಹೊಸ ಆರಂಭದಲ್ಲಿ ಎಚ್ಚರಿಕೆ ಅಗತ್ಯ.`
        : `${pName} ತಾರಾ ಅಸ್ತ ಅವಧಿ — ದೊಡ್ಡ ಶುಭ ಕಾರ್ಯಗಳು ಮತ್ತು ಒಪ್ಪಂದಗಳನ್ನು ಮುಂದೂಡುವುದು ಒಳಿತು.`,
    },
    ml: {
      kind: isRetro ? 'വക്രഗതി (Retrograde)' : 'താരാസ്തമയം / മൗഢ്യം',
      advice: isRetro
        ? `${pName} വക്രഗതിയിലാണ് — പഴയ പദ്ധതികൾ പുനഃപരിശോധിക്കാൻ നല്ല സമയം; തിടുക്കം ഒഴിവാക്കുക.`
        : `${pName} മൗഢ്യ (താരാസ്തമയ) കാലമാണ് — വലിയ ശുഭകാര്യങ്ങളും കരാറുകളും മാറ്റിവയ്ക്കുന്നത് ഉചിതം.`,
    },
    bn: {
      kind: isRetro ? 'বক্রী গতি (Retrograde)' : 'তারা অস্ত / অস্তমিত (Combustion)',
      advice: isRetro
        ? `${pName} বক্রী থাকায় পুরোনো কাজ পর্যালোচনা ও সংশোধনের জন্য ভালো সময়; তাড়াহুড়ো এড়িয়ে চলুন।`
        : `${pName} অস্তমিত থাকায় বড় মাঙ্গলিক অনুষ্ঠান বা গুরুত্বপূর্ণ চুক্তি স্থগিত রাখা শ্রেয়।`,
    },
    mr: {
      kind: isRetro ? 'वक्री गती (Retrograde)' : 'तारा अस्त (Combustion)',
      advice: isRetro
        ? `${pName} वक्री आहे — प्रलंबित कामे सुधारण्यासाठी उत्तम काळ; घाईचे मोठे निर्णय टाळा.`
        : `${pName} तारा अस्त कालावधीत मोठे शुभकार्य किंवा महत्त्वाचे करार टाळणे हितकारक ठरेल.`,
    },
  };
  return T[lang];
}
