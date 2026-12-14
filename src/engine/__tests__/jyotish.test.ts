import { describe, expect, it } from 'vitest';
// @ts-expect-error Node built-in used only inside Vitest DE440 reference verification
import fs from 'node:fs';
import * as Astronomy from 'astronomy-engine';
import initXalen, { XalenWasm } from '@xalen/wasm';
import { getAllRawBodies, getAyanamsha, shortestAngleDiff } from '../ephemeris';
import { buildKundaliChart } from '../chartBuilder';
import { computeKundaliMilan } from '../compatibility';
import { analyzeTransits, synthesizeChartReading } from '../predictions';
import { computeKPAnalysis, getKPHorary249Longitude } from '../kp';
import { computeJaiminiAnalysis, getJaiminiRashiAspects } from '../jaimini';
import { computeNadiAnalysis } from '../nadi';
import { computeAshtamangalaPrashna } from '../prashna';
import { answerLiveEnquiry, classifyQuestionTopic, classifyQuestionTopics, getUpcomingTimelineForecast } from '../enquiry';
import { compute7DayForecast, computeAvakhadaChakra, computeDailyCosmicAlignment } from '../dailyCosmic';
import { buildCommercialHoroscopeReport } from '../commercialReports';
import { computeVarshaphala } from '../varshaphala';
import { computeAshtottariDashas, computeDashaSandhiStatus, computeKalachakraDashas, computeNarayanaDashas, scoreDashaHarmony } from '../dashas';
import { computeExtendedPanchang, computePanchaPakshiDay, findShubhaMuhurtas } from '../muhurta';
import {
  computeBirthChartHighlights,
  computeMultiYearLifePredictor,
  evaluatePastEventAgainstChart,
} from '../lifePredictor';
import {
  analyzeMobileOrVehicleNumber,
  analyzeNameHarmony,
  computeLalKitab,
  computeVedicNumerology,
  rectifyBirthTime,
} from '../extras';
import { computeGemstoneAdvisor } from '../gemstones';
import { computeSadeSatiTimeline } from '../sadeSati';
import { resolveHistoricalTimezoneMinutes } from '../historicalTz';
import { buildGroundedChartContext } from '../aiCopilot';
import { computeSynastryTimeline } from '../synastryTimeline';
import { computeAstroCartography, computeVastuReport } from '../vastuAndGeo';
import { computeAnnualHinduFestivals, computeHinduCalendar, computeUpcomingEclipses } from '../calendar';
import { computeFullYearPredictions } from '../yearlyPredictions';
import {
  checkGocharVedha,
  computeDoubleTransitHouses,
  computeEffectivePlanetProfile,
  computeTransitKakshya,
  synthesizeHouseAspectAndYuti,
} from '../accuracyModifiers';
import { parseFamilyVaultJSON } from '../../utils/familyVault';
import { formatDateDMY, formatDatesInText, formatTimeDMY } from '../../utils/dateFormat';
import { encodePdfRunLength } from '../../utils/pdfBinaryBuilder';
import { generateKundaliPDFBytes, generatePrintableKundaliHTML, PDF_SECTIONS } from '../../utils/pdfReport';
import { LANGUAGES, TAB_TRANSLATIONS } from '../../i18n/translations';
import { NAKSHATRA_NAMES_I18N, localizePlanetName, localizeSignName } from '../../i18n/astroDictionaries';
import {
  localizeAscendantParagraphs,
  localizeHouseReadingText,
  localizeYearlyAlert,
  localizeYearlyCategory,
  localizeYearlyExecutive,
  localizeYearlyMonthSummary,
  localizeYearlyQuarter,
  localizeYearlyTransit,
} from '../../i18n/localizedNarrative';
import { getHouseLordPlacementReading, getMDADPairReading } from '../../knowledge/rulebooks';
import { SAMPLE_PROFILES } from '../../data/sampleCharts';
import { getVargaSign } from '../vargas';

describe('Jyotish Astronomical & Vedic Engine', () => {
  it('computes Swami Vivekananda chart with exact classical positions', () => {
    const vivek = SAMPLE_PROFILES.find((p) => p.id === 'vivekananda')!;
    const chart = buildKundaliChart(vivek);

    // Dhanu (Sagittarius, index 8) Lagna
    expect(chart.ascendant.signName).toBe('Sagittarius');
    expect(chart.ascendant.degreeInSign).toBeGreaterThan(20);
    expect(chart.ascendant.degreeInSign).toBeLessThan(29);

    // Sun in Sagittarius, Moon in Virgo (Hasta), Mars in Aries (5th house)
    expect(chart.planets.Sun.signName).toBe('Sagittarius');
    expect(chart.planets.Moon.signName).toBe('Virgo');
    expect(chart.planets.Moon.nakshatraName).toBe('Hasta');
    expect(chart.planets.Mars.signName).toBe('Aries');
    expect(chart.planets.Mars.dignity).toBe('Moolatrikona');
    expect(chart.planets.Jupiter.signName).toBe('Libra');
    expect(chart.planets.Saturn.signName).toBe('Virgo');
    expect(chart.planets.Rahu.signName).toBe('Scorpio');
    expect(chart.planets.Ketu.signName).toBe('Taurus');
  });

  it('computes Albert Einstein chart accurately (Gemini Lagna, Pisces Sun, Scorpio Moon)', () => {
    const einstein = SAMPLE_PROFILES.find((p) => p.id === 'einstein')!;
    const chart = buildKundaliChart(einstein);

    expect(chart.ascendant.signName).toBe('Gemini');
    expect(chart.planets.Sun.signName).toBe('Pisces');
    expect(chart.planets.Moon.signName).toBe('Scorpio');
    expect(chart.planets.Mercury.signName).toBe('Pisces');
    expect(chart.planets.Venus.signName).toBe('Pisces');
    expect(chart.planets.Venus.dignity).toBe('Exalted');
    expect(chart.planets.Jupiter.signName).toBe('Aquarius');
  });

  it('satisfies exact Parashari Ashtakavarga 337 bindu invariants', () => {
    const kalam = SAMPLE_PROFILES.find((p) => p.id === 'kalam')!;
    const chart = buildKundaliChart(kalam);

    const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
    expect(sum(chart.ashtakavarga.bhinna.Sun)).toBe(48);
    expect(sum(chart.ashtakavarga.bhinna.Moon)).toBe(49);
    expect(sum(chart.ashtakavarga.bhinna.Mars)).toBe(39);
    expect(sum(chart.ashtakavarga.bhinna.Mercury)).toBe(54);
    expect(sum(chart.ashtakavarga.bhinna.Jupiter)).toBe(56);
    expect(sum(chart.ashtakavarga.bhinna.Venus)).toBe(52);
    expect(sum(chart.ashtakavarga.bhinna.Saturn)).toBe(39);
    expect(sum(chart.ashtakavarga.sarva)).toBe(337);
  });

  it('computes Shodashvarga D1-D60 divisions accurately', () => {
    // Aries 1° -> D1=0, D2=Leo(4), D3=0, D4=0, D9=0, D10=0
    expect(getVargaSign(1, 'D1')).toBe(0);
    expect(getVargaSign(1, 'D2')).toBe(4);
    expect(getVargaSign(1, 'D9')).toBe(0);
    // Aries 29° -> D9 = Sagittarius (8)
    expect(getVargaSign(29, 'D9')).toBe(8);
    // Taurus 1° -> D9 = Capricorn (9)
    expect(getVargaSign(31, 'D9')).toBe(9);
    // Pisces 29° -> D9 = Pisces (11, Vargottama!)
    expect(getVargaSign(359, 'D9')).toBe(11);
  });

  it('computes Shadbala with all 6 components and positive totals', () => {
    const gandhi = SAMPLE_PROFILES.find((p) => p.id === 'gandhi')!;
    const chart = buildKundaliChart(gandhi);

    expect(chart.ascendant.signName).toBe('Libra');
    expect(chart.shadbala.Venus.totalRupas).toBeGreaterThan(5);
    expect(chart.shadbala.Saturn.totalVirupas).toBeGreaterThan(200);
    expect(chart.bhavabala).toHaveLength(12);
  });

  it('computes Vimshottari Dashas spanning 120 years seamlessly', () => {
    const indira = SAMPLE_PROFILES.find((p) => p.id === 'indira')!;
    const chart = buildKundaliChart(indira);

    expect(chart.vimshottariDashas).toHaveLength(9);
    const first = chart.vimshottariDashas[0];
    const last = chart.vimshottariDashas[8];
    const spanYears = (last.endDate.getTime() - first.startDate.getTime()) / (365.2425 * 86400 * 1000);
    expect(spanYears).toBeGreaterThan(100);
    expect(spanYears).toBeLessThanOrEqual(120.01);
  });

  it('computes Ashtakoota Kundali Milan within [0, 36]', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const c2 = buildKundaliChart(SAMPLE_PROFILES[4]);
    const milan = computeKundaliMilan(c1, c2);
    expect(milan.totalPoints).toBeGreaterThanOrEqual(0);
    expect(milan.totalPoints).toBeLessThanOrEqual(36);
    expect(milan.kootas).toHaveLength(8);
  });

  it('synthesizes predictions, 12-bhava readings, upayas, and gochar transits', () => {
    const natal = buildKundaliChart(SAMPLE_PROFILES[0]);
    const transit = buildKundaliChart(SAMPLE_PROFILES[1]);
    const reading = synthesizeChartReading(natal);

    expect(reading.coreIdentity).toContain('Sagittarius');
    expect(reading.domains).toHaveLength(6);
    expect(reading.bhavaReadings).toHaveLength(12);
    expect(reading.upayas.length).toBeGreaterThanOrEqual(2);
    expect(natal.yogas.length).toBeGreaterThan(0);

    const transits = analyzeTransits(natal, transit);
    expect(transits).toHaveLength(9);
  });

  it('computes KP Placidus cusps, 4-step ABCD significators, and 1-249 Horary longitudes', () => {
    const chart = buildKundaliChart(SAMPLE_PROFILES[0]);
    const kp = computeKPAnalysis(chart);
    expect(kp.cusps).toHaveLength(12);
    expect(kp.planetSignificators).toHaveLength(9);
    expect(kp.houseSignificators).toHaveLength(12);
    expect(kp.rulingPlanets.uniqueStrongRPs.length).toBeGreaterThanOrEqual(2);

    const h1 = getKPHorary249Longitude(1);
    const h249 = getKPHorary249Longitude(249);
    expect(h1.signName).toBe('Aries');
    expect(h249.signName).toBe('Pisces');
  });

  it('computes Jaimini Rashi Drishti, 12 Arudha Padas, Argala, and Karakamsha', () => {
    const chart = buildKundaliChart(SAMPLE_PROFILES[0]);
    const j = computeJaiminiAnalysis(chart);
    expect(j.arudhaPadas).toHaveLength(12);
    expect(j.argalas.length).toBeGreaterThanOrEqual(4);
    expect(getJaiminiRashiAspects(0)).toEqual([4, 7, 10]); // Aries (Movable) aspects Leo, Scorpio, Aquarius (skips adjacent Taurus)
    expect(getJaiminiRashiAspects(2)).toEqual([5, 8, 11]); // Gemini (Dual) aspects Virgo, Sagittarius, Pisces
  });

  it('computes Bhrigu Nandi Nadi chains, BCP age progression, 150 Nadi Amsa, and Keraleeya Ashtamangala Prashna', () => {
    const chart = buildKundaliChart(SAMPLE_PROFILES[0]);
    const nadi = computeNadiAnalysis(chart, 33);
    expect(nadi.trineGroups).toHaveLength(4);
    expect(nadi.currentBCP.age).toBe(33);
    expect(nadi.currentBCP.house).toBe(9); // (33-1)%12 + 1 = 9
    expect(nadi.nadiAmsas).toHaveLength(3);
    expect(nadi.nadiAmsas[0].amsaNumber).toBeGreaterThanOrEqual(1);
    expect(nadi.nadiAmsas[0].amsaNumber).toBeLessThanOrEqual(150);

    const prashna = computeAshtamangalaPrashna(chart, { kavadiStacks: [3, 8, 4] });
    expect(prashna.kavadiDigits).toEqual([3, 8, 4]);
    expect(prashna.sphutas).toHaveLength(6); // Trisputa..Mrityu Sphuta
    expect(prashna.karyaSiddhi.score).toBeGreaterThanOrEqual(10);
    expect(prashna.karyaSiddhi.score).toBeLessThanOrEqual(98);
  });

  it('classifies live enquiries and generates 5-system responses and upcoming timeline forecasts', () => {
    const chart = buildKundaliChart(SAMPLE_PROFILES[1]); // Dr. A.P.J. Abdul Kalam
    expect(classifyQuestionTopic('When will I get a job promotion?').id).toBe('career');
    expect(classifyQuestionTopic('What does my marriage outlook look like?').id).toBe('marriage');
    expect(classifyQuestionTopic('Will I travel abroad for studies?').id).toBe('education');
    expect(classifyQuestionTopic('Will I get a foreign visa soon?').id).toBe('foreign');

    const resp = answerLiveEnquiry(
      chart,
      'How is my career growth and financial prosperity?',
      { horaryNumber: 108, kavadiOverride: [4, 7, 2] }
    );
    expect(resp.topic).toBe('career');
    expect(resp.evidence).toHaveLength(5);
    expect(resp.directAnswer.length).toBeGreaterThan(80);
    expect(resp.upayaTip.length).toBeGreaterThan(20);
    expect(resp.horaryNumberUsed).toBe(108);

    const timeline = getUpcomingTimelineForecast(chart, new Date('1960-01-01T00:00:00Z'));
    expect(timeline.length).toBeGreaterThan(0);
    expect(timeline[0].activatedHouses.length).toBeGreaterThan(0);
  });

  it('builds AstroSage/Drik/align27 commercial horoscope reports, Avakhada Chakra, and daily alignment', () => {
    const chart = buildKundaliChart(SAMPLE_PROFILES[0]);
    const avakhada = computeAvakhadaChakra(chart);
    expect(avakhada.namakshar.length).toBeGreaterThan(0);
    expect(avakhada.allPadaSyllables).toHaveLength(4);
    expect(avakhada.luckyColors.length).toBeGreaterThan(0);

    const daily = computeDailyCosmicAlignment(chart);
    expect(daily.score).toBeGreaterThanOrEqual(18);
    expect(daily.score).toBeLessThanOrEqual(98);
    expect(daily.dos.length).toBeGreaterThan(0);
    expect(daily.donts.length).toBeGreaterThan(0);

    const report = buildCommercialHoroscopeReport(chart);
    expect(report.planetaryConsiderations).toHaveLength(9);
    expect(report.domainReports).toHaveLength(6);
    expect(report.domainReports[0].paragraphs.length).toBeGreaterThanOrEqual(2);
    expect(report.ascendantReport.personalityParagraph.length).toBeGreaterThan(60);
  });

  it('supports Varshaphala, Ashtottari/Kalachakra/Narayana Dashas, Extended Panchang, Muhurta, Lal Kitab, Numerology, BTR, Dashakoota & Historical TZ', () => {
    const chart = buildKundaliChart(SAMPLE_PROFILES[1]); // Dr. A.P.J. Abdul Kalam
    const varsha = computeVarshaphala(chart, 2026);
    expect(varsha.targetYear).toBe(2026);
    expect(varsha.muddaDashas).toHaveLength(9);
    expect(varsha.sahams.length).toBeGreaterThanOrEqual(5);

    const birthUtc = new Date('1931-10-14T19:45:00Z');
    expect(computeAshtottariDashas(chart.planets.Moon.siderealLongitude, birthUtc)).toHaveLength(8);
    expect(computeKalachakraDashas(chart.planets.Moon.siderealLongitude, birthUtc)).toHaveLength(9);
    const pSigns = Object.fromEntries(chart.planetList.map((p) => [p.id, p.signIndex])) as Record<
      import('../types').PlanetId,
      number
    >;
    expect(computeNarayanaDashas(chart.ascendant.signIndex, pSigns, birthUtc)).toHaveLength(12);

    const ext = computeExtendedPanchang(chart, new Date('2026-12-07T06:00:00Z'));
    expect(ext.choghadiyas).toHaveLength(16);
    expect(ext.horas).toHaveLength(24);
    expect(ext.tithiEndsAt.length).toBeGreaterThan(0);

    const muhurtas = findShubhaMuhurtas(chart, 'business', new Date('2026-12-07T06:00:00Z'), 20);
    expect(Array.isArray(muhurtas)).toBe(true);

    const lk = computeLalKitab(chart);
    expect(lk.rins).toHaveLength(4);
    const num = computeVedicNumerology(chart.input.name, chart.input.date);
    expect(num.mulank).toBeGreaterThanOrEqual(1);
    expect(num.bhagyank).toBeGreaterThanOrEqual(1);

    const btr = rectifyBirthTime(SAMPLE_PROFILES[1], [{ date: '2002-07-25', category: 'career' }]);
    expect(btr).toHaveLength(5);

    // Historical India War Time (+390) & pre-1906 LMT
    expect(resolveHistoricalTimezoneMinutes('Asia/Kolkata', '1943-05-01', '12:00:00', 77.2, 'India')).toBe(390);
    expect(resolveHistoricalTimezoneMinutes('Asia/Kolkata', '1890-01-01', '12:00:00', 88.36, 'India')).toBe(353);

    // Multi-topic compound enquiry & rulebooks
    const compound = classifyQuestionTopics('Should I change my job and relocate abroad after marriage?');
    expect(compound.length).toBeGreaterThanOrEqual(2);
    expect(getMDADPairReading('Jupiter', 'Saturn').narrative.length).toBeGreaterThan(30);
    expect(getHouseLordPlacementReading(10, 10, 'Mercury')).toContain('own home territory');
  });

  it('computes Vastu, Astro-Cartography, Synastry Timeline, Hindu Calendar, Eclipses, AI Context, Vault & 8-Language i18n', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const c2 = buildKundaliChart(SAMPLE_PROFILES[4]);

    const vastu = computeVastuReport(c1);
    expect(vastu.directions).toHaveLength(8);
    expect(vastu.bestFacingDirection.length).toBeGreaterThan(0);

    const geo = computeAstroCartography(c1);
    expect(geo.length).toBeGreaterThanOrEqual(15);
    expect(geo[0].overallScore).toBeGreaterThanOrEqual(25);

    const syn = computeSynastryTimeline(c1, c2, 2026, 10);
    expect(syn.length).toBeGreaterThan(0);
    expect(syn[0].synergyScore).toBeGreaterThanOrEqual(20);

    const cal = computeHinduCalendar(c1, new Date('2026-12-07T06:00:00Z'), 30);
    expect(cal).toHaveLength(30);
    expect(cal.some((d) => d.highlightType !== 'Regular')).toBe(true);

    const eclipses = computeUpcomingEclipses(c1, new Date('2026-12-07T00:00:00Z'));
    expect(eclipses.length).toBeGreaterThan(0);

    const aiCtx = buildGroundedChartContext(c1);
    expect(aiCtx).toContain('Sagittarius');

    const parsedVault = parseFamilyVaultJSON(JSON.stringify({ version: 1, profiles: [SAMPLE_PROFILES[0]] }));
    expect(parsedVault).toHaveLength(1);

    expect(LANGUAGES).toHaveLength(8);
    expect(Object.keys(TAB_TRANSLATIONS.overview)).toHaveLength(8);
  });

  it('generates complete all-options and single-option printable PDF HTML with inline SVG charts', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const c2 = buildKundaliChart(SAMPLE_PROFILES[4]);

    expect(PDF_SECTIONS).toHaveLength(14);

    const fullHtml = generatePrintableKundaliHTML(c1, {
      sections: 'all',
      chartStyle: 'north',
      partnerChart: c2,
      varshaYear: 2026,
      kpHoraryNum: 108,
      kavadiStacks: [4, 6, 3],
      bcpAge: 30,
      enquiryHistory: [
        {
          question: 'When is my next career growth phase?',
          directAnswer: 'Strong momentum arrives in Jupiter/Saturn periods.',
        },
      ],
    });

    expect(fullHtml).toContain('<svg');
    expect(fullHtml).toContain(formatDateDMY(c1.input.date));
    expect(fullHtml).not.toContain(c1.input.date);
    expect(fullHtml).toContain('1. Janma Kundali');
    expect(fullHtml).toContain('2. Predictions &amp; Reports');
    expect(fullHtml).toContain('3. Live Enquiry &amp; AI');
    expect(fullHtml).toContain('When is my next career growth phase?');
    expect(fullHtml).toContain('4. Dashas &amp; Timing');
    expect(fullHtml).toContain('5. Varshaphala &amp; Chakra');
    expect(fullHtml).toContain('6. Shadbala &amp; Vargas');
    expect(fullHtml).toContain('7. Yogas &amp; Doshas');
    expect(fullHtml).toContain('8. KP &amp; Jaimini');
    expect(fullHtml).toContain('9. Nadi &amp; Prashna');
    expect(fullHtml).toContain('10. Panchang, Calendar &amp; Eclipses');
    expect(fullHtml).toContain('11. Kundali Milan &amp; Synastry');
    expect(fullHtml).toContain('12. Vastu &amp; World Map');
    expect(fullHtml).toContain('13. Vault, Numerology &amp; PDF');
    expect(fullHtml).toContain('14. Full Year Predictions');

    // Individual option filter renders only that section
    const milanOnly = generatePrintableKundaliHTML(c1, {
      sections: ['milan'],
      chartStyle: 'south',
      partnerChart: c2,
    });
    expect(milanOnly).toContain('11. Kundali Milan &amp; Synastry');
    expect(milanOnly).not.toContain('13. Vault, Numerology &amp; PDF');

    // Multilingual dictionaries, narratives, SVG charts, and localized PDF reports
    for (const l of LANGUAGES) {
      expect(NAKSHATRA_NAMES_I18N[l.code]).toHaveLength(27);
      if (l.code !== 'en') {
        expect(localizeSignName(8, l.code)).not.toBe('Sagittarius');
        expect(localizePlanetName('Jupiter', l.code)).not.toBe('Jupiter');
        const houseText = localizeHouseReadingText(c1, 1, 'fallback', l.code);
        expect(houseText).not.toBe('fallback');
        expect(localizeAscendantParagraphs(c1, { headline: 'h', p1: 'p', p2: 'p', p3: 'p', p4: 'p' }, l.code).headline).not.toBe('h');
      }
    }

    const hindiHtml = generatePrintableKundaliHTML(c1, {
      sections: ['overview', 'predictions'],
      lang: 'hi',
    });
    expect(hindiHtml).toContain('<html lang="hi">');
    expect(hindiHtml).toContain('जन्म कुंडली');
    expect(hindiHtml).toContain('भविष्यफल');
    expect(hindiHtml).toContain('धनु');
    expect(hindiHtml).toContain('सूर्य');
  });

  it('builds a valid, non-truncated PDF 1.4 binary under 1 MB with complete trailer & extractable text', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const c2 = buildKundaliChart(SAMPLE_PROFILES[4]);

    const pdfBytes = generateKundaliPDFBytes(c1, {
      sections: 'all',
      chartStyle: 'north',
      partnerChart: c2,
      varshaYear: 2026,
      kpHoraryNum: 108,
      kavadiStacks: [4, 6, 3],
      bcpAge: 30,
      enquiryHistory: [
        {
          question: 'When is my next career breakthrough?',
          directAnswer: 'Strong momentum arrives in Jupiter/Saturn periods.',
        },
      ],
    });

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.byteLength).toBeGreaterThan(10_000);
    expect(pdfBytes.byteLength).toBeLessThan(1_048_576);

    const textView = new TextDecoder('latin1').decode(pdfBytes);
    expect(textView.startsWith('%PDF-1.4\n')).toBe(true);
    expect(textView.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(textView).toContain('xref\n');
    expect(textView).toContain('trailer\n');
    expect(textView).toContain('startxref\n');
    expect(textView).toContain('1. Janma Kundali');
    expect(textView).toContain('13. Vedic Numerology, Lo Shu Grid');
    expect(textView).toContain('14. Full Year Predictions');
    expect(textView).toContain('Sagittarius');
  });

  it('computes ClickAstro & GaneshaSpeaks Full Year Predictions (12 months, 4 quarters, slow transits, 5 categories)', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const yr = computeFullYearPredictions(c1, 2027);

    expect(yr.targetYear).toBe(2027);
    expect(yr.overallScore).toBeGreaterThanOrEqual(35);
    expect(yr.overallScore).toBeLessThanOrEqual(95);
    expect(yr.categories).toHaveLength(5);
    expect(yr.majorTransits).toHaveLength(4);
    expect(yr.quarters).toHaveLength(4);
    expect(yr.months).toHaveLength(12);
    expect(yr.months[0].monthName).toBe('January');
    expect(yr.months[11].monthName).toBe('December');
    expect(yr.peakMonths).toHaveLength(3);
    expect(yr.annualRemedies.length).toBeGreaterThan(0);
    expect(Array.isArray(yr.doubleTransitHouses)).toBe(true);
    expect(yr.astronomicalAlerts.length).toBeGreaterThan(0);
    expect(yr.astronomicalAlerts.some((a) => a.kind === 'Retrograde (Vakri)' || a.kind === 'Combustion (Tara Asta)')).toBe(true);
  });

  it('computes Phase A accuracy modifiers (D-9 dignity, Baladi Avastha, Parashari drishti/yuti, Double Transit)', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const sunProfile = computeEffectivePlanetProfile(c1, 'Sun');
    expect(sunProfile.effectiveScore).toBeGreaterThanOrEqual(1);
    expect(sunProfile.effectiveScore).toBeLessThanOrEqual(10);
    expect(typeof sunProfile.modifierNote).toBe('string');
    expect(sunProfile.d9Dignity.length).toBeGreaterThan(0);

    const h1Syn = synthesizeHouseAspectAndYuti(c1, 1);
    expect(typeof h1Syn.modifierSummary).toBe('string');
    expect(typeof h1Syn.netDelta).toBe('number');

    // Jupiter in Aries (sign 0) aspects 1, 5, 7, 9 -> signs 0, 4, 6, 8
    // Saturn in Leo (sign 4) aspects 1, 3, 7, 10 -> signs 4, 6, 10, 1; overlap = signs 4 (H5) & 6 (H7)
    const dtHouses = computeDoubleTransitHouses(0, 0, 4);
    expect(dtHouses).toContain(5);
    expect(dtHouses).toContain(7);
  });

  it('detects expanded Yogas (Parivartana, Chandra-Mangala, Subha Kartari) & KP Vakri checks cleanly', () => {
    for (const p of SAMPLE_PROFILES) {
      const c = buildKundaliChart(p);
      expect(c.yogas.length).toBeGreaterThan(0);
      const kp = computeKPAnalysis(c);
      expect(kp.eventAssessments.length).toBeGreaterThan(0);
      expect(kp.eventAssessments[0].explanation.length).toBeGreaterThan(10);
    }
  });

  it('localizes Yearly Predictions cleanly across all 8 supported Indian languages', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const yr = computeFullYearPredictions(c1, 2027);
    for (const lang of LANGUAGES) {
      const exec = localizeYearlyExecutive(yr, c1, lang.code);
      expect(exec.overallVerdict.length).toBeGreaterThan(0);
      expect(exec.executiveSummary.length).toBeGreaterThan(10);

      const cat0 = localizeYearlyCategory(yr.categories[0], lang.code);
      expect(cat0.title.length).toBeGreaterThan(0);
      expect(cat0.detailedReading.length).toBeGreaterThan(10);
      expect(cat0.tips.length).toBeGreaterThan(0);

      const m0 = localizeYearlyMonthSummary(yr.months[0], 2027, lang.code);
      expect(m0.monthTitle.length).toBeGreaterThan(0);
      expect(m0.summary.length).toBeGreaterThan(10);

      const mt0 = localizeYearlyTransit(yr.majorTransits[0], lang.code);
      expect(mt0.headline.length).toBeGreaterThan(0);
      expect(mt0.reading.length).toBeGreaterThan(10);

      const q0 = localizeYearlyQuarter(yr.quarters[0], lang.code);
      expect(q0.theme.length).toBeGreaterThan(0);

      if (yr.astronomicalAlerts.length > 0) {
        const al0 = localizeYearlyAlert(yr.astronomicalAlerts[0], lang.code);
        expect(al0.kind.length).toBeGreaterThan(0);
      }
    }
  });

  it('evaluates Gochar Vedha (with Sun-Saturn exemption), Kakshya BAV, Savana 360d Dashas, Varshaphala fusion & PDF RLE', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    // Sun in H11 is blocked by Mars in H5
    expect(
      checkGocharVedha('Sun', 11, [
        { planet: 'Sun', houseFromMoon: 11 },
        { planet: 'Mars', houseFromMoon: 5 },
      ])
    ).toBe('Mars');
    // Reciprocal exemption: Saturn in H5 does NOT cause Vedha to Sun in H11
    expect(
      checkGocharVedha('Sun', 11, [
        { planet: 'Sun', houseFromMoon: 11 },
        { planet: 'Saturn', houseFromMoon: 5 },
      ])
    ).toBeNull();

    const k = computeTransitKakshya(c1, 'Jupiter', 42.5);
    expect(k.sliceIndex).toBeGreaterThanOrEqual(0);
    expect(k.sliceIndex).toBeLessThanOrEqual(7);
    expect(k.bavBindus).toBeGreaterThanOrEqual(0);
    expect(k.bavBindus).toBeLessThanOrEqual(8);

    const yr = computeFullYearPredictions(c1, 2027);
    expect(yr.varshaphalaFusion).toBeDefined();
    expect(yr.multiDashaConfluence).toBeDefined();
    expect(yr.majorTransits[0].spans[0].bavBindus).toBeGreaterThanOrEqual(0);
    expect(yr.months[0].jupKakshya).toBeTruthy();

    const cSavana = buildKundaliChart({ ...SAMPLE_PROFILES[0], dashaYearDays: 360 });
    expect(cSavana.vimshottariDashas[8].endDate.getTime()).toBeLessThan(
      c1.vimshottariDashas[8].endDate.getTime()
    );

    const raw = new Uint8Array([0, 0, 0, 0, 0, 255, 1, 2, 0, 0]);
    const rle = encodePdfRunLength(raw);
    expect(rle[rle.length - 1]).toBe(128); // EOD byte
    expect(rle.length).toBeLessThanOrEqual(raw.length + 3);
  });

  it('supports topocentric Moon, holistic domain scores, KP untenanted flag, Dasha Sandhi & deterministic enquiry', () => {
    const base = SAMPLE_PROFILES[0];
    const geoChart = buildKundaliChart(base);
    const topoChart = buildKundaliChart({ ...base, useTopocentricMoon: true, elevationMeters: 1500 });
    expect(
      Math.abs(topoChart.planets.Moon.siderealLongitude - geoChart.planets.Moon.siderealLongitude)
    ).toBeLessThan(1.5);

    const reading = synthesizeChartReading(geoChart);
    expect(reading.domains).toHaveLength(6);
    for (const dom of reading.domains) {
      expect(dom.score).toBeGreaterThanOrEqual(25);
      expect(dom.score).toBeLessThanOrEqual(98);
      expect(dom.scoreDrivers.length).toBeGreaterThan(0);
    }

    const kp = computeKPAnalysis(geoChart);
    expect(kp.planetSignificators.some((p) => typeof p.untenanted === 'boolean')).toBe(true);

    const md = geoChart.vimshottariDashas[1];
    const sandhiStart = computeDashaSandhiStatus(md, new Date(md.startDate.getTime() + 1000));
    expect(sandhiStart.inSandhi).toBe(true);
    expect(sandhiStart.edge).toBe('Opening Transition');

    const pSigns = Object.fromEntries(geoChart.planetList.map((p) => [p.id, p.signIndex])) as Record<
      keyof typeof geoChart.planets,
      number
    >;
    const harm = scoreDashaHarmony(pSigns, 'Sun', 'Sun');
    expect(harm.tone).toBe('Harmonious');

    const fixedNow = new Date('2026-06-15T10:00:00Z');
    const enq1 = answerLiveEnquiry(geoChart, 'How is my career growth?', { now: fixedNow });
    const enq2 = answerLiveEnquiry(geoChart, 'How is my career growth?', { now: fixedNow });
    expect(enq1.verdict).toBe(enq2.verdict);
    expect(enq1.evidence[4].summary).toBe(enq2.evidence[4].summary);

    const btr = rectifyBirthTime(base, [{ date: '1893-09-11', category: 'career' }]);
    expect(btr.length).toBe(5);
    expect(Math.abs(btr[0].offsetMinutes - btr[1].offsetMinutes) % 2).toBe(0);

    const yrPlain = computeFullYearPredictions(geoChart, 2027);
    const yrNext = computeFullYearPredictions(geoChart, 2028);
    expect(yrPlain.executiveSummary).not.toMatch(/SAV |BAV |Kakshya|Muntha|Antardasha/i);
    expect(yrPlain.months[0].summary).not.toMatch(/SAV |BAV |Kakshya|Vedha|PD:/i);
    expect(yrPlain.months[0].scholarNote).toBeTruthy();
    expect(yrPlain.majorTransits[0].plainTheme).toBeTruthy();
    expect(yrPlain.months[0].summary).not.toBe(yrPlain.months[1].summary);
    expect(yrPlain.months[1].summary).not.toBe(yrPlain.months[2].summary);
    expect(yrPlain.months[0].summary).not.toBe(yrNext.months[0].summary);

    // Personalization, plain-language and concrete decisions verification
    const chartB = buildKundaliChart(SAMPLE_PROFILES[1]);
    const yrA = computeFullYearPredictions(geoChart, 2026);
    const yrB = computeFullYearPredictions(chartB, 2026);

    expect(yrA.decisions).toHaveLength(4);
    for (const dec of yrA.decisions ?? []) {
      expect(['Go Ahead', 'Pick Right Timing', 'Wait & Prepare']).toContain(dec.verdict);
      expect(dec.bestWindow.length).toBeGreaterThan(2);
      expect(dec.reason).not.toMatch(/SAV |BAV |Kakshya|Muntha|Antardasha|Vedha|Mahadasha|Varshaphala|KP |Yogakaraka/i);
    }

    for (const cat of yrA.categories) {
      expect(cat.whyForYou).toBeTruthy();
      expect(cat.whyForYou).not.toMatch(/SAV |BAV |Kakshya|Muntha|Antardasha|Vedha|Mahadasha|Varshaphala|KP |Yogakaraka|Lagna/i);
    }

    expect(yrA.categories[0].whyForYou).not.toBe(yrB.categories[0].whyForYou);
    expect(yrA.executiveSummary).not.toBe(yrB.executiveSummary);
    expect(yrA.months.some((m, idx) => m.personalTrigger !== yrB.months[idx].personalTrigger)).toBe(true);

    // Live Enquiry plain-language + birth-chart accuracy verification
    const enqA = answerLiveEnquiry(geoChart, 'Should I buy property or switch jobs this year?', { now: fixedNow });
    const enqB = answerLiveEnquiry(chartB, 'Should I buy property or switch jobs this year?', { now: fixedNow });

    expect(enqA.confidenceScore).toBeGreaterThanOrEqual(25);
    expect(enqA.confidenceScore).toBeLessThanOrEqual(96);
    expect(enqA.decisionSummary).toBeTruthy();
    expect(enqA.whyThisApplies).toBeTruthy();
    expect(enqA.whatToDo?.length).toBeGreaterThanOrEqual(2);
    expect(enqA.whatToAvoid?.length).toBeGreaterThanOrEqual(1);
    expect(enqA.directAnswer).not.toMatch(/Mahadasha|Antardasha|SAV |BAV |Kakshya|Arudha|Lagna|BCP|BNN/i);
    expect(enqA.whyThisApplies).not.toMatch(/Mahadasha|Antardasha|SAV |BAV |Arudha|Lagna|KP /i);
    expect(enqA.evidence).toHaveLength(5);
    for (const ev of enqA.evidence) {
      expect(ev.plainTitle).toBeTruthy();
      expect(ev.scholarNote).toBeTruthy();
      expect(ev.summary).not.toMatch(/SAV |BAV |Arudha|BNN|BCP|Lagna/i);
    }
    expect(enqA.whyThisApplies).not.toBe(enqB.whyThisApplies);
    expect(enqA.directAnswer).not.toBe(enqB.directAnswer);

    // 7-day forecast + domain micro-meters + follow-up / partner chat verification
    const week = compute7DayForecast(geoChart, fixedNow);
    expect(week).toHaveLength(7);
    expect(week[1].dayOffset).toBe(0);
    expect(week[1].shortWeekday).toBe('Today');
    expect(week[1].domainScores?.career).toBeGreaterThanOrEqual(25);
    expect(week[1].activeNowStory).toBeTruthy();

    const followUp = answerLiveEnquiry(geoChart, 'What about 2028 instead and why does my chart say this?', {
      now: fixedNow,
      priorEnquiry: enqA,
      partnerChart: chartB,
    });
    expect(followUp.topic).toBe(enqA.topic);
    expect(followUp.directAnswer).toContain('2028');
    expect(followUp.followUpSuggestions?.length).toBeGreaterThanOrEqual(3);

    const partnerEnq = answerLiveEnquiry(geoChart, 'Is our marriage relationship strong together?', {
      now: fixedNow,
      partnerChart: chartB,
    });
    expect(partnerEnq.partnerContextUsed).toBe(chartB.input.name);
    expect(partnerEnq.directAnswer).toContain(chartB.input.name);
  });

  it('cross-validates astronomy-engine longitudes & ayanamshas against @xalen/wasm JPL DE440 & supports Krantisamya, Pushya Paksha & root-finding', async () => {
    const wasmBytes = fs.readFileSync(
      new URL('../../../node_modules/@xalen/wasm/xalen_wasm_bg.wasm', import.meta.url)
    );
    await initXalen({ module_or_path: wasmBytes });
    const xalen = new XalenWasm();
    try {
      const refDate = new Date(Date.UTC(2026, 5, 15, 12, 0, 0));
      const jd = XalenWasm.julianDay(2026, 6, 15, 12.0);
      const t = Astronomy.MakeTime(refDate);
      const raw = getAllRawBodies(t, true);

      // Verify planetary tropical longitudes against DE440 reference (< 0.02 deg = ~1.2 arcmin)
      const pairs: Array<[keyof typeof raw, number]> = [
        ['Sun', 0],
        ['Moon', 1],
        ['Mercury', 2],
        ['Venus', 3],
        ['Mars', 4],
        ['Jupiter', 5],
        ['Saturn', 6],
        ['Rahu', 10],
      ];
      for (const [pKey, xBody] of pairs) {
        const xLon = xalen.tropicalLongitude(jd, xBody);
        const diff = Math.abs(shortestAngleDiff(raw[pKey].tropicalLongitude, xLon));
        expect(diff).toBeLessThan(0.02);
      }

      // Verify major Ayanamshas against XALEN DE440 (< 0.01 deg for Lahiri/KP/Raman/Fagan/TrueChitra, < 0.03 deg for Yukteshwar epoch variance)
      const ayaPairs: Array<[Parameters<typeof getAyanamsha>[1], number, number]> = [
        ['lahiri', 0, 0.01],
        ['kp', 1, 0.01],
        ['raman', 2, 0.01],
        ['fagan_bradley', 3, 0.01],
        ['true_citra', 4, 0.01],
        ['yukteshwar', 7, 0.03],
      ];
      for (const [ayaKey, xId, tol] of ayaPairs) {
        const ourVal = getAyanamsha(t, ayaKey).value;
        const xVal = XalenWasm.ayanamsaDeg(jd, xId);
        expect(Math.abs(shortestAngleDiff(ourVal, xVal))).toBeLessThan(tol);
      }

      // Pushya Paksha (Delta Cancri = 106 deg) & Surya Siddhanta options work cleanly
      const pushyaVal = getAyanamsha(t, 'pushya_paksha').value;
      expect(pushyaVal).toBeGreaterThan(22);
      expect(pushyaVal).toBeLessThan(24.5);
      const suryaVal = getAyanamsha(t, 'surya_siddhanta').value;
      expect(suryaVal).toBeGreaterThan(21);
      expect(suryaVal).toBeLessThan(24);

      // True Rahu/Ketu non-zero declinations + opposite parity
      expect(Math.abs(raw.Rahu.declination)).toBeGreaterThan(1);
      expect(raw.Ketu.declination).toBeCloseTo(-raw.Rahu.declination, 6);
    } finally {
      xalen.free();
    }

    // Verify Pushya Paksha Kundali build & Krantisamya array on chart
    const cPushya = buildKundaliChart({ ...SAMPLE_PROFILES[0], ayanamsha: 'pushya_paksha' });
    expect(cPushya.ayanamshaName).toContain('Pushya Paksha');
    expect(Array.isArray(cPushya.krantisamya)).toBe(true);
    for (const kp of cPushya.krantisamya ?? []) {
      expect(kp.orb).toBeLessThanOrEqual(1.0);
    }
  });

  it('computes 10-year Life Predictor curve, Past-Event Proof, Birth Highlights, 12-activity Muhurta & Pancha Pakshi', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const fixedNow = new Date('2026-06-15T10:00:00Z');

    const curve = computeMultiYearLifePredictor(c1, 2024, 10);
    expect(curve).toHaveLength(10);
    expect(curve[0].year).toBe(2024);
    expect(curve[9].year).toBe(2033);
    for (const pt of curve) {
      expect(pt.overall).toBeGreaterThanOrEqual(30);
      expect(pt.overall).toBeLessThanOrEqual(96);
      expect(pt.plainExplanation).not.toMatch(/Mahadasha|Antardasha|SAV |BAV /i);
    }

    const chicago = evaluatePastEventAgainstChart(c1, '1893-09-11', 'career', 'Chicago Speech');
    expect(chicago.alignmentScore).toBeGreaterThanOrEqual(38);
    expect(chicago.alignmentScore).toBeLessThanOrEqual(98);
    expect(chicago.plainExplanation).toContain('11-09-1893');
    expect(chicago.scholarBasis).toBeTruthy();

    expect(formatDateDMY('2026-04-09')).toBe('09-04-2026');
    expect(formatDateDMY('09-04-2026')).toBe('09-04-2026');
    expect(formatDateDMY(new Date(Date.UTC(2026, 11, 5)))).toBe('05-12-2026');
    expect(formatDatesInText('Window from 2026-01-05 to 2026-12-31.')).toBe('Window from 05-01-2026 to 31-12-2026.');
    expect(formatTimeDMY('2026-04-09T14:30:00Z')).toContain('09-04-2026');

    const hl = computeBirthChartHighlights(c1);
    expect(hl.length).toBeGreaterThanOrEqual(6);
    expect(hl[0].title.length).toBeGreaterThan(5);
    expect(hl[0].scholarBasis).toBeTruthy();

    const muhurtas = findShubhaMuhurtas(c1, 'job_interview', fixedNow, 30);
    expect(muhurtas.length).toBeGreaterThan(0);
    expect(muhurtas[0].bestWindow).toContain('Abhijit');
    expect(muhurtas[0].avoidWindow).toContain('Rahu Kalam');

    const pakshi = computePanchaPakshiDay(c1, fixedNow);
    expect(['Vulture', 'Owl', 'Crow', 'Cock', 'Peacock']).toContain(pakshi.birthBird);
    expect(pakshi.slots).toHaveLength(10);
    expect(pakshi.slots.filter((s) => s.period === 'Day')).toHaveLength(5);
    expect(pakshi.slots.filter((s) => s.period === 'Night')).toHaveLength(5);
  });

  it('computes offline Gemstone Advisor, 90-year Sade Sati Timeline, Gowri Panchangam, Festivals + Punya Kala & Baby/Mobile Numerology', () => {
    const c1 = buildKundaliChart(SAMPLE_PROFILES[0]);
    const c2 = buildKundaliChart(SAMPLE_PROFILES[1]);

    // 1. Functional Gemstone Advisor
    const gems = computeGemstoneAdvisor(c1);
    expect(gems.recommendations).toHaveLength(3);
    expect(gems.recommendations[0].role).toBe('Life Stone (Lagna Lord)');
    expect(gems.recommendations[0].primaryGem.length).toBeGreaterThan(2);
    expect(gems.recommendations[0].wearingGuide.mantra).toContain('Om');

    // 2. Multi-decade Sade Sati & Small Panoti Timeline
    const sade = computeSadeSatiTimeline(c2, new Date('2026-06-15T10:00:00Z'));
    expect(sade.spans.length).toBeGreaterThanOrEqual(8);
    expect(sade.spans.some((s) => s.category === 'Sade Sati')).toBe(true);
    expect(sade.spans.some((s) => s.category === 'Dhaiya (Small Panoti)')).toBe(true);
    for (const sp of sade.spans) {
      expect(sp.startDate < sp.endDate).toBe(true);
      expect(sp.bavBindus).toBeGreaterThanOrEqual(0);
      expect(sp.bavBindus).toBeLessThanOrEqual(8);
    }

    // 3. Gowri Panchangam, Sankranti Punya Kala & Annual Named Hindu Festivals
    const extPanch = computeExtendedPanchang(c1, new Date('2026-06-15T10:00:00Z'));
    expect(extPanch.gowriPanchangam).toHaveLength(16);
    expect(extPanch.gowriPanchangam.filter((g) => g.period === 'Day')).toHaveLength(8);
    expect(extPanch.gowriPanchangam.filter((g) => g.period === 'Night')).toHaveLength(8);

    const fest2026 = computeAnnualHinduFestivals(c1, 2026);
    expect(fest2026.length).toBeGreaterThanOrEqual(15);
    const festNames = fest2026.flatMap((f) => f.festivals);
    expect(festNames.some((n) => n.includes('Diwali'))).toBe(true);
    expect(festNames.some((n) => n.includes('Maha Shivaratri'))).toBe(true);
    expect(fest2026.some((f) => Boolean(f.punyaKala))).toBe(true);

    // 4. Baby Naming (Namakshar + Chaldean) & Mobile / Vehicle Number Numerology
    const baby = analyzeNameHarmony('Vihaan', c1);
    expect(baby.harmonyScore).toBeGreaterThanOrEqual(42);
    expect(baby.allNakshatraSyllables).toHaveLength(4);
    expect(baby.exactPadaSyllable.length).toBeGreaterThan(0);

    const phone = analyzeMobileOrVehicleNumber('KA01AB9845', c1);
    expect(phone.compoundSum).toBeGreaterThan(0);
    expect(phone.singleDigit).toBeGreaterThanOrEqual(1);
    expect(phone.singleDigit).toBeLessThanOrEqual(9);
  });
});
