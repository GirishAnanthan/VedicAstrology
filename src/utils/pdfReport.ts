import type { KundaliChart, PlanetId, VargaId } from '../engine/types';
import { BRAND_TITLES, LANGUAGES, TAB_TRANSLATIONS, type LangCode, type TabKey } from '../i18n/translations';
import { PdfDocumentBuilder } from './pdfBinaryBuilder';
import { formatDateDMY } from './dateFormat';
import {
  localizeDignity,
  localizeHouseTheme,
  localizeNakshatraName,
  localizePlanetAbbr,
  localizePlanetName,
  localizeSignName,
  localizeTerm,
  localizeVara,
  localizeVerdict,
} from '../i18n/astroDictionaries';
import {
  localizeAscendantParagraphs,
  localizeDailyCosmicSummary,
  localizeDashaChapterSummary,
  localizeDomainNarrative,
  localizeDomainTitle,
  localizeHouseReadingText,
  localizeMilanSummary,
  localizeMoonParagraphs,
  localizePlanetConsiderationNarrative,
  localizeVarshaSummary,
  localizeYearlyAlert,
  localizeYearlyCategory,
  localizeYearlyExecutive,
  localizeYearlyMonthSummary,
  localizeYearlyQuarter,
  localizeYearlyTransit,
} from '../i18n/localizedNarrative';
import { ALL_PLANETS, PLANET_META, SEVEN_PLANETS, SIGNS, VARGA_META } from '../engine/constants';
import { birthInputToUTCDate, formatDMS, norm360 } from '../engine/ephemeris';
import { buildKundaliChart } from '../engine/chartBuilder';
import { buildCommercialHoroscopeReport } from '../engine/commercialReports';
import { computeAvakhadaChakra, computeDailyCosmicAlignment } from '../engine/dailyCosmic';
import { getUpcomingTimelineForecast } from '../engine/enquiry';
import { analyzeTransits, synthesizeChartReading } from '../engine/predictions';
import {
  computeAshtottariDashas,
  computeKalachakraDashas,
  computeNarayanaDashas,
} from '../engine/dashas';
import { computeVarshaphala } from '../engine/varshaphala';
import { computeKPAnalysis } from '../engine/kp';
import { computeJaiminiAnalysis } from '../engine/jaimini';
import { computeNadiAnalysis } from '../engine/nadi';
import { computeAshtamangalaPrashna } from '../engine/prashna';
import { computeExtendedPanchang, findShubhaMuhurtas } from '../engine/muhurta';
import { computeHinduCalendar, computeUpcomingEclipses } from '../engine/calendar';
import { computeKundaliMilan } from '../engine/compatibility';
import { computeSynastryTimeline } from '../engine/synastryTimeline';
import { computeAstroCartography, computeVastuReport } from '../engine/vastuAndGeo';
import { computeLalKitab, computeVedicNumerology } from '../engine/extras';
import { computeFullYearPredictions } from '../engine/yearlyPredictions';
import { BHAVA_METADATA } from '../knowledge/interpretations';

export type PDFSectionId = Exclude<TabKey, 'home'>;

export interface PDFSectionMeta {
  id: PDFSectionId;
  label: string;
  subtitle: string;
}

export const PDF_SECTIONS: PDFSectionMeta[] = [
  { id: 'overview', label: 'Janma Kundali & Birth Chart', subtitle: 'D-1 & D-9 SVG charts, Panchang metadata, 9 planet placements & Upagrahas' },
  { id: 'predictions', label: 'Daily Alignment & Life Predictions', subtitle: 'align27 daily score, Avakhada Chakra, Ascendant & Moon, 9 Planets, 6 Domains, 12 Houses & Remedies' },
  { id: 'yearly', label: 'Full Year Predictions (ClickAstro / GaneshaSpeaks)', subtitle: '12-month transit & Dasha forecast, Career/Finance/Love/Health/Edu scores & slow-planet Gochar' },
  { id: 'enquiry', label: 'Live Enquiry Q&A & 6-Year Roadmap', subtitle: 'Saved personal questions, evidence & 6-year upcoming breakthrough timeline' },
  { id: 'dashas', label: 'All Dasha Timelines', subtitle: 'Vimshottari, Yogini, Jaimini Chara, Ashtottari, Kalachakra, Narayana & Chara Karakas' },
  { id: 'varshaphala', label: 'Varshaphala (Annual Solar Return)', subtitle: 'Muntha, Varshesha, Varsha chart SVG, Mudda Dasha, Tajika Sahams & Yogas' },
  { id: 'strengths', label: 'Strengths, Ashtakavarga & 16 Vargas', subtitle: 'Shadbala, Bhavabala, Vimshopaka, SAV (337 bindus) / BAV & Shodashvarga table' },
  { id: 'yogas', label: 'Yogas & Doshas', subtitle: 'Detected Raja, Dhana, Mahapurusha & Special Yogas plus Doshas and cancellations' },
  { id: 'kp_jaimini', label: 'KP System & Jaimini Sutras', subtitle: 'Placidus 12 cusps, Ruling Planets, Event Promises, ABCD Significators, Arudha Padas & Ishta Devata' },
  { id: 'nadi_prashna', label: 'Nadi (BNN / BCP) & Ashtamangala Prashna', subtitle: '1-5-9 Nadi trines, 150 Nadi Amsas, Bhrigu Chakra Paddhati & Keraleeya Prashna' },
  { id: 'gochar', label: 'Panchang, Transits, Muhurta & Eclipses', subtitle: 'Extended Drik Panchang, Gochar transits, Choghadiya, Hora, 30-day Vrata Calendar & Eclipses' },
  { id: 'milan', label: 'Kundali Milan & Relationship Synastry', subtitle: 'Ashtakoota (36 pts), Dashakoota (10), Manglik, Papa Samya & 16-year Synastry timeline' },
  { id: 'vastu_geo', label: 'Vastu Shastra & Astro-Cartography', subtitle: 'Personalized 8-direction Vastu compass & top global relocation cities' },
  { id: 'tools', label: 'Vedic Numerology, Lo Shu & Lal Kitab', subtitle: 'Mulank, Bhagyank, Chaldean Name #, 3x3 Lo Shu Grid, Pakka Ghar & Karmic Rins' },
];

export interface EnquiryHistorySnapshot {
  question: string;
  askedAtISO?: string;
  directAnswer: string;
  timingWindows?: Array<{ label: string; startDate: string; endDate: string; score?: number }>;
  actionableGuidance?: string;
  aiNarrative?: string;
}

export interface PDFExportOptions {
  sections?: PDFSectionId[] | 'all';
  chartStyle?: 'north' | 'south' | 'east' | 'wheel';
  lang?: LangCode;
  partnerChart?: KundaliChart | null;
  varshaYear?: number;
  yearlyYear?: number;
  kpHoraryNum?: number;
  kavadiStacks?: [number, number, number];
  bcpAge?: number;
  enquiryHistory?: EnquiryHistorySnapshot[];
  mode?: 'download_pdf' | 'print_html' | 'download_html' | 'print';
}

function escapeHtml(text: unknown): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtDate(d: Date): string {
  return formatDateDMY(d);
}

function safeReadStoredEnquiryHistory(chart: KundaliChart): EnquiryHistorySnapshot[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const key = `jyotish_enquiry_history_v1_${chart.input.id || chart.input.name}`;
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function renderChartSVGString(
  chart: KundaliChart,
  varga: VargaId = 'D1',
  style: 'north' | 'south' | 'east' | 'wheel' = 'north',
  title?: string,
  lang: LangCode = 'en'
): string {
  const vChart = chart.vargas[varga];
  const ascSign = vChart.ascendantSignIndex;
  const tokensBySign = new Map<number, string[]>();
  for (let i = 0; i < 12; i++) tokensBySign.set(i, []);

  for (const pid of ALL_PLANETS) {
    const signIdx = vChart.planetSigns[pid];
    const p = chart.planets[pid];
    const degVal =
      varga === 'D1'
        ? Math.floor(p.degreeInSign)
        : Math.floor((norm360(p.siderealLongitude) * Number(varga.slice(1))) % 30);
    const marks = [
      p.isRetrograde && pid !== 'Rahu' && pid !== 'Ketu' ? 'R' : '',
      p.isCombust ? '^' : '',
      varga === 'D1' && p.dignity === 'Exalted' ? '↑' : '',
      varga === 'D1' && p.dignity === 'Debilitated' ? '↓' : '',
    ].join('');
    tokensBySign.get(signIdx)!.push(`${localizePlanetAbbr(pid, lang)}${marks} ${String(degVal).padStart(2, '0')}°`);
  }

  const label = escapeHtml(title || `${varga} · ${vChart.name}`);

  if (style === 'south') {
    const SOUTH_CELLS: Record<number, [number, number]> = {
      11: [0, 0], 0: [1, 0], 1: [2, 0], 2: [3, 0],
      3: [3, 1], 4: [3, 2], 5: [3, 3], 6: [2, 3],
      7: [1, 3], 8: [0, 3], 9: [0, 2], 10: [0, 1],
    };
    const cells = Object.entries(SOUTH_CELLS)
      .map(([sStr, [col, row]]) => {
        const sIdx = Number(sStr);
        const x = 8 + col * 96;
        const y = 8 + row * 96;
        const isAsc = sIdx === ascSign;
        const items = tokensBySign.get(sIdx) ?? [];
        const lines = items
          .slice(0, 5)
          .map(
            (t, idx) =>
              `<text x="${x + 48}" y="${y + 38 + idx * 12}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1e293b">${escapeHtml(t)}</text>`
          )
          .join('');
        return `
          <rect x="${x}" y="${y}" width="96" height="96" fill="${isAsc ? '#fffbeb' : '#ffffff'}" stroke="#b45309" stroke-width="1"/>
          <text x="${x + 6}" y="${y + 14}" font-size="9" font-weight="700" fill="#92400e">${escapeHtml(localizeSignName(sIdx, lang).slice(0, 4))}${isAsc ? ' · Asc' : ''}</text>
          ${lines}
        `;
      })
      .join('');
    return `
      <svg viewBox="0 0 400 400" width="290" height="290" xmlns="http://www.w3.org/2000/svg" style="background:#fffdf8;border:1px solid #d6cbb5;border-radius:8px;">
        ${cells}
        <text x="200" y="194" text-anchor="middle" font-size="12" font-weight="700" fill="#78350f">${label}</text>
        <text x="200" y="212" text-anchor="middle" font-size="10" fill="#64748b">${escapeHtml(localizeSignName(ascSign, lang))}</text>
      </svg>
    `;
  }

  // North Indian Diamond default (used for north/east/wheel cleanly in print)
  const NORTH_HOUSES = [
    { house: 1, cx: 200, cy: 100, sx: 200, sy: 176, poly: '200,12 294,106 200,200 106,106' },
    { house: 2, cx: 106, cy: 48, sx: 106, sy: 86, poly: '12,12 200,12 106,106' },
    { house: 3, cx: 52, cy: 102, sx: 88, sy: 106, poly: '12,12 106,106 12,200' },
    { house: 4, cx: 105, cy: 196, sx: 176, sy: 200, poly: '12,200 106,106 200,200 106,294' },
    { house: 5, cx: 52, cy: 290, sx: 88, sy: 294, poly: '12,200 106,294 12,388' },
    { house: 6, cx: 106, cy: 344, sx: 106, sy: 314, poly: '12,388 106,294 200,388' },
    { house: 7, cx: 200, cy: 290, sx: 200, sy: 224, poly: '200,200 294,294 200,388 106,294' },
    { house: 8, cx: 294, cy: 344, sx: 294, sy: 314, poly: '200,388 294,294 388,388' },
    { house: 9, cx: 348, cy: 290, sx: 314, sy: 294, poly: '294,294 388,200 388,388' },
    { house: 10, cx: 295, cy: 196, sx: 224, sy: 200, poly: '200,200 294,106 388,200 294,294' },
    { house: 11, cx: 348, cy: 102, sx: 314, sy: 106, poly: '294,106 388,12 388,200' },
    { house: 12, cx: 294, cy: 48, sx: 294, sy: 86, poly: '200,12 388,12 294,106' },
  ];

  const polys = NORTH_HOUSES.map((h) => {
    const signIdx = (ascSign + h.house - 1) % 12;
    const items = tokensBySign.get(signIdx) ?? [];
    const lines = items
      .slice(0, 5)
      .map(
        (t, idx) =>
          `<text x="${h.cx}" y="${h.cy - ((Math.min(items.length, 5) - 1) * 5.5) + idx * 11}" text-anchor="middle" font-size="9.2" font-weight="600" fill="#1e293b">${escapeHtml(t)}</text>`
      )
      .join('');
    return `
      <polygon points="${h.poly}" fill="${h.house === 1 ? '#fffbeb' : '#ffffff'}" stroke="#b45309" stroke-width="1.1"/>
      <text x="${h.sx}" y="${h.sy}" text-anchor="middle" font-size="8.8" font-weight="700" fill="#92400e">${signIdx + 1}${h.house === 1 ? '·Asc' : ''}</text>
      ${lines}
    `;
  }).join('');

  return `
    <svg viewBox="0 0 400 400" width="290" height="290" xmlns="http://www.w3.org/2000/svg" style="background:#fffdf8;border:1px solid #d6cbb5;border-radius:8px;">
      <rect x="12" y="12" width="376" height="376" fill="#fffdf8" stroke="#92400e" stroke-width="1.6"/>
      ${polys}
      <text x="200" y="398" text-anchor="middle" font-size="9.5" font-weight="700" fill="#78350f">${label} (${escapeHtml(localizeSignName(ascSign, lang))})</text>
    </svg>
  `;
}

function explainerBox(title: string, text: string): string {
  return `<div class="explain-box"><strong>${escapeHtml(title)}:</strong> ${escapeHtml(text)}</div>`;
}

export function generatePrintableKundaliHTML(
  chart: KundaliChart,
  options: PDFExportOptions = {}
): string {
  const allSectionIds = PDF_SECTIONS.map((s) => s.id);
  const activeSet = new Set<PDFSectionId>(
    options.sections === undefined || options.sections === 'all'
      ? allSectionIds
      : options.sections.length > 0
      ? options.sections
      : ['overview']
  );

  const lang: LangCode = options.lang ?? 'en';
  const chartStyle = options.chartStyle ?? 'north';
  const avakhada = computeAvakhadaChakra(chart);
  const report = buildCommercialHoroscopeReport(chart);
  const fullReading = synthesizeChartReading(chart);

  const chunks: string[] = [];

  // ── 1. OVERVIEW (JANMA KUNDALI) ───────────────────────────────────────────
  if (activeSet.has('overview')) {
    const planetRows = chart.planetList
      .map(
        (p) => `
      <tr>
        <td><strong>${escapeHtml(localizePlanetName(p.id, lang))}</strong>${p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' (R)' : ''}${p.isCombust ? ' (C)' : ''}${p.isVargottama ? ' [◈]' : ''}</td>
        <td>${escapeHtml(localizeSignName(p.signIndex, lang))}</td>
        <td>${escapeHtml(formatDMS(p.degreeInSign))}</td>
        <td>H${p.houseWholeSign}</td>
        <td>${escapeHtml(localizeNakshatraName(p.nakshatraIndex, lang))} (P${p.nakshatraPada})</td>
        <td>${escapeHtml(localizeDignity(p.dignity, lang))}</td>
        <td>${escapeHtml(p.baladiAvastha)} · ${escapeHtml(p.jagradadiAvastha)}</td>
        <td>${escapeHtml(localizePlanetName(p.subLord, lang))}</td>
      </tr>`
      )
      .join('');

    const upagrahaRows = chart.upagrahas
      .map(
        (u) => `
      <tr>
        <td><strong>${escapeHtml(u.name)}</strong> (${escapeHtml(u.sanskritName)})</td>
        <td>${escapeHtml(localizeSignName(u.signIndex, lang))}</td>
        <td>${escapeHtml(formatDMS(u.degreeInSign))}</td>
        <td>${escapeHtml(localizeTerm('house', lang))} ${u.house}</td>
        <td>${escapeHtml(localizeTerm('nakshatra', lang))}: ${escapeHtml(localizeNakshatraName(u.nakshatraName, lang))}</td>
      </tr>`
      )
      .join('');

    chunks.push(`
      <section class="chapter">
        <h2>1. ${escapeHtml(TAB_TRANSLATIONS.overview[lang])}</h2>
        ${
          lang === 'en'
            ? explainerBox(
                'How to read your Birth Chart',
                'Your D-1 Rashi chart maps your core life areas across the 12 houses starting from your Rising Sign (Lagna), while your D-9 Navamsha chart shows inner planetary strength, marriage harmony, and how your chart matures over time.'
              )
            : ''
        }
        <div class="svg-pair">
          <div class="svg-card">
            ${renderChartSVGString(chart, 'D1', chartStyle, `D-1 · ${localizeTerm('mainBirthChart', lang)}`, lang)}
          </div>
          <div class="svg-card">
            ${renderChartSVGString(chart, 'D9', chartStyle, 'D-9', lang)}
          </div>
        </div>

        <div class="card">
          <h3>${escapeHtml(localizeTerm('birthPanchang', lang))}</h3>
          <table>
            <tbody>
              <tr><th>Tithi</th><td>${escapeHtml(localizeVerdict(chart.panchang.tithi.paksha, lang))} ${escapeHtml(chart.panchang.tithi.name)}</td><th>Yoga / Karana</th><td>${escapeHtml(chart.panchang.yoga.name)} / ${escapeHtml(chart.panchang.karana.name)}</td></tr>
              <tr><th>Vara</th><td>${escapeHtml(localizeVara(chart.panchang.vara.name, lang))}</td><th>${escapeHtml(localizePlanetName('Sun', lang))} / ${escapeHtml(localizePlanetName('Moon', lang))}</th><td>${escapeHtml(localizeSignName(chart.panchang.sunSign, lang))} / ${escapeHtml(localizeSignName(chart.panchang.moonSign, lang))}</td></tr>
              <tr><th>Arudha Lagna (AL)</th><td>${escapeHtml(localizeSignName(chart.specialLagnas.arudhaLagna, lang))}</td><th>Upapada Lagna (UL)</th><td>${escapeHtml(localizeSignName(chart.specialLagnas.upapadaLagna, lang))}</td></tr>
              <tr><th>Sunrise / Sunset</th><td>${escapeHtml(chart.panchang.sunrise || '—')} / ${escapeHtml(chart.panchang.sunset || '—')}</td><th>Ayanamsha</th><td>${escapeHtml(chart.ayanamshaName)} (${chart.ayanamshaValue.toFixed(4)}°)</td></tr>
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3>${escapeHtml(localizeTerm('grahaTableTitle', lang))}</h3>
          <table>
            <thead><tr><th>${escapeHtml(localizeTerm('planet', lang))}</th><th>${escapeHtml(localizeTerm('sign', lang))}</th><th>${escapeHtml(localizeTerm('degree', lang))}</th><th>${escapeHtml(localizeTerm('house', lang))}</th><th>${escapeHtml(localizeTerm('nakshatra', lang))}</th><th>${escapeHtml(localizeTerm('dignity', lang))}</th><th>${escapeHtml(localizeTerm('avastha', lang))}</th><th>${escapeHtml(localizeTerm('subLord', lang))}</th></tr></thead>
            <tbody>${planetRows}</tbody>
          </table>
        </div>

        <div class="card">
          <h3>${escapeHtml(localizeTerm('upagrahasTitle', lang))}</h3>
          <table>
            <thead><tr><th>${escapeHtml(localizeTerm('point', lang))}</th><th>${escapeHtml(localizeTerm('sign', lang))}</th><th>${escapeHtml(localizeTerm('degree', lang))}</th><th>${escapeHtml(localizeTerm('house', lang))}</th><th>${escapeHtml(localizeTerm('nakshatra', lang))}</th></tr></thead>
            <tbody>${upagrahaRows}</tbody>
          </table>
        </div>
      </section>
    `);
  }

  // ── 2. PREDICTIONS & DAILY ALIGNMENT ─────────────────────────────────────
  if (activeSet.has('predictions')) {
    const daily = computeDailyCosmicAlignment(chart);
    const locDaily = localizeDailyCosmicSummary(daily, lang);
    const locAsc = localizeAscendantParagraphs(
      chart,
      {
        headline: report.ascendantReport.headline,
        p1: report.ascendantReport.personalityParagraph,
        p2: report.ascendantReport.workAndAmbitionParagraph,
        p3: report.ascendantReport.loveAndFamilyParagraph,
        p4: report.ascendantReport.healthAndWellbeingParagraph,
      },
      lang
    );
    const locMoon = localizeMoonParagraphs(
      chart,
      {
        headline: report.moonAndStarReport.headline,
        p1: report.moonAndStarReport.emotionalNatureParagraph,
        p2: report.moonAndStarReport.birthStarParagraph,
        p3: report.moonAndStarReport.padaInsightParagraph,
      },
      lang
    );

    const avakhadaRows = [
      ['Varna', avakhada.varna, 'Vashya', avakhada.vashya],
      ['Yoni', avakhada.yoni, 'Gana', avakhada.gana],
      ['Nadi', avakhada.nadi, 'Tatva', avakhada.tatva],
      [localizeTerm('lord', lang), localizePlanetName(avakhada.signLord, lang), localizeTerm('nakshatra', lang), localizePlanetName(avakhada.nakshatraLord, lang)],
      ['Paya', avakhada.paya, 'Namakshar', `${avakhada.namakshar} (${avakhada.allPadaSyllables.join(', ')})`],
      ['Lucky #', avakhada.luckyNumbers.join(', '), 'Lucky Colors', avakhada.luckyColors.join(', ')],
      ['Lucky Days', avakhada.luckyDays.join(', '), 'Paya', avakhada.payaMeaning],
    ]
      .map(([k1, v1, k2, v2]) => `<tr><th>${escapeHtml(k1)}</th><td>${escapeHtml(v1)}</td><th>${escapeHtml(k2)}</th><td>${escapeHtml(v2)}</td></tr>`)
      .join('');

    const planetConsiderations = report.planetaryConsiderations
      .map(
        (pc) => `
      <div class="card avoid-break">
        <div class="card-head"><strong>${escapeHtml(localizePlanetName(pc.planet, lang))} · ${escapeHtml(localizeSignName(chart.planets[pc.planet].signIndex, lang))} (H${chart.planets[pc.planet].houseWholeSign})</strong> <span class="badge">${escapeHtml(localizeVerdict(pc.statusTag, lang))}</span></div>
        <p>${escapeHtml(localizePlanetConsiderationNarrative(chart, pc.planet, pc.narrative, lang))}</p>
      </div>`
      )
      .join('');

    const domainCards = report.domainReports
      .map(
        (d) => `
      <div class="card avoid-break">
        <div class="card-head"><strong>${escapeHtml(localizeDomainTitle(d.id, d.title, lang))}</strong> <span class="badge">${escapeHtml(localizeVerdict(d.rating, lang))}</span></div>
        <div class="muted">${escapeHtml(d.subtitle)}</div>
        ${
          lang === 'en'
            ? d.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')
            : `<p>${escapeHtml(localizeDomainNarrative(d.id, d.rating, d.paragraphs[0], lang))}</p>`
        }
        ${lang === 'en' && d.highlights.length > 0 ? `<ul>${d.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : ''}
      </div>`
      )
      .join('');

    const houseRows = fullReading.bhavaReadings
      .map(
        (b) => `
      <tr>
        <td><strong>H${b.house}: ${escapeHtml(localizeHouseTheme(b.house, lang))}</strong></td>
        <td>${escapeHtml(localizeSignName(b.signName, lang))} (${escapeHtml(localizePlanetName(b.lord, lang))} · H${b.lordHouse})</td>
        <td>SAV ${b.savBindus} · ${b.bhavaRupas.toFixed(2)} R (${escapeHtml(localizeVerdict(b.strengthLabel, lang))})</td>
        <td>${escapeHtml(localizeHouseReadingText(chart, b.house, b.synthesis, lang))}</td>
      </tr>`
      )
      .join('');

    const remedyRows = fullReading.upayas
      .map(
        (u) => `
      <tr>
        <td><strong>${escapeHtml(localizePlanetName(u.planet, lang))}</strong><div class="muted">${escapeHtml(u.reason)}</div></td>
        <td>${escapeHtml(u.remedy.beejMantra)}<div class="muted">${escapeHtml(localizeTerm('gemstone', lang))}: ${u.gemstoneAllowed ? escapeHtml(u.remedy.gemstone) : 'Caution'} — ${escapeHtml(u.gemstoneNote)}</div></td>
        <td>${escapeHtml(u.remedy.daan)} · ${escapeHtml(u.remedy.lifestyle)}</td>
      </tr>`
      )
      .join('');

    chunks.push(`
      <section class="chapter">
        <h2>2. ${escapeHtml(TAB_TRANSLATIONS.predictions[lang])}</h2>
        ${
          lang === 'en'
            ? explainerBox(
                'How to use these Predictions',
                'Your Ascendant sets your overall path, your Moon sign reflects emotional rhythms, Planetary Considerations show how each of the 9 planets expresses itself in plain English, and Life Domains summarize career, finances, relationships, health, education, and spiritual growth.'
              )
            : ''
        }

        <div class="card avoid-break">
          <div class="card-head"><strong>${escapeHtml(localizeTerm('dailyAlignment', lang))} (${escapeHtml(formatDateDMY(daily.dateLabel))})</strong> <span class="badge">${escapeHtml(locDaily.headline)}</span></div>
          <p>${escapeHtml(locDaily.guidance)}</p>
          <p><strong>${escapeHtml(localizeTerm('powerWindow', lang))}:</strong> ${escapeHtml(daily.powerWindow)} &nbsp;|&nbsp; <strong>${escapeHtml(localizeTerm('cautionWindow', lang))}:</strong> ${escapeHtml(daily.cautionWindow)}</p>
          <p><strong>${escapeHtml(localizeTerm('todaysDos', lang))}:</strong> ${escapeHtml(daily.dos.join('; '))}</p>
          <p><strong>${escapeHtml(localizeTerm('todaysDonts', lang))}:</strong> ${escapeHtml(daily.donts.join('; '))}</p>
          <p><strong>${escapeHtml(localizeTerm('dailyRitual', lang))}:</strong> ${escapeHtml(daily.dailyRitual)}</p>
        </div>

        <div class="card">
          <h3>${escapeHtml(localizeTerm('avakhadaTitle', lang))}</h3>
          <table><tbody>${avakhadaRows}</tbody></table>
        </div>

        <div class="card avoid-break">
          <h3>${escapeHtml(locAsc.headline)}</h3>
          <p>${escapeHtml(locAsc.p1)}</p>
          <p>${escapeHtml(locAsc.p2)}</p>
          <p>${escapeHtml(locAsc.p3)}</p>
          <p>${escapeHtml(locAsc.p4)}</p>
        </div>

        <div class="card avoid-break">
          <h3>${escapeHtml(locMoon.headline)}</h3>
          <p>${escapeHtml(locMoon.p1)}</p>
          <p>${escapeHtml(locMoon.p2)}</p>
          <p>${escapeHtml(locMoon.p3)}</p>
        </div>

        <h3>${escapeHtml(localizeTerm('planetaryConsiderationsTitle', lang))}</h3>
        ${planetConsiderations}

        <h3>${escapeHtml(localizeTerm('lifeDomainsTitle', lang))}</h3>
        ${domainCards}

        <div class="card">
          <h3>${escapeHtml(localizeTerm('bhavaByBhavaTitle', lang))}</h3>
          <table>
            <thead><tr><th>${escapeHtml(localizeTerm('house', lang))}</th><th>${escapeHtml(localizeTerm('sign', lang))} &amp; ${escapeHtml(localizeTerm('lord', lang))}</th><th>${escapeHtml(localizeTerm('score', lang))}</th><th>${escapeHtml(localizeTerm('summary', lang))}</th></tr></thead>
            <tbody>${houseRows}</tbody>
          </table>
        </div>

        ${
          fullReading.upayas.length > 0
            ? `<div class="card">
                <h3>${escapeHtml(localizeTerm('remediesTitle', lang))}</h3>
                <table>
                  <thead><tr><th>${escapeHtml(localizeTerm('planet', lang))}</th><th>${escapeHtml(localizeTerm('mantra', lang))} &amp; ${escapeHtml(localizeTerm('gemstone', lang))}</th><th>${escapeHtml(localizeTerm('charity', lang))} &amp; ${escapeHtml(localizeTerm('lifestyle', lang))}</th></tr></thead>
                  <tbody>${remedyRows}</tbody>
                </table>
              </div>`
            : ''
        }
      </section>
    `);
  }

  // ── 3. LIVE ENQUIRY & 6-YEAR ROADMAP ─────────────────────────────────────
  if (activeSet.has('enquiry')) {
    const timeline = getUpcomingTimelineForecast(chart);
    const history = options.enquiryHistory ?? safeReadStoredEnquiryHistory(chart);

    const timelineRows = timeline
      .map(
        (m) => `
      <tr>
        <td><strong>${escapeHtml(m.period)}</strong><div class="muted">${escapeHtml(formatDateDMY(m.startDate))} → ${escapeHtml(formatDateDMY(m.endDate))}</div></td>
        <td><strong>${escapeHtml(m.planets)}</strong><div class="muted">${escapeHtml(m.outlook)}</div></td>
        <td>${escapeHtml(m.narrative)}</td>
      </tr>`
      )
      .join('');

    const qaCards =
      history.length > 0
        ? history
            .map(
              (item) => `
          <div class="card avoid-break">
            <div class="card-head"><strong>Q: ${escapeHtml(item.question)}</strong>${item.askedAtISO ? `<span class="muted">${escapeHtml(formatDateDMY(item.askedAtISO.slice(0, 10)))}</span>` : ''}</div>
            <p>${escapeHtml(item.directAnswer)}</p>
            ${
              item.timingWindows && item.timingWindows.length > 0
                ? `<p><strong>Key Timing Windows:</strong> ${item.timingWindows.map((w) => `${escapeHtml(w.label)} (${escapeHtml(formatDateDMY(w.startDate))} – ${escapeHtml(formatDateDMY(w.endDate))})`).join('; ')}</p>`
                : ''
            }
            ${item.actionableGuidance ? `<p><strong>Guidance:</strong> ${escapeHtml(item.actionableGuidance)}</p>` : ''}
            ${item.aiNarrative ? `<p><strong>Optional AI Summary:</strong> ${escapeHtml(item.aiNarrative)}</p>` : ''}
          </div>`
            )
            .join('')
        : `<p class="muted">No saved questions recorded yet in this browser session. Use the Live Enquiry tab to ask custom career, marriage, finance, or timing questions.</p>`;

    chunks.push(`
      <section class="chapter">
        <h2>3. ${escapeHtml(TAB_TRANSLATIONS.enquiry[lang])}</h2>
        ${explainerBox(
          'How this Roadmap works',
          'Upcoming life milestones combine your running Vimshottari Mahadasha and Antardasha lords with slow-moving Jupiter and Saturn transits to highlight key growth chapters over the next 6 years.'
        )}
        <div class="card">
          <h3>Upcoming 6-Year Life Milestones</h3>
          <table>
            <thead><tr><th>Chapter</th><th>Focus</th><th>What to Expect</th></tr></thead>
            <tbody>${timelineRows}</tbody>
          </table>
        </div>
        <div class="card">
          <h3>Saved Personal Enquiries</h3>
          ${qaCards}
        </div>
      </section>
    `);
  }

  // ── 4. ALL DASHA TIMELINES ───────────────────────────────────────────────
  if (activeSet.has('dashas')) {
    const birthUtc = birthInputToUTCDate(chart.input);
    const moonLon = chart.planets.Moon.siderealLongitude;
    const ashtottari = computeAshtottariDashas(moonLon, birthUtc);
    const kalachakra = computeKalachakraDashas(moonLon, birthUtc);
    const planetSigns = ALL_PLANETS.reduce((acc, p) => {
      acc[p] = chart.planets[p].signIndex;
      return acc;
    }, {} as Record<PlanetId, number>);
    const narayana = computeNarayanaDashas(chart.ascendant.signIndex, planetSigns, birthUtc);

    const vimRows = chart.vimshottariDashas
      .map(
        (d) => `
      <tr class="${d.isCurrent ? 'hl-row' : ''}">
        <td><strong>${escapeHtml(d.planet)}</strong>${d.isCurrent ? ' (Current)' : ''}</td>
        <td>${fmtDate(d.startDate)}</td>
        <td>${fmtDate(d.endDate)}</td>
        <td>${d.years.toFixed(1)} yrs</td>
      </tr>`
      )
      .join('');

    const yoginiRows = chart.yoginiDashas
      .slice(0, 12)
      .map(
        (y) => `
      <tr class="${y.isCurrent ? 'hl-row' : ''}">
        <td><strong>${escapeHtml(y.yogini)}</strong> (${escapeHtml(y.planet)})${y.isCurrent ? ' (Current)' : ''}</td>
        <td>${fmtDate(y.startDate)}</td>
        <td>${fmtDate(y.endDate)}</td>
        <td>${y.years.toFixed(1)} yrs</td>
      </tr>`
      )
      .join('');

    const charaRows = chart.charaDashas
      .slice(0, 12)
      .map(
        (c) => `
      <tr class="${c.isCurrent ? 'hl-row' : ''}">
        <td><strong>${escapeHtml(c.signName)}</strong>${c.isCurrent ? ' (Current)' : ''}</td>
        <td>${fmtDate(c.startDate)}</td>
        <td>${fmtDate(c.endDate)}</td>
        <td>${c.years} yrs</td>
      </tr>`
      )
      .join('');

    const extraDashasHtml = `
      <table>
        <thead><tr><th>System</th><th>Current / Starting Cycle</th><th>Sequence Preview</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>Ashtottari (108-yr)</strong></td>
            <td>${escapeHtml(ashtottari.find((x) => x.isCurrent)?.planet || ashtottari[0]?.planet || '—')}</td>
            <td>${ashtottari.slice(0, 6).map((x) => `${x.planet} (${x.startDate.getUTCFullYear()}–${x.endDate.getUTCFullYear()})`).join(', ')}</td>
          </tr>
          <tr>
            <td><strong>Kalachakra</strong></td>
            <td>${escapeHtml(kalachakra.find((x) => x.isCurrent)?.signName || kalachakra[0]?.signName || '—')} (${escapeHtml(kalachakra[0]?.group || '')})</td>
            <td>${kalachakra.slice(0, 6).map((x) => `${x.signName} (${x.startDate.getUTCFullYear()}–${x.endDate.getUTCFullYear()})`).join(', ')}</td>
          </tr>
          <tr>
            <td><strong>Narayana Rashi</strong></td>
            <td>${escapeHtml(narayana.find((x) => x.isCurrent)?.signName || narayana[0]?.signName || '—')}</td>
            <td>${narayana.slice(0, 6).map((x) => `${x.signName} (${x.startDate.getUTCFullYear()}–${x.endDate.getUTCFullYear()})`).join(', ')}</td>
          </tr>
        </tbody>
      </table>
    `;

    const karakaRows = chart.jaiminiKarakas
      .map((k) => `<tr><td><strong>${escapeHtml(k.karaka)}</strong> (${escapeHtml(k.meaning)})</td><td>${escapeHtml(k.planet)}</td><td>${k.degreeInSign.toFixed(2)}°</td></tr>`)
      .join('');

    chunks.push(`
      <section class="chapter">
        <h2>4. ${escapeHtml(TAB_TRANSLATIONS.dashas[lang])}</h2>
        ${explainerBox(
          localizeTerm('runningChapter', lang),
          localizeDashaChapterSummary(chart, report.dashaReport.currentChapterHeadline + ' — ' + report.dashaReport.practicalTakeaway, lang)
        )}
        <div class="card avoid-break">
          <p><strong>Major Chapter:</strong> ${escapeHtml(report.dashaReport.mahadashaParagraph)}</p>
          <p><strong>Sub-Chapter:</strong> ${escapeHtml(report.dashaReport.antardashaParagraph)}</p>
          <p><strong>Fine Focus:</strong> ${escapeHtml(report.dashaReport.pratyantardashaParagraph)}</p>
        </div>

        <div class="card">
          <h3>Vimshottari Mahadasha Timeline (120-Year Cycle)</h3>
          <table><thead><tr><th>Mahadasha Lord</th><th>Start</th><th>End</th><th>Duration</th></tr></thead><tbody>${vimRows}</tbody></table>
        </div>

        <div class="two-col">
          <div class="card">
            <h3>Yogini Dasha (36-Year Cycle)</h3>
            <table><thead><tr><th>Yogini (Planet)</th><th>Start</th><th>End</th><th>Yrs</th></tr></thead><tbody>${yoginiRows}</tbody></table>
          </div>
          <div class="card">
            <h3>Jaimini Chara Rashi Dasha</h3>
            <table><thead><tr><th>Sign</th><th>Start</th><th>End</th><th>Yrs</th></tr></thead><tbody>${charaRows}</tbody></table>
          </div>
        </div>

        <div class="card">
          <h3>Additional Classical Dasha Systems</h3>
          ${extraDashasHtml}
        </div>

        <div class="card">
          <h3>Jaimini 7 Chara Karakas (Soul &amp; Role Significators)</h3>
          <table><thead><tr><th>Karaka</th><th>Planet</th><th>Longitude in Sign</th></tr></thead><tbody>${karakaRows}</tbody></table>
        </div>
      </section>
    `);
  }

  // ── 5. VARSHAPHALA (SOLAR RETURN) ────────────────────────────────────────
  if (activeSet.has('varshaphala')) {
    const birthYear = Number(chart.input.date.split('-')[0] || new Date().getFullYear());
    const targetYear = options.varshaYear ?? Math.max(birthYear, new Date().getFullYear());
    const varsha = computeVarshaphala(chart, targetYear);

    const muddaRows = varsha.muddaDashas
      .map(
        (m) => `
      <tr class="${m.isCurrent ? 'hl-row' : ''}">
        <td><strong>${escapeHtml(m.planet)}</strong>${m.isCurrent ? ' (Current)' : ''}</td>
        <td>${escapeHtml(formatDateDMY(m.startDate))}</td>
        <td>${escapeHtml(formatDateDMY(m.endDate))}</td>
        <td>${m.days.toFixed(1)} days</td>
      </tr>`
      )
      .join('');

    const sahamRows = varsha.sahams
      .map(
        (s) => `
      <tr>
        <td><strong>${escapeHtml(s.name)}</strong> (${escapeHtml(s.sanskrit)})</td>
        <td>${escapeHtml(s.signName)} (${s.degreeInSign.toFixed(2)}°) · House ${s.houseInVarsha}</td>
        <td>${escapeHtml(s.meaning)}</td>
      </tr>`
      )
      .join('');

    chunks.push(`
      <section class="chapter">
        <h2>5. ${escapeHtml(TAB_TRANSLATIONS.varshaphala[lang])} (${varsha.targetYear})</h2>
        ${
          lang === 'en'
            ? explainerBox(
                'What Varshaphala shows',
                'Calculated for the exact minute each year when the Sun returns to your exact birth degree. Muntha acts like your moving yearly spotlight house, and Varshesha is the planet steering that 12-month chapter.'
              )
            : ''
        }
        <div class="two-col">
          <div class="card">
            <h3>${escapeHtml(localizeTerm('varshaphalaTitle', lang))}</h3>
            <p><strong>${escapeHtml(localizeTerm('solarReturn', lang))}:</strong> ${escapeHtml(formatDateDMY(varsha.solarReturnDate))} · ${escapeHtml(varsha.solarReturnTime)}</p>
            <p><strong>Ascendant:</strong> ${escapeHtml(localizeSignName(varsha.varshaChart.ascendant.signIndex, lang))} (${varsha.varshaChart.ascendant.degreeInSign.toFixed(2)}°)</p>
            <p><strong>${escapeHtml(localizeTerm('muntha', lang))}:</strong> ${escapeHtml(localizeSignName(varsha.muntha.signIndex, lang))} · H${varsha.muntha.houseInVarsha} (${escapeHtml(localizePlanetName(varsha.muntha.lord, lang))})</p>
            <p><strong>${escapeHtml(localizeTerm('varshesha', lang))}:</strong> ${escapeHtml(localizePlanetName(varsha.varshesha.planet, lang))}</p>
            <p><strong>${escapeHtml(localizeTerm('summary', lang))}:</strong> ${escapeHtml(localizeVarshaSummary(varsha, lang))}</p>
          </div>
          <div class="svg-card">
            ${renderChartSVGString(varsha.varshaChart, 'D1', chartStyle, `Varsha ${varsha.targetYear}`, lang)}
          </div>
        </div>

        <div class="card">
          <h3>Mudda Dasha (365-Day Sub-Periods)</h3>
          <table><thead><tr><th>Planet</th><th>Start</th><th>End</th><th>Days</th></tr></thead><tbody>${muddaRows}</tbody></table>
        </div>

        <div class="card">
          <h3>Tajika Sahams &amp; Annual Yogas</h3>
          <table><thead><tr><th>Saham</th><th>Position</th><th>Theme</th></tr></thead><tbody>${sahamRows}</tbody></table>
          ${
            varsha.tajikaYogas.length > 0
              ? `<ul>${varsha.tajikaYogas.map((y) => `<li><strong>${escapeHtml(y.name)}</strong> (${y.planets.join('–')}): ${escapeHtml(y.interpretation)}</li>`).join('')}</ul>`
              : '<p class="muted">No close Tajika aspect orbs triggered this solar year.</p>'
          }
        </div>
      </section>
    `);
  }

  // ── 6. STRENGTHS, ASHTAKAVARGA & 16 VARGAS ───────────────────────────────
  if (activeSet.has('strengths')) {
    const shadRows = SEVEN_PLANETS.map((p) => {
      const s = chart.shadbala[p];
      return `
        <tr>
          <td><strong>${escapeHtml(p)}</strong></td>
          <td>${s.sthanaBala.total.toFixed(1)}</td>
          <td>${s.digBala.toFixed(1)}</td>
          <td>${s.kalaBala.total.toFixed(1)}</td>
          <td>${s.cheshtaBala.toFixed(1)}</td>
          <td>${s.naisargikaBala.toFixed(1)}</td>
          <td>${s.drikBala.toFixed(1)}</td>
          <td><strong>${s.totalRupas.toFixed(2)} R</strong> (req ${s.requiredRupas.toFixed(1)})</td>
          <td>${s.isStrong ? 'Strong' : 'Moderate/Low'} (${(s.ratio * 100).toFixed(0)}%)</td>
        </tr>`;
    }).join('');

    const savHeader = Array.from({ length: 12 }, (_, i) => `<th>${escapeHtml(SIGNS[i].name.slice(0, 3))}</th>`).join('');
    const savCells = chart.ashtakavarga.sarva.map((v) => `<td><strong>${v}</strong></td>`).join('');
    const bavRows = SEVEN_PLANETS.map((p) => {
      const cells = chart.ashtakavarga.bhinna[p].map((v) => `<td>${v}</td>`).join('');
      return `<tr><th>${escapeHtml(p)}</th>${cells}<td><strong>${chart.ashtakavarga.bhinna[p].reduce((a, b) => a + b, 0)}</strong></td></tr>`;
    }).join('');

    const vargaRows = VARGA_META.map((vm) => {
      const vc = chart.vargas[vm.id];
      const pCols = ALL_PLANETS.map((p) => `<td>${escapeHtml(SIGNS[vc.planetSigns[p]].name.slice(0, 3))}</td>`).join('');
      return `<tr><td><strong>${escapeHtml(vm.id)}</strong> ${escapeHtml(vm.name)}</td><td>${escapeHtml(SIGNS[vc.ascendantSignIndex].name.slice(0, 3))}</td>${pCols}</tr>`;
    }).join('');

    chunks.push(`
      <section class="chapter">
        <h2>6. ${escapeHtml(TAB_TRANSLATIONS.strengths[lang])}</h2>
        ${explainerBox(
          'What Strength & Points measure',
          'Shadbala scores each planet’s 6-fold muscular power in Rupas (ratio >= 100% means the planet reliably delivers results). Sarvashtakavarga distributes 337 total points across the 12 signs—signs with 28+ points bring supportive transits and abundance.'
        )}
        <div class="card">
          <h3>Shadbala (Six-Fold Strength in Virupas &amp; Rupas)</h3>
          <table>
            <thead><tr><th>Planet</th><th>Sthana</th><th>Dig</th><th>Kala</th><th>Cheshta</th><th>Naisargika</th><th>Drik</th><th>Total Rupas</th><th>Status</th></tr></thead>
            <tbody>${shadRows}</tbody>
          </table>
        </div>

        <div class="card">
          <h3>Ashtakavarga (SAV Total: ${chart.ashtakavarga.sarva.reduce((a, b) => a + b, 0)} Bindus)</h3>
          <table>
            <thead><tr><th>Chart</th>${savHeader}<th>Sum</th></tr></thead>
            <tbody>
              <tr class="hl-row"><th>SAV</th>${savCells}<td><strong>${chart.ashtakavarga.sarva.reduce((a, b) => a + b, 0)}</strong></td></tr>
              ${bavRows}
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3>Shodashvarga (16 Divisional Charts Matrix)</h3>
          <table>
            <thead><tr><th>Division</th><th>Asc</th>${ALL_PLANETS.map((p) => `<th>${escapeHtml(PLANET_META[p].abbr)}</th>`).join('')}</tr></thead>
            <tbody>${vargaRows}</tbody>
          </table>
        </div>
      </section>
    `);
  }

  // ── 7. YOGAS & DOSHAS ────────────────────────────────────────────────────
  if (activeSet.has('yogas')) {
    const yogaCards =
      chart.yogas.length > 0
        ? chart.yogas
            .map(
              (y) => `
          <div class="card avoid-break">
            <div class="card-head">
              <strong>${escapeHtml(y.name)}</strong> <span class="muted">(${escapeHtml(y.sanskritName)})</span>
              <span class="badge">${escapeHtml(y.category)} · ${escapeHtml(y.polarity)} · ${escapeHtml(y.strength)}</span>
            </div>
            <p>${escapeHtml(y.interpretation)}</p>
            <div class="muted">Basis: ${escapeHtml(y.classicalRule)}${y.cancellationNote ? ` · Cancellation: ${escapeHtml(y.cancellationNote)}` : ''}</div>
          </div>`
            )
            .join('')
        : '<p class="muted">No major classical Yoga signatures triggered in this chart.</p>';

    chunks.push(`
      <section class="chapter">
        <h2>7. ${escapeHtml(TAB_TRANSLATIONS.yogas[lang])} (${chart.yogas.length})</h2>
        ${explainerBox(
          'How Yogas & Doshas work',
          'Yogas are special planetary combinations (like Raja Yoga for leadership or Dhana Yoga for wealth). Doshas highlight areas asking for conscious care—always check cancellation notes (Bhanga) before worrying!'
        )}
        ${yogaCards}
      </section>
    `);
  }

  // ── 8. KP SYSTEM & JAIMINI SUTRAS ────────────────────────────────────────
  if (activeSet.has('kp_jaimini')) {
    const kp = computeKPAnalysis(chart, options.kpHoraryNum);
    const jaimini = computeJaiminiAnalysis(chart);

    const cuspRows = kp.cusps
      .map(
        (c) => `
      <tr>
        <td><strong>Cusp ${c.house}</strong></td>
        <td>${escapeHtml(c.signName)} (${c.degreeInSign.toFixed(2)}°)</td>
        <td>${escapeHtml(c.nakshatraName)}</td>
        <td>${escapeHtml(c.signLord)} / ${escapeHtml(c.starLord)} / <strong>${escapeHtml(c.subLord)}</strong></td>
      </tr>`
      )
      .join('');

    const eventRows = kp.eventAssessments
      .map(
        (e) => `
      <tr>
        <td><strong>${escapeHtml(e.topic)}</strong> (Cusp ${e.primaryCusp}, Sub: ${escapeHtml(e.cuspSubLord)})</td>
        <td><strong>${escapeHtml(e.verdict)}</strong> (Signifies H${e.subLordSignifies.join(', ')})</td>
        <td>${escapeHtml(e.explanation)}</td>
      </tr>`
      )
      .join('');

    const arudhaRows = jaimini.arudhaPadas
      .map(
        (a) => `
      <tr>
        <td><strong>${escapeHtml(a.code)}</strong> — ${escapeHtml(a.name)}</td>
        <td>${escapeHtml(a.signName)} (H${a.houseFromLagna} from Lagna)</td>
        <td>${a.occupants.length > 0 ? escapeHtml(a.occupants.join(', ')) : 'Unoccupied'}</td>
      </tr>`
      )
      .join('');

    chunks.push(`
      <section class="chapter">
        <h2>8. ${escapeHtml(TAB_TRANSLATIONS.kp_jaimini[lang])}</h2>
        ${explainerBox(
          'Why KP & Jaimini are loved for timing',
          'KP divides each zodiac sign down to the Star Lord and Sub-Lord using Placidus houses—if the Sub-Lord of a house connects to supportive houses, the event is promised. Jaimini uses Arudha Padas to show how the outer world perceives your wealth, career, and relationships.'
        )}
        <div class="card">
          <h3>KP Ruling Planets &amp; Placidus Bhava Cusps</h3>
          <p><strong>Ruling Planets:</strong> ${escapeHtml(kp.rulingPlanets.uniqueStrongRPs.join(', '))} (Day Lord: ${escapeHtml(kp.rulingPlanets.dayLord)}, Lagna Sub: ${escapeHtml(kp.rulingPlanets.lagnaSubLord)}, Moon Sub: ${escapeHtml(kp.rulingPlanets.moonSubLord)})</p>
          <table><thead><tr><th>Cusp</th><th>Sign &amp; Deg</th><th>Nakshatra</th><th>Sign / Star / Sub Lord</th></tr></thead><tbody>${cuspRows}</tbody></table>
        </div>

        <div class="card">
          <h3>KP Event Promises (Sub-Lord Verdicts)</h3>
          <table><thead><tr><th>Life Topic</th><th>Verdict</th><th>Explanation</th></tr></thead><tbody>${eventRows}</tbody></table>
        </div>

        <div class="card">
          <h3>Jaimini Ishta Devata, Palana Devata &amp; 12 Arudha Padas</h3>
          <p><strong>Karakamsha:</strong> ${escapeHtml(jaimini.ishtaDevata.karakamshaSign)} · <strong>12th from AK:</strong> ${escapeHtml(jaimini.ishtaDevata.twelfthFromKarakamsha)} → ${escapeHtml(jaimini.ishtaDevata.devataGuidance)}</p>
          <p><strong>Palana Devata (Career Sustenance):</strong> ${escapeHtml(jaimini.palanaDevata.sixthFromAmatyakaraka)} → ${escapeHtml(jaimini.palanaDevata.guidance)}</p>
          <table><thead><tr><th>Pada</th><th>Sign &amp; House</th><th>Occupants</th></tr></thead><tbody>${arudhaRows}</tbody></table>
        </div>
      </section>
    `);
  }

  // ── 9. NADI & KERALEEYA PRASHNA ──────────────────────────────────────────
  if (activeSet.has('nadi_prashna')) {
    const birthYear = Number(chart.input.date.split('-')[0] || new Date().getFullYear());
    const age = options.bcpAge ?? Math.max(1, Math.min(120, new Date().getFullYear() - birthYear + 1));
    const nadi = computeNadiAnalysis(chart, age);
    const kavadi: [number, number, number] = options.kavadiStacks ?? [4, 6, 3];
    const prashna = computeAshtamangalaPrashna(chart, { kavadiStacks: kavadi });

    const trineRows = nadi.trineGroups
      .map(
        (tg) => `
      <tr>
        <td><strong>${escapeHtml(tg.direction)}</strong></td>
        <td>${tg.planetsOrderedByDegree.map((p) => `${escapeHtml(p.planet)} (${escapeHtml(p.signName)} ${p.degreeInSign.toFixed(1)}°)`).join(' → ') || 'Empty'}</td>
        <td>${escapeHtml(tg.synthesis)}</td>
      </tr>`
      )
      .join('');

    const amsaRows = nadi.nadiAmsas
      .map(
        (a) => `
      <tr>
        <td><strong>${escapeHtml(a.point)}</strong></td>
        <td>${escapeHtml(a.signName)} ${a.degreeInSign.toFixed(2)}°</td>
        <td>Amsa #${a.amsaNumber}: <strong>${escapeHtml(a.amsaName)}</strong> (${escapeHtml(a.elementalQuality)})</td>
      </tr>`
      )
      .join('');

    chunks.push(`
      <section class="chapter">
        <h2>9. ${escapeHtml(TAB_TRANSLATIONS.nadi_prashna[lang])}</h2>
        ${explainerBox(
          'Nadi & Prashna explained',
          'Bhrigu Nandi Nadi reads planets along 1-5-9 directional trines (Jupiter = self, Saturn = career), BCP maps each year of age cleanly onto houses 1–12 in repeating 12-year cycles, and Keraleeya Ashtamangala uses 3 cowrie stacks + classical Sphutas to weigh outcomes.'
        )}
        <div class="card">
          <h3>BNN Directional Trines &amp; Links</h3>
          <p><strong>Jeeva (Self) Sequence:</strong> ${escapeHtml(nadi.jeevaSequence)}</p>
          <p><strong>Karma (Work) Sequence:</strong> ${escapeHtml(nadi.karmaSequence)}</p>
          <table><thead><tr><th>Direction</th><th>Planetary Chain</th><th>Synthesis</th></tr></thead><tbody>${trineRows}</tbody></table>
        </div>

        <div class="two-col">
          <div class="card">
            <h3>150 Nadi Amsas &amp; Bhrigu Chakra Paddhati (Age ${nadi.currentBCP.age})</h3>
            <p><strong>BCP Active House:</strong> House ${nadi.currentBCP.house} (${escapeHtml(nadi.currentBCP.signName)}, Lord ${escapeHtml(nadi.currentBCP.lord)} in H${nadi.currentBCP.lordHouse}) — ${escapeHtml(nadi.currentBCP.theme)}</p>
            <table><thead><tr><th>Point</th><th>Pos</th><th>Nadi Amsa</th></tr></thead><tbody>${amsaRows}</tbody></table>
          </div>
          <div class="card">
            <h3>Ashtamangala Prashna (Kavadi: ${kavadi.join(' · ')})</h3>
            <p><strong>Outcome (Karya Siddhi):</strong> ${prashna.karyaSiddhi.score}/100 — <strong>${escapeHtml(prashna.karyaSiddhi.verdict)}</strong></p>
            <p><strong>Category:</strong> ${escapeHtml(prashna.ashtamangalaCategory)} (Sum ${prashna.ashtamangalaSum})</p>
            <p><strong>Mooka Prashna:</strong> ${escapeHtml(prashna.mookaPrashnaInference)}</p>
            <ul>${prashna.sphutas.map((s) => `<li><strong>${escapeHtml(s.name)}:</strong> ${escapeHtml(s.signName)} (${s.degreeInSign.toFixed(1)}°) — ${escapeHtml(s.meaning)}</li>`).join('')}</ul>
          </div>
        </div>
      </section>
    `);
  }

  // ── 10. PANCHANG, MUHURTA, CALENDAR & ECLIPSES ───────────────────────────
  if (activeSet.has('gochar')) {
    const now = new Date();
    const transitChart = buildKundaliChart({
      ...chart.input,
      date: now.toISOString().slice(0, 10),
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`,
    });
    const transits = analyzeTransits(chart, transitChart);
    const ext = computeExtendedPanchang(chart, now);
    const muhurtas = findShubhaMuhurtas(chart, 'business', now, 30).slice(0, 6);
    const cal = computeHinduCalendar(chart, now, 30).filter((e) => e.observances.length > 0 || e.highlightType !== 'Regular').slice(0, 10);
    const eclipses = computeUpcomingEclipses(chart, now).slice(0, 6);

    const transitRows = transits
      .map(
        (t) => `
      <tr>
        <td><strong>${escapeHtml(t.planet)}</strong></td>
        <td>${escapeHtml(t.transitSign)} (${t.transitDegree.toFixed(1)}°)</td>
        <td>Moon H${t.houseFromMoon} · Lagna H${t.houseFromLagna} (${t.isFavorableFromMoon ? 'Favorable' : 'Neutral/Care'}${t.vedhaBlockedBy ? `, Vedha by ${t.vedhaBlockedBy}` : ''})</td>
        <td>SAV ${t.savBindusInSign} — ${escapeHtml(t.interpretation)}</td>
      </tr>`
      )
      .join('');

    const chogRows = ext.choghadiyas
      .filter((c) => c.period === 'Day')
      .map((c) => `<tr><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.quality)}</td><td>${escapeHtml(c.startTime)} – ${escapeHtml(c.endTime)}</td></tr>`)
      .join('');

    const calRows = cal
      .map((e) => `<tr><td>${escapeHtml(formatDateDMY(e.date))}</td><td>${escapeHtml(e.paksha)} ${escapeHtml(e.tithiName)} (${e.moonIlluminationPct}%)</td><td>${escapeHtml(e.observances.join(', ') || e.highlightType)}</td></tr>`)
      .join('');

    const eclRows = eclipses
      .map((e) => `<tr><td>${escapeHtml(formatDateDMY(e.peakDate))}</td><td>${escapeHtml(e.kind)} (${escapeHtml(e.classification)})</td><td>${escapeHtml(e.signName)} · H${e.natalHouse}</td><td>${escapeHtml(e.interpretation)}</td></tr>`)
      .join('');

    chunks.push(`
      <section class="chapter">
        <h2>10. ${escapeHtml(TAB_TRANSLATIONS.gochar[lang])}</h2>
        ${explainerBox(
          'Daily Timing & Transit Guide',
          'Gochar tracks where today’s planets sit relative to your Moon and Lagna (plus Sade Sati check), while Drik Panchang, Choghadiya, Shubha Muhurtas, Hindu Vrata dates, and Eclipses help plan important days cleanly.'
        )}
        <div class="card">
          <h3>Today's Drik Panchang &amp; Sade Sati Status</h3>
          <p><strong>Masa / Samvat:</strong> ${escapeHtml(ext.hinduMasa)} · Vikram ${ext.vikramSamvat} · Shaka ${ext.shakaSamvat} | <strong>Ritu / Ayana:</strong> ${escapeHtml(ext.ritu)} · ${escapeHtml(ext.ayana)} | <strong>Disha Shool:</strong> ${escapeHtml(ext.dishaShool)}</p>
          <p><strong>End Times:</strong> Tithi ends ${escapeHtml(ext.tithiEndsAt)} · Nakshatra ends ${escapeHtml(ext.nakshatraEndsAt)} · Yoga ends ${escapeHtml(ext.yogaEndsAt)} · Karana ends ${escapeHtml(ext.karanaEndsAt)}</p>
          <p><strong>Saturn Sade Sati / Panoti:</strong> ${escapeHtml(chart.sadeSati.phase)} (${escapeHtml(chart.sadeSati.saturnTransitSign)}) — ${escapeHtml(chart.sadeSati.interpretation)}</p>
        </div>

        <div class="card">
          <h3>Live Gochar (Planetary Transits Over Natal Chart)</h3>
          <table><thead><tr><th>Planet</th><th>Transit Sign</th><th>House &amp; Gochar Check</th><th>Meaning</th></tr></thead><tbody>${transitRows}</tbody></table>
        </div>

        <div class="two-col">
          <div class="card">
            <h3>Daytime Choghadiya Windows</h3>
            <table><thead><tr><th>Slot</th><th>Quality</th><th>Time</th></tr></thead><tbody>${chogRows}</tbody></table>
          </div>
          <div class="card">
            <h3>Top Auspicious Muhurtas (Next 30 Days)</h3>
            <table><thead><tr><th>Date</th><th>Nakshatra / Tara</th><th>Score</th></tr></thead><tbody>${muhurtas.map((m) => `<tr><td>${escapeHtml(formatDateDMY(m.date))} (${escapeHtml(m.weekday)})</td><td>${escapeHtml(m.nakshatra)} · ${escapeHtml(m.taraBala)}</td><td>${m.score}/100 (${escapeHtml(m.bestWindow)})</td></tr>`).join('')}</tbody></table>
          </div>
        </div>

        <div class="two-col">
          <div class="card">
            <h3>30-Day Hindu Vrata &amp; Moon Calendar</h3>
            <table><thead><tr><th>Date</th><th>Tithi</th><th>Observances</th></tr></thead><tbody>${calRows}</tbody></table>
          </div>
          <div class="card">
            <h3>Upcoming Solar &amp; Lunar Eclipses</h3>
            <table><thead><tr><th>Date</th><th>Type</th><th>House</th><th>Personal Impact</th></tr></thead><tbody>${eclRows}</tbody></table>
          </div>
        </div>
      </section>
    `);
  }

  // ── 11. KUNDALI MILAN & SYNASTRY ─────────────────────────────────────────
  if (activeSet.has('milan')) {
    if (options.partnerChart) {
      const p2 = options.partnerChart;
      const milan = computeKundaliMilan(chart, p2);
      const synastry = computeSynastryTimeline(chart, p2);

      const kootaRows = milan.kootas
        .map(
          (k) => `
        <tr>
          <td><strong>${escapeHtml(k.name)}</strong> (${escapeHtml(k.sanskrit)})</td>
          <td>${escapeHtml(k.person1Value)} / ${escapeHtml(k.person2Value)}</td>
          <td><strong>${k.points} / ${k.maxPoints}</strong> (${escapeHtml(k.status)})</td>
          <td>${escapeHtml(k.note)}</td>
        </tr>`
        )
        .join('');

      const synRows = synastry
        .slice(0, 8)
        .map(
          (s) => `
        <tr>
          <td><strong>${s.year}</strong></td>
          <td>${escapeHtml(s.p1Chapter)} &amp; ${escapeHtml(s.p2Chapter)}</td>
          <td>${s.synergyScore}/100 (${escapeHtml(s.phaseLabel)})</td>
          <td>${escapeHtml(s.summary)}</td>
        </tr>`
        )
        .join('');

      chunks.push(`
        <section class="chapter">
          <h2>11. ${escapeHtml(TAB_TRANSLATIONS.milan[lang])}: ${escapeHtml(chart.input.name)} &amp; ${escapeHtml(p2.input.name)}</h2>
          <div class="card avoid-break">
            <div class="card-head"><strong>${escapeHtml(localizeTerm('totalScore', lang))}: ${milan.totalPoints} / 36</strong> <span class="badge">${escapeHtml(localizeVerdict(milan.verdict, lang))}</span></div>
            <p>${escapeHtml(localizeMilanSummary(milan, chart.input.name, p2.input.name, lang))}</p>
            <p><strong>${escapeHtml(localizeTerm('manglikCheck', lang))}:</strong> ${escapeHtml(milan.manglikCheck.note)} | <strong>Papa Samya:</strong> ${escapeHtml(milan.papaSamya.note)} | <strong>${escapeHtml(localizeTerm('dashakoota', lang))}:</strong> ${milan.dashakoota.score}/${milan.dashakoota.maxScore}</p>
          </div>
          <div class="svg-pair">
            <div class="svg-card">${renderChartSVGString(chart, 'D1', chartStyle, `${chart.input.name} (D-1)`, lang)}</div>
            <div class="svg-card">${renderChartSVGString(p2, 'D1', chartStyle, `${p2.input.name} (D-1)`, lang)}</div>
          </div>
          <div class="card">
            <h3>Ashtakoota Guna Milan (36-Point Matrix)</h3>
            <table><thead><tr><th>Koota</th><th>Values</th><th>Score</th><th>Note</th></tr></thead><tbody>${kootaRows}</tbody></table>
          </div>
          <div class="card">
            <h3>Multi-Year Relationship Synastry Timeline</h3>
            <table><thead><tr><th>Year</th><th>Active Chapters</th><th>Synergy</th><th>Outlook</th></tr></thead><tbody>${synRows}</tbody></table>
          </div>
        </section>
      `);
    } else {
      chunks.push(`
        <section class="chapter">
          <h2>11. ${escapeHtml(TAB_TRANSLATIONS.milan[lang])}</h2>
          <div class="card">
            <p>To include the full 36-point Ashtakoota comparison and 16-year Synastry timeline, select a Partner chart inside the <strong>Kundali Milan tab</strong> or in the <strong>PDF Export dialog</strong> before generating the PDF.</p>
          </div>
        </section>
      `);
    }
  }

  // ── 12. VASTU SHASTRA & ASTRO-CARTOGRAPHY ────────────────────────────────
  if (activeSet.has('vastu_geo')) {
    const vastu = computeVastuReport(chart);
    const cities = computeAstroCartography(chart).slice(0, 12);

    const dirRows = vastu.directions
      .map(
        (d) => `
      <tr>
        <td><strong>${escapeHtml(d.direction)}</strong> (${escapeHtml(d.ruler)} · ${escapeHtml(d.deity)})</td>
        <td>${escapeHtml(d.personalAffinity)}</td>
        <td>${escapeHtml(d.idealRoomUse)}</td>
        <td>${escapeHtml(d.personalTip)}</td>
      </tr>`
      )
      .join('');

    const cityRows = cities
      .map(
        (c) => `
      <tr>
        <td><strong>${escapeHtml(c.city)}</strong>, ${escapeHtml(c.country)}</td>
        <td>${escapeHtml(c.relocatedLagna)}</td>
        <td><strong>${c.overallScore}/100</strong> (Career ${c.careerScore}, Wealth ${c.wealthScore}, Harmony ${c.harmonyScore})</td>
        <td>${escapeHtml(c.verdict)}</td>
      </tr>`
      )
      .join('');

    chunks.push(`
      <section class="chapter">
        <h2>12. ${escapeHtml(TAB_TRANSLATIONS.vastu_geo[lang])}</h2>
        ${explainerBox(
          'Space & Relocation Alignment',
          'Vastu tailors the 8 classical directions to the dignity of each directional planet in your birth chart. Astro-Cartography recalculates where your planets land on the 1st/4th/7th/10th angles across major global cities.'
        )}
        <div class="card">
          <h3>Your Key Vastu Alignments</h3>
          <p><strong>Best Home Facing:</strong> ${escapeHtml(vastu.bestFacingDirection)} | <strong>Best Work Desk Facing:</strong> ${escapeHtml(vastu.bestWorkDeskFacing)} | <strong>Best Sleeping Head Direction:</strong> ${escapeHtml(vastu.bestSleepingHeadDirection)}</p>
          <table><thead><tr><th>Direction</th><th>Personal Affinity</th><th>Ideal Room</th><th>Personal Tip</th></tr></thead><tbody>${dirRows}</tbody></table>
        </div>
        <div class="card">
          <h3>Top Relocation Cities (Astro-Cartography)</h3>
          <table><thead><tr><th>City</th><th>Relocated Lagna</th><th>Scores</th><th>Guidance</th></tr></thead><tbody>${cityRows}</tbody></table>
        </div>
      </section>
    `);
  }

  // ── 13. NUMEROLOGY & LAL KITAB ───────────────────────────────────────────
  if (activeSet.has('tools')) {
    const num = computeVedicNumerology(chart.input.name, chart.input.date);
    const lk = computeLalKitab(chart);

    const loShuHtml = `
      <table class="loshu-grid">
        <tbody>
          ${num.loShuGrid
            .map(
              (row) =>
                `<tr>${row
                  .map((digit) => {
                    const cnt = num.loShuCounts[digit] || 0;
                    return `<td class="${cnt > 0 ? 'loshu-hit' : 'loshu-miss'}">${cnt > 0 ? String(digit).repeat(cnt) : `<span class="muted">(${digit})</span>`}</td>`;
                  })
                  .join('')}</tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;

    chunks.push(`
      <section class="chapter">
        <h2>13. ${escapeHtml(TAB_TRANSLATIONS.tools[lang])}</h2>
        ${explainerBox(
          'Numbers & Karmic Remedies',
          'Mulank (Psychic #) comes from your birth day, Bhagyank (Destiny #) from your full date of birth, Name # maps your Chaldean name vibration, the 3x3 Lo Shu grid reveals missing vs amplified planes, and Lal Kitab inspects Pakka Ghar & ancestral Rins (debts).'
        )}
        <div class="two-col">
          <div class="card">
            <h3>Vedic Numerology Profile</h3>
            <p><strong>Mulank (Birth Day #):</strong> ${num.mulank} (${escapeHtml(num.mulankPlanet)})</p>
            <p><strong>Bhagyank (Destiny #):</strong> ${num.bhagyank} (${escapeHtml(num.bhagyankPlanet)})</p>
            <p><strong>Chaldean Name #:</strong> ${num.nameNumber} (${escapeHtml(num.namePlanet)})</p>
            <p><strong>Missing Digits:</strong> ${num.missingNumbers.length > 0 ? num.missingNumbers.join(', ') : 'None'} | <strong>Repeated:</strong> ${num.repeatedNumbers.length > 0 ? num.repeatedNumbers.join(', ') : 'Balanced'}</p>
            <p>${escapeHtml(num.harmonySummary)}</p>
          </div>
          <div class="card">
            <h3>Lo Shu 3x3 Magic Square</h3>
            ${loShuHtml}
          </div>
        </div>

        <div class="card">
          <h3>Lal Kitab Pakka Ghar, Rins (Karmic Debts) &amp; Upayas</h3>
          ${lk.pakkaGharMatches.length > 0 ? `<p><strong>Planets in Pakka Ghar:</strong> ${lk.pakkaGharMatches.map((m) => `${escapeHtml(m.planet)} in H${m.house}`).join(', ')}</p>` : ''}
          ${lk.sleepingPlanets.length > 0 ? `<p><strong>Sleeping Planets:</strong> ${escapeHtml(lk.sleepingPlanets.join(', '))}</p>` : ''}
          <ul>${lk.rins.map((r) => `<li><strong>${escapeHtml(r.name)} (${r.triggered ? 'Active' : 'Clear'}):</strong> ${escapeHtml(r.reason)} — <em>Remedy:</em> ${escapeHtml(r.remedy)}</li>`).join('')}</ul>
          <ul>${lk.remedies.map((rem) => `<li>${escapeHtml(rem)}</li>`).join('')}</ul>
        </div>
      </section>
    `);
  }

  // ── 14. FULL YEAR PREDICTIONS (CLICKASTRO / GANESHASPEAKS TEMPLATE) ───────
  if (activeSet.has('yearly')) {
    const birthYear = Number(chart.input.date.split('-')[0] || new Date().getFullYear());
    const targetYear = options.yearlyYear ?? options.varshaYear ?? Math.max(birthYear, new Date().getFullYear());
    const yr = computeFullYearPredictions(chart, targetYear);

    chunks.push(`
      <section class="chapter">
        <h2>14. ${escapeHtml(TAB_TRANSLATIONS.yearly[lang])} (${yr.targetYear})</h2>
        <div class="card avoid-break">
          <div class="card-head"><strong>${yr.targetYear} Annual Alignment: ${yr.overallScore} / 100</strong> <span class="badge">${escapeHtml(yr.overallVerdict)}</span></div>
          <p>${escapeHtml(yr.executiveSummary)}</p>
          <p><strong>Peak Months:</strong> ${escapeHtml(yr.peakMonths.join(', '))} &nbsp;|&nbsp; <strong>Mindful Months:</strong> ${escapeHtml(yr.cautionMonths.join(', '))}</p>
        </div>

        <div class="card">
          <h3>Life Categories Forecast (Career, Finance, Love, Health &amp; Learning)</h3>
          <table>
            <thead><tr><th>Category</th><th>Rating</th><th>Annual Forecast</th></tr></thead>
            <tbody>
              ${yr.categories.map((c) => `<tr><td><strong>${escapeHtml(c.title)}</strong></td><td>${c.score}/100 (${escapeHtml(c.verdict)})</td><td>${escapeHtml(c.detailedReading)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3>Major Slow-Planet Transits in ${yr.targetYear}</h3>
          <table>
            <thead><tr><th>Planet</th><th>Transit Sign &amp; House</th><th>Effect</th></tr></thead>
            <tbody>
              ${yr.majorTransits.map((mt) => `<tr><td><strong>${escapeHtml(mt.planet)}</strong></td><td>${mt.spans.map((s) => `${escapeHtml(s.signName)} H${s.houseFromLagna} (Moon H${s.houseFromMoon})`).join(', ')}</td><td>${escapeHtml(mt.reading)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3>Month-by-Month Horoscope (Jan – Dec ${yr.targetYear})</h3>
          <table>
            <thead><tr><th>Month</th><th>Score &amp; Dasha</th><th>Focus &amp; Summary</th></tr></thead>
            <tbody>
              ${yr.months.map((m) => `<tr><td><strong>${escapeHtml(m.monthName)}</strong></td><td>${m.score}/100 (${escapeHtml(m.rating)})<div class="muted">${escapeHtml(m.activeMD)}/${escapeHtml(m.activeAD)}</div></td><td><strong>${escapeHtml(m.focusArea)}:</strong> ${escapeHtml(m.summary)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `);
  }

  const selectedLabels = PDF_SECTIONS.filter((s) => activeSet.has(s.id)).map((s) => TAB_TRANSLATIONS[s.id][lang]);
  const subtitleScope =
    selectedLabels.length === PDF_SECTIONS.length
      ? localizeTerm('allOptionsPdf', lang)
      : selectedLabels.join(' · ');

  const activeMD = chart.vimshottariDashas.find((d) => d.isCurrent);
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(BRAND_TITLES[lang])} — ${escapeHtml(chart.input.name)}</title>
  <style>
    @page { size: A4; margin: 13mm; }
    * { box-sizing: border-box; }
    body {
      font-family: Georgia, "Times New Roman", "Noto Sans", system-ui, sans-serif;
      color: #1e293b;
      background: #ffffff;
      margin: 0;
      padding: 20px 26px;
      line-height: 1.5;
      font-size: 10.2pt;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      margin-bottom: 18px;
      background: #fef9c3;
      border: 1px solid #d97706;
      border-radius: 8px;
      font-family: system-ui, sans-serif;
      font-size: 13px;
    }
    .toolbar button {
      background: #0f172a;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 7px 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .header {
      border-bottom: 2px solid #b45309;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }
    .brand {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #b45309;
      font-weight: 700;
    }
    h1 { font-size: 22pt; margin: 4px 0 6px; color: #0f172a; }
    h2 {
      font-size: 14pt;
      color: #92400e;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
      margin-top: 22px;
      margin-bottom: 10px;
      page-break-after: avoid;
    }
    h3 { font-size: 11pt; color: #0f172a; margin: 0 0 8px; }
    .chapter { margin-bottom: 22px; }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px 12px;
      background: #f8fafc;
      padding: 10px 12px;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      font-size: 9pt;
    }
    .explain-box {
      background: #fffbeb;
      border-left: 3px solid #d97706;
      padding: 7px 10px;
      font-size: 9.2pt;
      color: #451a03;
      margin-bottom: 10px;
      border-radius: 0 6px 6px 0;
    }
    .card {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 12px;
      margin-bottom: 10px;
      background: #ffffff;
    }
    .avoid-break { page-break-inside: avoid; break-inside: avoid; }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }
    .badge {
      background: #e0f2fe;
      color: #0369a1;
      font-size: 8.5pt;
      padding: 2px 7px;
      border-radius: 10px;
      font-weight: 600;
      white-space: nowrap;
    }
    .muted { color: #64748b; font-size: 8.8pt; }
    p { margin: 4px 0; }
    ul { margin: 4px 0 4px 18px; padding: 0; }
    li { margin-bottom: 3px; }
    .svg-pair {
      display: flex;
      justify-content: space-around;
      gap: 14px;
      margin: 10px 0 14px;
      page-break-inside: avoid;
    }
    .svg-card { text-align: center; }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      align-items: start;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 4px 0;
      font-size: 8.8pt;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 4px 6px;
      text-align: left;
      vertical-align: top;
    }
    th { background: #f1f5f9; font-weight: 700; color: #0f172a; }
    tr.hl-row td { background: #fef3c7; }
    .loshu-grid td {
      width: 58px;
      height: 52px;
      text-align: center;
      vertical-align: middle;
      font-size: 13pt;
      font-weight: 700;
    }
    .loshu-hit { background: #fffbeb; color: #92400e; }
    .loshu-miss { background: #f8fafc; }
    .footer {
      margin-top: 24px;
      border-top: 1px solid #cbd5e1;
      padding-top: 8px;
      font-size: 8.5pt;
      color: #64748b;
      text-align: center;
    }
    @media print {
      body { padding: 0; }
      .toolbar { display: none !important; }
      .chapter { page-break-before: auto; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>PDF Ready:</strong> Click "Save as PDF / Print" and choose <em>Save as PDF</em> as your printer destination.</span>
    <button type="button" onclick="window.print()">Save as PDF / Print</button>
  </div>

  <div class="header">
    <div class="brand">${escapeHtml(BRAND_TITLES[lang])} · ${escapeHtml(subtitleScope)}</div>
    <h1>${escapeHtml(chart.input.name)}</h1>
    <div class="meta-grid">
      <div><strong>Date &amp; Time:</strong> ${escapeHtml(formatDateDMY(chart.input.date))} · ${escapeHtml(chart.input.time)}</div>
      <div><strong>Place:</strong> ${escapeHtml(chart.input.placeName)} (${chart.input.latitude.toFixed(3)}°, ${chart.input.longitude.toFixed(3)}°)</div>
      <div><strong>Ayanamsha:</strong> ${escapeHtml(chart.ayanamshaName)} (${chart.ayanamshaValue.toFixed(4)}°)</div>
      <div><strong>${escapeHtml(localizeTerm('risingSign', lang))}:</strong> ${escapeHtml(localizeSignName(chart.ascendant.signIndex, lang))} (${chart.ascendant.degreeInSign.toFixed(2)}°)</div>
      <div><strong>${escapeHtml(localizeTerm('moonAndStar', lang))}:</strong> ${escapeHtml(localizeSignName(chart.planets.Moon.signIndex, lang))} · ${escapeHtml(localizeNakshatraName(chart.planets.Moon.nakshatraIndex, lang))} (P${chart.planets.Moon.nakshatraPada})</div>
      <div><strong>${escapeHtml(localizeTerm('runningChapter', lang))}:</strong> ${activeMD ? escapeHtml(localizePlanetName(activeMD.planet, lang)) : '—'}</div>
    </div>
  </div>

  ${chunks.join('\n')}

  <div class="footer">
    Generated locally by Jyotish Siddhanta Vedic Astrology · Astronomical ephemeris powered by NASA/JPL DE-class VSOP87 calculations.
  </div>
</body>
</html>`;
}

function triggerFileDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function buildChartTokenMap(chart: KundaliChart, varga: VargaId = 'D1'): Map<number, string[]> {
  const vChart = chart.vargas[varga];
  const tokensBySign = new Map<number, string[]>();
  for (let i = 0; i < 12; i++) tokensBySign.set(i, []);
  for (const pid of ALL_PLANETS) {
    const signIdx = vChart.planetSigns[pid];
    const p = chart.planets[pid];
    const degVal =
      varga === 'D1'
        ? Math.floor(p.degreeInSign)
        : Math.floor((norm360(p.siderealLongitude) * Number(varga.slice(1))) % 30);
    const marks = [
      p.isRetrograde && pid !== 'Rahu' && pid !== 'Ketu' ? 'R' : '',
      p.isCombust ? 'C' : '',
      varga === 'D1' && p.dignity === 'Exalted' ? '^' : '',
      varga === 'D1' && p.dignity === 'Debilitated' ? 'v' : '',
    ].join('');
    tokensBySign.get(signIdx)!.push(`${p.abbr}${marks} ${String(degVal).padStart(2, '0')}`);
  }
  return tokensBySign;
}

/**
 * Generates a compact, spec-compliant PDF 1.4 binary document covering all selected options
 * (or all 13 sections by default). Guarantees valid xref table, trailer, and %%EOF.
 */
export function generateKundaliPDFBytes(
  chart: KundaliChart,
  options: PDFExportOptions = {}
): Uint8Array {
  const allSectionIds = PDF_SECTIONS.map((s) => s.id);
  const activeSet = new Set<PDFSectionId>(
    options.sections === undefined || options.sections === 'all'
      ? allSectionIds
      : options.sections.length > 0
      ? options.sections
      : ['overview']
  );

  const chartStyle = options.chartStyle ?? 'north';
  const lang = options.lang ?? 'en';
  const activeMD = chart.vimshottariDashas.find((d) => d.isCurrent);
  const doc = new PdfDocumentBuilder(
    `Jyotish Siddhanta - ${chart.input.name} Horoscope Report`,
    `Jyotish Siddhanta | ${chart.input.name} | ${formatDateDMY(chart.input.date)}`
  );

  const scopeLabel =
    activeSet.size === PDF_SECTIONS.length
      ? 'Complete All-Options Vedic Astrology Master Report (13 Chapters)'
      : PDF_SECTIONS.filter((s) => activeSet.has(s.id))
          .map((s) => s.label)
          .join(' | ');

  doc.addDocumentHeader(chart.input.name, scopeLabel, [
    ['Birth Date & Time', `${formatDateDMY(chart.input.date)} at ${chart.input.time}`],
    ['Birth Place', `${chart.input.placeName} (${chart.input.latitude.toFixed(3)}, ${chart.input.longitude.toFixed(3)})`],
    ['Ascendant (Lagna)', `${chart.ascendant.signName} (${chart.ascendant.degreeInSign.toFixed(2)} deg)`],
    ['Moon & Nakshatra', `${chart.planets.Moon.signName} | ${chart.planets.Moon.nakshatraName} P${chart.planets.Moon.nakshatraPada}`],
    ['Ayanamsha', `${chart.ayanamshaName} (${chart.ayanamshaValue.toFixed(4)} deg)`],
    ['Current Mahadasha', activeMD ? `${activeMD.planet} (${fmtDate(activeMD.startDate)} - ${fmtDate(activeMD.endDate)})` : '-'],
  ]);

  if (lang !== 'en') {
    const lName = LANGUAGES.find((l) => l.code === lang)?.label || lang;
    doc.addCallout(
      `Language Note (${lName})`,
      'Direct .pdf download uses standard PDF Type1 fonts in clear English & Sanskrit terms so all PDF parsers extract charts cleanly. Use "Print View (Native Script)" in the modal for Devanagari/Indic script printing.'
    );
  }

  const avakhada = computeAvakhadaChakra(chart);
  const report = buildCommercialHoroscopeReport(chart);
  const fullReading = synthesizeChartReading(chart);

  // 1. OVERVIEW
  if (activeSet.has('overview')) {
    doc.addChapterHeading('1. Janma Kundali & Birth Chart');
    doc.addChartPair(
      {
        title: `D-1 Rashi (${chart.ascendant.signName} Lagna)`,
        ascSignIndex: chart.vargas.D1.ascendantSignIndex,
        tokensBySign: buildChartTokenMap(chart, 'D1'),
      },
      {
        title: `D-9 Navamsha (${SIGNS[chart.vargas.D9.ascendantSignIndex].name})`,
        ascSignIndex: chart.vargas.D9.ascendantSignIndex,
        tokensBySign: buildChartTokenMap(chart, 'D9'),
      },
      chartStyle
    );

    doc.addSubheading('Natal Panchang & Special Lagnas');
    doc.addTable(
      ['Attribute', 'Value', 'Attribute', 'Value'],
      [
        ['Tithi', `${chart.panchang.tithi.paksha} ${chart.panchang.tithi.name}`, 'Vara (Weekday)', chart.panchang.vara.name],
        ['Yoga / Karana', `${chart.panchang.yoga.name} / ${chart.panchang.karana.name}`, 'Sun / Moon Sign', `${chart.panchang.sunSign} / ${chart.panchang.moonSign}`],
        ['Arudha Lagna (AL)', SIGNS[chart.specialLagnas.arudhaLagna].name, 'Upapada Lagna (UL)', SIGNS[chart.specialLagnas.upapadaLagna].name],
        ['Sunrise / Sunset', `${chart.panchang.sunrise || '-'} / ${chart.panchang.sunset || '-'}`, 'Sidereal Time', `${chart.siderealTimeHours.toFixed(3)} hrs`],
      ],
      [22, 28, 22, 28]
    );

    doc.addSubheading('Graha Sphuta (9 Planetary Positions)');
    doc.addTable(
      ['Planet', 'Sign', 'Degree', 'H', 'Nakshatra', 'Dignity', 'Avastha', 'KP Sub'],
      chart.planetList.map((p) => [
        `${p.id}${p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' (R)' : ''}${p.isCombust ? ' (C)' : ''}${p.isVargottama ? ' *' : ''}`,
        p.signName,
        formatDMS(p.degreeInSign),
        `H${p.houseWholeSign}`,
        `${p.nakshatraName} P${p.nakshatraPada}`,
        p.dignity,
        `${p.baladiAvastha}/${p.jagradadiAvastha}`,
        p.subLord,
      ]),
      [14, 13, 13, 6, 17, 13, 15, 9]
    );

    doc.addSubheading('Upagrahas (Gulika, Mandi & Shadow Points)');
    doc.addTable(
      ['Upagraha', 'Sanskrit', 'Sign', 'Degree', 'House', 'Nakshatra'],
      chart.upagrahas.map((u) => [
        u.name,
        u.sanskritName,
        SIGNS[u.signIndex].name,
        formatDMS(u.degreeInSign),
        `H${u.house}`,
        u.nakshatraName,
      ]),
      [20, 18, 16, 16, 10, 20]
    );
  }

  // 2. PREDICTIONS & DAILY ALIGNMENT
  if (activeSet.has('predictions')) {
    const daily = computeDailyCosmicAlignment(chart);
    doc.addChapterHeading('2. Daily Alignment, Avakhada & Life Predictions');

    doc.addCallout(
      `Today's Alignment (${formatDateDMY(daily.dateLabel)} | ${daily.score}/100 - ${daily.dayRating})`,
      `Moon in ${daily.todayMoonSign} (${daily.todayNakshatra}). Tara Bala: ${daily.taraBala.name} (${daily.taraBala.quality}). Chandrabala: H${daily.chandrabala.houseFromNatalMoon}. Power: ${daily.powerWindow}. Caution: ${daily.cautionWindow}.`
    );
    doc.addParagraph(daily.dos.join('; '), { boldPrefix: "Today's Do's" });
    doc.addParagraph(daily.donts.join('; '), { boldPrefix: "Today's Don'ts" });
    doc.addParagraph(daily.dailyRitual, { boldPrefix: 'Daily Ritual' });

    doc.addSubheading('Avakhada Chakra');
    doc.addTable(
      ['Metric', 'Value', 'Metric', 'Value'],
      [
        ['Varna / Vashya', `${avakhada.varna} / ${avakhada.vashya}`, 'Yoni / Gana', `${avakhada.yoni} / ${avakhada.gana}`],
        ['Nadi / Tatva', `${avakhada.nadi} / ${avakhada.tatva}`, 'Sign / Star Lord', `${avakhada.signLord} / ${avakhada.nakshatraLord}`],
        ['Paya', avakhada.paya, 'Namakshar', `${avakhada.namakshar} (${avakhada.allPadaSyllables.join(', ')})`],
        ['Lucky Numbers', avakhada.luckyNumbers.join(', '), 'Lucky Colors', avakhada.luckyColors.join(', ')],
        ['Lucky Days', avakhada.luckyDays.join(', '), 'Paya Meaning', avakhada.payaMeaning],
      ],
      [20, 30, 20, 30]
    );

    doc.addSubheading(report.ascendantReport.headline);
    doc.addParagraph(report.ascendantReport.personalityParagraph);
    doc.addParagraph(report.ascendantReport.workAndAmbitionParagraph);
    doc.addParagraph(report.ascendantReport.loveAndFamilyParagraph);
    doc.addParagraph(report.ascendantReport.healthAndWellbeingParagraph);

    doc.addSubheading(report.moonAndStarReport.headline);
    doc.addParagraph(report.moonAndStarReport.emotionalNatureParagraph);
    doc.addParagraph(report.moonAndStarReport.birthStarParagraph);
    doc.addParagraph(report.moonAndStarReport.padaInsightParagraph);

    doc.addSubheading('Planetary Considerations (All 9 Planets)');
    for (const pc of report.planetaryConsiderations) {
      doc.addParagraph(pc.narrative, { boldPrefix: `${pc.headline} [${pc.statusTag}]` });
    }

    doc.addSubheading('Life Domain Reports');
    for (const d of report.domainReports) {
      doc.addParagraph(d.paragraphs.join(' '), { boldPrefix: `${d.title} (${d.rating})` });
    }

    doc.addSubheading('12 Houses (Bhava-by-Bhava Reading)');
    doc.addTable(
      ['House', 'Sign & Lord', 'SAV / Rupas', 'Interpretation'],
      fullReading.bhavaReadings.map((b) => [
        `H${b.house}: ${b.title}`,
        `${b.signName} (${b.lord} in H${b.lordHouse})`,
        `SAV ${b.savBindus} | ${b.bhavaRupas.toFixed(1)}R`,
        b.synthesis,
      ]),
      [18, 20, 14, 48]
    );

    if (fullReading.upayas.length > 0) {
      doc.addSubheading('Personalized Remedies & Practical Upayas');
      doc.addTable(
        ['Planet', 'Reason & Gemstone', 'Mantra, Charity & Lifestyle'],
        fullReading.upayas.map((u) => [
          u.planet,
          `${u.reason} | Gem: ${u.gemstoneAllowed ? u.remedy.gemstone : 'Caution'} (${u.gemstoneNote})`,
          `${u.remedy.beejMantra} | ${u.remedy.daan} | ${u.remedy.lifestyle}`,
        ]),
        [14, 38, 48]
      );
    }
  }

  // 3. LIVE ENQUIRY & TIMELINE
  if (activeSet.has('enquiry')) {
    const timeline = getUpcomingTimelineForecast(chart);
    const history = options.enquiryHistory ?? safeReadStoredEnquiryHistory(chart);
    doc.addChapterHeading('3. Live Enquiry Q&A & 6-Year Breakthrough Roadmap');

    doc.addTable(
      ['Period', 'Dates', 'Planets & Outlook', 'Forecast'],
      timeline.map((m) => [m.period, `${formatDateDMY(m.startDate)} to ${formatDateDMY(m.endDate)}`, `${m.planets} (${m.outlook})`, m.narrative]),
      [18, 20, 22, 40]
    );

    if (history.length > 0) {
      doc.addSubheading('Saved Personal Enquiries');
      for (const h of history) {
        doc.addParagraph(h.directAnswer, { boldPrefix: `Q: ${h.question}` });
        if (h.actionableGuidance) doc.addParagraph(h.actionableGuidance, { boldPrefix: 'Guidance' });
        if (h.aiNarrative) doc.addParagraph(h.aiNarrative, { boldPrefix: 'AI Copilot Summary' });
      }
    }
  }

  // 4. ALL DASHAS
  if (activeSet.has('dashas')) {
    const birthUtc = birthInputToUTCDate(chart.input);
    const moonLon = chart.planets.Moon.siderealLongitude;
    const ashtottari = computeAshtottariDashas(moonLon, birthUtc);
    const kalachakra = computeKalachakraDashas(moonLon, birthUtc);
    const planetSigns = ALL_PLANETS.reduce((acc, p) => {
      acc[p] = chart.planets[p].signIndex;
      return acc;
    }, {} as Record<PlanetId, number>);
    const narayana = computeNarayanaDashas(chart.ascendant.signIndex, planetSigns, birthUtc);

    doc.addChapterHeading('4. Planetary Periods (Dashas) & Chara Karakas');
    doc.addCallout(report.dashaReport.currentChapterHeadline, report.dashaReport.practicalTakeaway);
    doc.addParagraph(report.dashaReport.mahadashaParagraph, { boldPrefix: 'Mahadasha' });
    doc.addParagraph(report.dashaReport.antardashaParagraph, { boldPrefix: 'Antardasha' });

    doc.addSubheading('Vimshottari Mahadasha (120-Year Cycle)');
    doc.addTable(
      ['Planet', 'Start Date', 'End Date', 'Duration'],
      chart.vimshottariDashas.map((d) => [
        `${d.planet}${d.isCurrent ? ' (Current)' : ''}`,
        fmtDate(d.startDate),
        fmtDate(d.endDate),
        `${d.years.toFixed(1)} yrs`,
      ]),
      [30, 25, 25, 20]
    );

    doc.addSubheading('Yogini Dasha (36-Year Cycle) & Jaimini Chara Dasha');
    doc.addTable(
      ['Yogini (Planet)', 'Dates', 'Jaimini Chara Sign', 'Dates'],
      Array.from({ length: 12 }, (_, i) => {
        const y = chart.yoginiDashas[i];
        const c = chart.charaDashas[i];
        return [
          y ? `${y.yogini} (${y.planet})${y.isCurrent ? '*' : ''}` : '-',
          y ? `${fmtDate(y.startDate)} - ${fmtDate(y.endDate)}` : '-',
          c ? `${c.signName}${c.isCurrent ? '*' : ''} (${c.years}y)` : '-',
          c ? `${fmtDate(c.startDate)} - ${fmtDate(c.endDate)}` : '-',
        ];
      }),
      [25, 25, 25, 25]
    );

    doc.addSubheading('Ashtottari, Kalachakra & Narayana Systems');
    doc.addTable(
      ['System', 'Active / Starting', 'Next Periods'],
      [
        ['Ashtottari (108y)', ashtottari.find((x) => x.isCurrent)?.planet || ashtottari[0]?.planet || '-', ashtottari.slice(0, 6).map((x) => `${x.planet} (${x.startDate.getUTCFullYear()}-${x.endDate.getUTCFullYear()})`).join(', ')],
        ['Kalachakra', `${kalachakra.find((x) => x.isCurrent)?.signName || kalachakra[0]?.signName || '-'} (${kalachakra[0]?.group || ''})`, kalachakra.slice(0, 6).map((x) => `${x.signName} (${x.startDate.getUTCFullYear()}-${x.endDate.getUTCFullYear()})`).join(', ')],
        ['Narayana Rashi', narayana.find((x) => x.isCurrent)?.signName || narayana[0]?.signName || '-', narayana.slice(0, 6).map((x) => `${x.signName} (${x.startDate.getUTCFullYear()}-${x.endDate.getUTCFullYear()})`).join(', ')],
      ],
      [22, 24, 54]
    );

    doc.addSubheading('7 Jaimini Chara Karakas');
    doc.addTable(
      ['Karaka', 'Planet', 'Degree', 'Significance'],
      chart.jaiminiKarakas.map((k) => [k.karaka, k.planet, `${k.degreeInSign.toFixed(2)} deg`, k.meaning]),
      [18, 16, 14, 52]
    );
  }

  // 5. VARSHAPHALA
  if (activeSet.has('varshaphala')) {
    const birthYear = Number(chart.input.date.split('-')[0] || new Date().getFullYear());
    const targetYear = options.varshaYear ?? Math.max(birthYear, new Date().getFullYear());
    const varsha = computeVarshaphala(chart, targetYear);

    doc.addChapterHeading(`5. Varshaphala (Solar Return ${varsha.targetYear}, Age ${varsha.ageAtReturn})`);
    doc.addChartPair(
      {
        title: `Varsha Chart ${varsha.targetYear} (${varsha.varshaChart.ascendant.signName})`,
        ascSignIndex: varsha.varshaChart.ascendant.signIndex,
        tokensBySign: buildChartTokenMap(varsha.varshaChart, 'D1'),
      },
      null,
      chartStyle
    );
    doc.addParagraph(`${formatDateDMY(varsha.solarReturnDate)} at ${varsha.solarReturnTime}`, { boldPrefix: 'Solar Return Moment' });
    doc.addParagraph(`${varsha.muntha.signName} in H${varsha.muntha.houseInVarsha} (Lord: ${varsha.muntha.lord}) - ${varsha.muntha.interpretation}`, { boldPrefix: 'Muntha' });
    doc.addParagraph(`${varsha.varshesha.planet} (${varsha.varshesha.reason}) - ${varsha.varshesha.outlook}`, { boldPrefix: 'Varshesha (Year Lord)' });
    doc.addParagraph(varsha.annualSummary, { boldPrefix: 'Annual Overview' });

    doc.addSubheading('Mudda Dasha (365-Day Sub-Periods)');
    doc.addTable(
      ['Planet', 'Start', 'End', 'Days'],
      varsha.muddaDashas.map((m) => [`${m.planet}${m.isCurrent ? ' *' : ''}`, formatDateDMY(m.startDate), formatDateDMY(m.endDate), `${m.days.toFixed(1)} d`]),
      [25, 28, 28, 19]
    );

    doc.addSubheading('Tajika Sahams');
    doc.addTable(
      ['Saham', 'Position', 'House', 'Theme'],
      varsha.sahams.map((s) => [`${s.name} (${s.sanskrit})`, `${s.signName} (${s.degreeInSign.toFixed(1)} deg)`, `H${s.houseInVarsha}`, s.meaning]),
      [24, 22, 10, 44]
    );
  }

  // 6. STRENGTHS, ASHTAKAVARGA & VARGAS
  if (activeSet.has('strengths')) {
    doc.addChapterHeading('6. Shadbala, Ashtakavarga (337) & Shodashvarga');
    doc.addSubheading('Shadbala (Six-Fold Planetary Strength)');
    doc.addTable(
      ['Planet', 'Sthana', 'Dig', 'Kala', 'Cheshta', 'Naisargika', 'Drik', 'Total Rupas', 'Ratio'],
      SEVEN_PLANETS.map((p) => {
        const s = chart.shadbala[p];
        return [
          p,
          s.sthanaBala.total.toFixed(1),
          s.digBala.toFixed(1),
          s.kalaBala.total.toFixed(1),
          s.cheshtaBala.toFixed(1),
          s.naisargikaBala.toFixed(1),
          s.drikBala.toFixed(1),
          `${s.totalRupas.toFixed(2)}R`,
          `${(s.ratio * 100).toFixed(0)}% (${s.isStrong ? 'Strong' : 'Low'})`,
        ];
      }),
      [13, 10, 9, 10, 10, 12, 9, 12, 15]
    );

    const signHdr = ['Chart', ...Array.from({ length: 12 }, (_, i) => SIGNS[i].name.slice(0, 3)), 'Sum'];
    const signW = [16, ...new Array(12).fill(6.3), 8.4];
    doc.addSubheading(`Ashtakavarga Points (Total SAV = ${chart.ashtakavarga.sarva.reduce((a, b) => a + b, 0)})`);
    doc.addTable(
      signHdr,
      [
        ['SAV', ...chart.ashtakavarga.sarva, chart.ashtakavarga.sarva.reduce((a, b) => a + b, 0)],
        ...SEVEN_PLANETS.map((p) => [p, ...chart.ashtakavarga.bhinna[p], chart.ashtakavarga.bhinna[p].reduce((a, b) => a + b, 0)]),
      ],
      signW
    );

    doc.addSubheading('Shodashvarga (16 Divisional Charts Matrix)');
    doc.addTable(
      ['Varga', 'Asc', ...ALL_PLANETS.map((p) => PLANET_META[p].abbr)],
      VARGA_META.map((vm) => {
        const vc = chart.vargas[vm.id];
        return [`${vm.id} ${vm.name}`, SIGNS[vc.ascendantSignIndex].name.slice(0, 3), ...ALL_PLANETS.map((p) => SIGNS[vc.planetSigns[p]].name.slice(0, 3))];
      }),
      [25, 9, ...new Array(9).fill(7.3)]
    );
  }

  // 7. YOGAS & DOSHAS
  if (activeSet.has('yogas')) {
    doc.addChapterHeading(`7. Classical Yogas & Doshas (${chart.yogas.length} Detected)`);
    if (chart.yogas.length > 0) {
      doc.addTable(
        ['Yoga & Category', 'Polarity', 'Strength', 'Rule & Interpretation'],
        chart.yogas.map((y) => [
          `${y.name} (${y.category})`,
          y.polarity,
          y.strength,
          `${y.interpretation} [Rule: ${y.classicalRule}]${y.cancellationNote ? ` [Bhanga: ${y.cancellationNote}]` : ''}`,
        ]),
        [24, 12, 10, 54]
      );
    } else {
      doc.addParagraph('No major classical Yoga signatures triggered in this chart.');
    }
  }

  // 8. KP & JAIMINI
  if (activeSet.has('kp_jaimini')) {
    const kp = computeKPAnalysis(chart, options.kpHoraryNum);
    const jaimini = computeJaiminiAnalysis(chart);
    doc.addChapterHeading('8. KP System & Jaimini Sutras');
    doc.addParagraph(
      `${kp.rulingPlanets.uniqueStrongRPs.join(', ')} (Day Lord: ${kp.rulingPlanets.dayLord}, Lagna Sub: ${kp.rulingPlanets.lagnaSubLord}, Moon Sub: ${kp.rulingPlanets.moonSubLord})`,
      { boldPrefix: 'KP Ruling Planets' }
    );

    doc.addSubheading('12 Placidus House Cusps');
    doc.addTable(
      ['Cusp', 'Sign & Degree', 'Nakshatra', 'Sign / Star / Sub Lord'],
      kp.cusps.map((c) => [`Cusp ${c.house}`, `${c.signName} ${c.degreeInSign.toFixed(2)} deg`, c.nakshatraName, `${c.signLord} / ${c.starLord} / ${c.subLord}`]),
      [14, 26, 25, 35]
    );

    doc.addSubheading('KP Event Assessments (Cuspal Sub-Lords)');
    doc.addTable(
      ['Topic', 'Cusp Sub', 'Verdict', 'Signifies & Explanation'],
      kp.eventAssessments.map((e) => [e.topic, `Cusp ${e.primaryCusp}: ${e.cuspSubLord}`, e.verdict, `H${e.subLordSignifies.join(',')} - ${e.explanation}`]),
      [20, 18, 18, 44]
    );

    doc.addSubheading('Jaimini Ishta Devata & 12 Arudha Padas');
    doc.addParagraph(`Karakamsha: ${jaimini.ishtaDevata.karakamshaSign} | 12th from AK: ${jaimini.ishtaDevata.twelfthFromKarakamsha} -> ${jaimini.ishtaDevata.devataGuidance}`, { boldPrefix: 'Ishta Devata' });
    doc.addTable(
      ['Pada', 'Name', 'Sign (House)', 'Occupants'],
      jaimini.arudhaPadas.map((a) => [a.code, a.name, `${a.signName} (H${a.houseFromLagna})`, a.occupants.join(', ') || 'Empty']),
      [15, 35, 25, 25]
    );
  }

  // 9. NADI & ASHTAMANGALA PRASHNA
  if (activeSet.has('nadi_prashna')) {
    const birthYear = Number(chart.input.date.split('-')[0] || new Date().getFullYear());
    const age = options.bcpAge ?? Math.max(1, Math.min(120, new Date().getFullYear() - birthYear + 1));
    const nadi = computeNadiAnalysis(chart, age);
    const kavadi: [number, number, number] = options.kavadiStacks ?? [4, 6, 3];
    const prashna = computeAshtamangalaPrashna(chart, { kavadiStacks: kavadi });

    doc.addChapterHeading('9. Bhrigu Nandi Nadi, BCP & Ashtamangala Prashna');
    doc.addParagraph(nadi.jeevaSequence, { boldPrefix: 'BNN Jeeva (Jupiter) Chain' });
    doc.addParagraph(nadi.karmaSequence, { boldPrefix: 'BNN Karma (Saturn) Chain' });
    doc.addParagraph(`Age ${nadi.currentBCP.age}: House ${nadi.currentBCP.house} (${nadi.currentBCP.signName}, Lord ${nadi.currentBCP.lord} in H${nadi.currentBCP.lordHouse}) - ${nadi.currentBCP.theme}`, { boldPrefix: 'Active BCP Age Activation' });

    doc.addSubheading('BNN 4 Directional Trines');
    doc.addTable(
      ['Direction', 'Planetary Chain', 'Synthesis'],
      nadi.trineGroups.map((tg) => [tg.direction, tg.planetsOrderedByDegree.map((p) => `${p.planet} (${p.signName} ${p.degreeInSign.toFixed(1)})`).join(' -> ') || 'Empty', tg.synthesis]),
      [25, 35, 40]
    );

    doc.addSubheading(`Ashtamangala Prashna (Kavadi: ${kavadi.join(' - ')})`);
    doc.addParagraph(`${prashna.karyaSiddhi.score}/100 - ${prashna.karyaSiddhi.verdict} (${prashna.ashtamangalaCategory}, Sum ${prashna.ashtamangalaSum}). ${prashna.mookaPrashnaInference}`);
    doc.addTable(
      ['Sphuta', 'Sign & Degree', 'Meaning'],
      prashna.sphutas.map((s) => [s.name, `${s.signName} (${s.degreeInSign.toFixed(1)} deg)`, s.meaning]),
      [25, 22, 53]
    );
  }

  // 10. GOCHAR, PANCHANG, MUHURTA, CALENDAR & ECLIPSES
  if (activeSet.has('gochar')) {
    const now = new Date();
    const transitChart = buildKundaliChart({
      ...chart.input,
      date: now.toISOString().slice(0, 10),
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`,
    });
    const transits = analyzeTransits(chart, transitChart);
    const ext = computeExtendedPanchang(chart, now);
    const muhurtas = findShubhaMuhurtas(chart, 'business', now, 30).slice(0, 6);
    const cal = computeHinduCalendar(chart, now, 30).filter((e) => e.observances.length > 0 || e.highlightType !== 'Regular').slice(0, 10);
    const eclipses = computeUpcomingEclipses(chart, now).slice(0, 6);

    doc.addChapterHeading('10. Drik Panchang, Live Gochar Transits, Muhurta & Eclipses');
    doc.addParagraph(`${ext.hinduMasa} | Vikram ${ext.vikramSamvat} | Shaka ${ext.shakaSamvat} | ${ext.ritu} | ${ext.ayana} | Disha Shool: ${ext.dishaShool}`, { boldPrefix: 'Extended Panchang' });
    doc.addParagraph(`Tithi ends ${ext.tithiEndsAt} | Nakshatra ends ${ext.nakshatraEndsAt} | Yoga ends ${ext.yogaEndsAt} | Karana ends ${ext.karanaEndsAt}`, { boldPrefix: 'End Times' });
    doc.addParagraph(`${chart.sadeSati.phase} (${chart.sadeSati.saturnTransitSign}) - ${chart.sadeSati.interpretation}`, { boldPrefix: 'Sade Sati Status' });

    doc.addSubheading('Live Gochar Planetary Transits');
    doc.addTable(
      ['Planet', 'Transit Sign', 'Moon H / Lagna H', 'SAV & Interpretation'],
      transits.map((t) => [t.planet, `${t.transitSign} ${t.transitDegree.toFixed(1)} deg`, `M:H${t.houseFromMoon} L:H${t.houseFromLagna}${t.vedhaBlockedBy ? ` (Vedha:${t.vedhaBlockedBy})` : ''}`, `SAV ${t.savBindusInSign}: ${t.interpretation}`]),
      [14, 22, 20, 44]
    );

    doc.addSubheading('Daytime Choghadiya & Top Muhurtas');
    doc.addTable(
      ['Choghadiya Slot', 'Quality', 'Time Window', 'Top Muhurta Date', 'Score & Window'],
      Array.from({ length: Math.max(8, muhurtas.length) }, (_, i) => {
        const daySlots = ext.choghadiyas.filter((c) => c.period === 'Day');
        const c = daySlots[i];
        const m = muhurtas[i];
        return [
          c ? c.name : '-',
          c ? c.quality : '-',
          c ? `${c.startTime}-${c.endTime}` : '-',
          m ? `${formatDateDMY(m.date)} (${m.nakshatra})` : '-',
          m ? `${m.score}/100 (${m.bestWindow})` : '-',
        ];
      }),
      [18, 12, 20, 26, 24]
    );

    doc.addSubheading('Upcoming Hindu Vrata Calendar & Eclipses');
    doc.addTable(
      ['Vrata Date', 'Tithi & Observance', 'Eclipse Date', 'Kind & House Impact'],
      Array.from({ length: Math.max(cal.length, eclipses.length) }, (_, i) => {
        const ce = cal[i];
        const ec = eclipses[i];
        return [
          ce ? formatDateDMY(ce.date) : '-',
          ce ? `${ce.paksha} ${ce.tithiName}: ${ce.observances.join(', ') || ce.highlightType}` : '-',
          ec ? formatDateDMY(ec.peakDate) : '-',
          ec ? `${ec.kind} in ${ec.signName} H${ec.natalHouse} - ${ec.interpretation}` : '-',
        ];
      }),
      [13, 35, 13, 39]
    );
  }

  // 11. KUNDALI MILAN & SYNASTRY
  if (activeSet.has('milan')) {
    doc.addChapterHeading('11. Kundali Milan & Relationship Synastry');
    if (options.partnerChart) {
      const p2 = options.partnerChart;
      const milan = computeKundaliMilan(chart, p2);
      const synastry = computeSynastryTimeline(chart, p2);
      doc.addChartPair(
        {
          title: `${chart.input.name} (D-1)`,
          ascSignIndex: chart.ascendant.signIndex,
          tokensBySign: buildChartTokenMap(chart, 'D1'),
        },
        {
          title: `${p2.input.name} (D-1)`,
          ascSignIndex: p2.ascendant.signIndex,
          tokensBySign: buildChartTokenMap(p2, 'D1'),
        },
        chartStyle
      );
      doc.addCallout(`Milan Score: ${milan.totalPoints}/36 (${milan.verdict})`, milan.overallSummary);
      doc.addParagraph(`Manglik: ${milan.manglikCheck.note} | Papa Samya: ${milan.papaSamya.note} | Dashakoota: ${milan.dashakoota.score}/${milan.dashakoota.maxScore}`);

      doc.addTable(
        ['Koota', `${chart.input.name} / ${p2.input.name}`, 'Points', 'Status & Note'],
        milan.kootas.map((k) => [`${k.name} (${k.sanskrit})`, `${k.person1Value} / ${k.person2Value}`, `${k.points}/${k.maxPoints}`, `${k.status}: ${k.note}`]),
        [22, 24, 12, 42]
      );

      doc.addSubheading('Multi-Year Synastry Timeline');
      doc.addTable(
        ['Year', 'Active Chapters', 'Synergy', 'Summary'],
        synastry.slice(0, 8).map((s) => [String(s.year), `${s.p1Chapter} & ${s.p2Chapter}`, `${s.synergyScore}/100 (${s.phaseLabel})`, s.summary]),
        [10, 26, 20, 44]
      );
    } else {
      doc.addParagraph('Select a Partner Chart in Kundali Milan or the PDF Export modal to include 36-Guna Ashtakoota comparison and Synastry timeline.');
    }
  }

  // 12. VASTU & ASTRO-CARTOGRAPHY
  if (activeSet.has('vastu_geo')) {
    const vastu = computeVastuReport(chart);
    const cities = computeAstroCartography(chart).slice(0, 12);
    doc.addChapterHeading('12. Personalized Vastu Shastra & Global Astro-Cartography');
    doc.addParagraph(
      `Facing: ${vastu.bestFacingDirection} | Desk: ${vastu.bestWorkDeskFacing} | Sleep Head: ${vastu.bestSleepingHeadDirection}`,
      { boldPrefix: 'Key Vastu Directions' }
    );
    doc.addTable(
      ['Direction (Ruler)', 'Affinity', 'Ideal Room', 'Personal Tip'],
      vastu.directions.map((d) => [`${d.direction} (${d.ruler})`, d.personalAffinity, d.idealRoomUse, d.personalTip]),
      [22, 20, 22, 36]
    );

    doc.addSubheading('Top Relocation Cities');
    doc.addTable(
      ['City, Country', 'Relocated Lagna', 'Scores (C/W/H)', 'Guidance'],
      cities.map((c) => [`${c.city}, ${c.country}`, c.relocatedLagna, `${c.overallScore}/100 (${c.careerScore}/${c.wealthScore}/${c.harmonyScore})`, c.verdict]),
      [25, 18, 22, 35]
    );
  }

  // 13. NUMEROLOGY & LAL KITAB
  if (activeSet.has('tools')) {
    const num = computeVedicNumerology(chart.input.name, chart.input.date);
    const lk = computeLalKitab(chart);
    doc.addChapterHeading('13. Vedic Numerology, Lo Shu Grid & Lal Kitab');
    doc.addParagraph(
      `Mulank: ${num.mulank} (${num.mulankPlanet}) | Bhagyank: ${num.bhagyank} (${num.bhagyankPlanet}) | Chaldean Name: ${num.nameNumber} (${num.namePlanet}) | Missing: ${num.missingNumbers.join(', ') || 'None'}`,
      { boldPrefix: 'Numerology Core' }
    );
    doc.addParagraph(num.harmonySummary);
    doc.addSubheading('Lo Shu 3x3 Magic Square');
    doc.addTable(
      ['Left Column (Mind/Thought)', 'Center Column (Soul/Will)', 'Right Column (Action/Support)'],
      num.loShuGrid.map((row) =>
        row.map((digit) => {
          const cnt = num.loShuCounts[digit] || 0;
          return cnt > 0 ? String(digit).repeat(cnt) : `(${digit} missing)`;
        })
      ),
      [33.3, 33.3, 33.4]
    );

    doc.addSubheading('Lal Kitab Pakka Ghar, Rins & Remedies');
    if (lk.pakkaGharMatches.length > 0) {
      doc.addParagraph(lk.pakkaGharMatches.map((m) => `${m.planet} in H${m.house}`).join(', '), { boldPrefix: 'Pakka Ghar Planets' });
    }
    doc.addTable(
      ['Karmic Debt (Rin)', 'Status', 'Reason & Remedy'],
      lk.rins.map((r) => [r.name, r.triggered ? 'Active' : 'Clear', `${r.reason} -> ${r.remedy}`]),
      [24, 12, 64]
    );
    lk.remedies.forEach((rem) => doc.addParagraph(rem, { boldPrefix: 'Upaya' }));
  }

  // 14. FULL YEAR PREDICTIONS (CLICKASTRO & GANESHASPEAKS TEMPLATE)
  if (activeSet.has('yearly')) {
    const birthYear = Number(chart.input.date.split('-')[0] || new Date().getFullYear());
    const targetYear = options.yearlyYear ?? options.varshaYear ?? Math.max(birthYear, new Date().getFullYear());
    const yr = computeFullYearPredictions(chart, targetYear);

    const lang = options.lang ?? 'en';
    const execI18n = localizeYearlyExecutive(yr, chart, lang);

    doc.addChapterHeading(`14. Full Year Predictions (${yr.targetYear} Horoscope & Transit Report)`);
    doc.addCallout(`${yr.targetYear} Annual Alignment: ${yr.overallScore}/100 (${execI18n.overallVerdict})`, execI18n.executiveSummary);
    doc.addParagraph(`Peak Months: ${yr.peakMonths.join(', ')} | Careful Months: ${yr.cautionMonths.join(', ')}`);
    if (yr.doubleTransitHouses.length > 0) {
      doc.addParagraph(
        `House(s) ${yr.doubleTransitHouses.join(', ')} receive joint Jupiter + Saturn double-transit activation in ${yr.targetYear}.`,
        { boldPrefix: 'Classical Double Transit' }
      );
    }
    if (yr.varshaphalaFusion) {
      doc.addParagraph(yr.varshaphalaFusion.summary, { boldPrefix: 'Varshaphala Fusion' });
    }
    if (yr.multiDashaConfluence) {
      doc.addParagraph(yr.multiDashaConfluence.summary, { boldPrefix: 'Multi-Dasha Confluence' });
    }
    if (yr.astronomicalAlerts.length > 0) {
      doc.addSubheading(`Retrograde (Vakri) & Tara Asta Windows (${yr.targetYear})`);
      doc.addTable(
        ['Planet', 'Phenomenon', 'Date Span', 'Guidance'],
        yr.astronomicalAlerts.map((al) => {
          const alI18n = localizeYearlyAlert(al, lang);
          return [al.planet, alI18n.kind, `${formatDateDMY(al.startDate)} to ${formatDateDMY(al.endDate)}`, alI18n.advice];
        }),
        [14, 24, 24, 38]
      );
    }

    doc.addSubheading(`Active Vimshottari Dashas in ${yr.targetYear}`);
    doc.addTable(
      ['Dasha Period', 'Dates', 'Focus'],
      yr.activeDashaWindows.map((w) => [w.label, `${formatDateDMY(w.startDate)} to ${formatDateDMY(w.endDate)}`, w.focus]),
      [28, 22, 50]
    );

    doc.addSubheading('GaneshaSpeaks 5 Category Annual Predictions');
    doc.addTable(
      ['Category', 'Score & Rating', 'Annual Forecast & Tips'],
      yr.categories.map((c) => {
        const cI18n = localizeYearlyCategory(c, lang);
        return [cI18n.title, `${c.score}/100 (${cI18n.verdict})`, `${cI18n.detailedReading} ${cI18n.tips[0] ?? ''}`];
      }),
      [22, 18, 60]
    );

    doc.addSubheading(`ClickAstro Major Slow-Planet Transits (${yr.targetYear})`);
    doc.addTable(
      ['Planet', 'Sign & House Span', 'Transit Reading'],
      yr.majorTransits.map((mt) => {
        const mtI18n = localizeYearlyTransit(mt, lang);
        return [
          mt.planet,
          mt.spans
            .map(
              (s) =>
                `${s.signName} H${s.houseFromLagna} (Moon H${s.houseFromMoon}, SAV ${s.savBindus}${
                  s.bavBindus !== undefined ? `, BAV ${s.bavBindus}/8` : ''
                })`
            )
            .join('; '),
          mtI18n.reading,
        ];
      }),
      [14, 28, 58]
    );

    doc.addSubheading(`Quarterly Outlook (${yr.targetYear})`);
    doc.addTable(
      ['Quarter', 'Score & Theme', 'Best Window', 'Summary'],
      yr.quarters.map((q) => {
        const qI18n = localizeYearlyQuarter(q, lang);
        return [q.quarter, `${q.score}/100 - ${qI18n.theme}`, qI18n.bestFor, qI18n.summary];
      }),
      [18, 22, 22, 38]
    );

    doc.addSubheading(`12-Month Breakdown (Jan - Dec ${yr.targetYear})`);
    doc.addTable(
      ['Month', 'Score', 'MD/AD', 'Transits & Forecast'],
      yr.months.map((m) => {
        const mI18n = localizeYearlyMonthSummary(m, yr.targetYear, lang);
        return [
          mI18n.monthTitle,
          `${m.score} (${mI18n.rating})`,
          `${m.activeMD}/${m.activeAD}`,
          `[Focus: ${m.focusArea} | Sun H${m.sunHouseLagna}, Jup M${m.jupiterHouseMoon}, Sat M${m.saturnHouseMoon}] ${mI18n.summary}`,
        ];
      }),
      [14, 15, 15, 56]
    );

    doc.addSubheading(`Recommended ${yr.targetYear} Remedies`);
    doc.addTable(
      ['Planet', 'Reason', 'Mantra & Daily Action'],
      yr.annualRemedies.map((r) => [r.planet, r.reason, `${r.mantra} | ${r.action}`]),
      [14, 34, 52]
    );
  }

  return doc.build();
}

export function exportPrintableKundaliReport(
  chart: KundaliChart,
  options: PDFExportOptions = {}
): void {
  const slug = chart.input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kundali';
  const scope =
    options.sections === undefined || options.sections === 'all'
      ? 'complete-all-options'
      : options.sections.length === 1
      ? options.sections[0]
      : `${options.sections.length}-sections`;

  const mode = options.mode === undefined || options.mode === 'print' ? 'download_pdf' : options.mode;

  if (mode === 'download_pdf') {
    const pdfBytes = generateKundaliPDFBytes(chart, options);
    const pdfCopy = new Uint8Array(pdfBytes.byteLength);
    pdfCopy.set(pdfBytes);
    triggerFileDownload(
      new Blob([pdfCopy.buffer], { type: 'application/pdf' }),
      `${slug}-${scope}.pdf`
    );
    return;
  }

  const html = generatePrintableKundaliHTML(chart, options);

  if (mode === 'download_html') {
    triggerFileDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${slug}-${scope}-report.html`);
    return;
  }

  // 'print_html': Open ready-to-print HTML window without racing premature window.print()
  const w = window.open('', '_blank', 'width=1020,height=820');
  if (!w) {
    triggerFileDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${slug}-${scope}-report.html`);
    return;
  }

  w.document.open();
  w.document.write(html);
  w.document.close();
  try {
    w.focus();
  } catch {
    // ignore focus restriction
  }
}

// Keep TypeScript helper clean for BHAVA_METADATA reference if needed
export function getHousePlainLabel(house: number): string {
  return BHAVA_METADATA[house]?.name || `House ${house}`;
}
