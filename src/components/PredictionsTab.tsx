import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Sparkles, Sun, XCircle } from 'lucide-react';
import type { KundaliChart, PlanetId } from '../engine/types';
import { ALL_PLANETS, PLANET_META } from '../engine/constants';
import { synthesizeChartReading } from '../engine/predictions';
import { getUpcomingTimelineForecast } from '../engine/enquiry';
import { computeAvakhadaChakra, computeDailyCosmicAlignment } from '../engine/dailyCosmic';
import { buildCommercialHoroscopeReport } from '../engine/commercialReports';
import { useLang } from '../i18n/LanguageContext';
import { useReaderMode } from '../context/ReaderModeContext';
import {
  computeBirthChartHighlights,
} from '../engine/lifePredictor';
import { computeGemstoneAdvisor } from '../engine/gemstones';
import {
  localizeAscendantParagraphs,
  localizeDailyCosmicSummary,
  localizeDashaChapterSummary,
  localizeDomainNarrative,
  localizeDomainTitle,
  localizeHouseReadingText,
  localizeMoonParagraphs,
  localizePlanetConsiderationNarrative,
} from '../i18n/localizedNarrative';
import { formatDateDMY } from '../utils/dateFormat';

interface PredictionsTabProps {
  chart: KundaliChart;
}

export const PredictionsTab: React.FC<PredictionsTabProps> = ({ chart }) => {
  const { lang, tTerm, tSign, tPlanet, tNakshatra, tHouse, tVerdict } = useLang();
  const { readerMode } = useReaderMode();
  const reading = useMemo(() => synthesizeChartReading(chart), [chart]);
  const commercial = useMemo(() => buildCommercialHoroscopeReport(chart), [chart]);
  const avakhada = useMemo(() => computeAvakhadaChakra(chart), [chart]);
  const daily = useMemo(() => computeDailyCosmicAlignment(chart), [chart]);
  const timeline = useMemo(() => getUpcomingTimelineForecast(chart), [chart]);
  const highlights = useMemo(() => computeBirthChartHighlights(chart), [chart]);
  const gemAdvisor = useMemo(() => computeGemstoneAdvisor(chart), [chart]);

  const [selectedPlanet, setSelectedPlanet] = useState<PlanetId>('Sun');
  const [activeBhava, setActiveBhava] = useState<number>(1);
  const [expandedDriversId, setExpandedDriversId] = useState<string | null>(null);
  const currentBhava = reading.bhavaReadings[activeBhava - 1];
  const activePlanetReport =
    commercial.planetaryConsiderations.find((p) => p.planet === selectedPlanet) ??
    commercial.planetaryConsiderations[0];

  const locDaily = localizeDailyCosmicSummary(daily, lang);
  const locAsc = localizeAscendantParagraphs(
    chart,
    {
      headline: commercial.ascendantReport.headline,
      p1: commercial.ascendantReport.personalityParagraph,
      p2: commercial.ascendantReport.workAndAmbitionParagraph,
      p3: commercial.ascendantReport.loveAndFamilyParagraph,
      p4: commercial.ascendantReport.healthAndWellbeingParagraph,
    },
    lang
  );
  const locMoon = localizeMoonParagraphs(
    chart,
    {
      headline: commercial.moonAndStarReport.headline,
      p1: commercial.moonAndStarReport.emotionalNatureParagraph,
      p2: commercial.moonAndStarReport.birthStarParagraph,
      p3: commercial.moonAndStarReport.padaInsightParagraph,
    },
    lang
  );
  const locDashaSummary = localizeDashaChapterSummary(chart, commercial.dashaReport.mahadashaParagraph, lang);

  const dayBadgeClass =
    daily.dayRating === 'Green (Peak Day)'
      ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
      : daily.dayRating === 'Amber (Balanced Day)'
        ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
        : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]';

  return (
    <div className="space-y-6">
      {/* 1. Cosmic Insights / align27 Daily Alignment Card */}
      <div className="jyotish-card p-5 space-y-4 border-l-4 border-l-[var(--accent-peacock)]">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <div className="text-xs font-semibold text-[var(--accent-peacock)] flex items-center gap-1.5">
              <Sun className="w-4 h-4" />
              {tTerm('dailyAlignment')} ({formatDateDMY(daily.dateLabel)})
            </div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)] mt-0.5">
              {locDaily.headline}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              {tPlanet('Moon')}: {tSign(daily.todayMoonSign)} ({tNakshatra(daily.todayNakshatra)}) · {daily.taraBala.name}
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${dayBadgeClass}`}>
            {tVerdict(daily.taraBala.quality)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <p className="text-[var(--ink-primary)] leading-relaxed">{locDaily.guidance}</p>
            <div className="flex flex-wrap gap-3 pt-1 font-mono-tech text-[11px]">
              <span className="px-2 py-1 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> {tTerm('powerWindow')}: {daily.powerWindow}
              </span>
              <span className="px-2 py-1 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]">
                {tTerm('cautionWindow')}: {daily.cautionWindow}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg bg-[var(--bg-subtle)]/50 p-3 space-y-1.5">
              <div className="font-semibold text-[var(--accent-peacock)] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {tTerm('todaysDos')}
              </div>
              <ul className="space-y-1 text-[var(--ink-secondary)] list-disc pl-4">
                {daily.dos.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg bg-[var(--bg-subtle)]/50 p-3 space-y-1.5">
              <div className="font-semibold text-[var(--accent-sindoor)] flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" /> {tTerm('todaysDonts')}
              </div>
              <ul className="space-y-1 text-[var(--ink-secondary)] list-disc pl-4">
                {daily.donts.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-[var(--bg-chart)] border border-[var(--border-hairline)] p-3 text-xs text-[var(--ink-secondary)]">
          <strong className="text-[var(--ink-primary)]">{tTerm('dailyRitual')}: </strong>
          {daily.dailyRitual}
        </div>
      </div>

      {/* 2. Lucky Cues (Simple Language) or Full Avakhada Chakra (Scholar) */}
      <div className="jyotish-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              {readerMode === 'scholar' ? tTerm('avakhadaTitle') : 'Personal Lucky Colors, Numbers & Style'}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              {readerMode === 'scholar'
                ? 'Traditional personal attributes, naming syllables (Namakshar), and favorable colors, numbers, and days'
                : 'Everyday favorable cues derived directly from your birth sign and star alignment'}
            </p>
          </div>
          {readerMode === 'scholar' && (
            <span className="font-mono-tech text-xs px-2.5 py-1 rounded bg-[var(--bg-subtle)] text-[var(--accent-brass)] font-semibold">
              Naming Syllable: “{avakhada.namakshar}” ({avakhada.allPadaSyllables.join(' · ')})
            </span>
          )}
        </div>

        {readerMode === 'scholar' ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
              {[
                ['Birth Paya', avakhada.paya],
                ['Gana (Temperament)', avakhada.gana],
                ['Nadi (Constitution)', avakhada.nadi],
                ['Yoni (Instinct)', avakhada.yoni],
                ['Varna / Vashya', `${avakhada.varna} / ${avakhada.vashya}`],
                ['Tatva (Element)', avakhada.tatva],
                ['Moon Sign Lord', tPlanet(avakhada.signLord)],
                ['Birth Star Lord', tPlanet(avakhada.nakshatraLord)],
                ['Lucky Numbers', avakhada.luckyNumbers.join(', ')],
                ['Lucky Days', avakhada.luckyDays.join(', ')],
                ['Lucky Colors', avakhada.luckyColors.join(', ')],
                ['Starting Letter', avakhada.namakshar],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-[var(--bg-subtle)]/50 p-2.5">
                  <div className="text-[10px] text-[var(--ink-muted)]">{k}</div>
                  <div className="font-semibold text-[var(--ink-primary)] mt-0.5">{v}</div>
                </div>
              ))}
            </div>
            <p className="text-xs text-[var(--ink-muted)]">{avakhada.payaMeaning}</p>
          </>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {[
              ['Lucky Colors', avakhada.luckyColors.join(', ')],
              ['Lucky Numbers', avakhada.luckyNumbers.join(', ')],
              ['Best Days of Week', avakhada.luckyDays.join(', ')],
              ['Core Element', avakhada.tatva],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-[var(--bg-subtle)]/50 p-3">
                <div className="text-[10px] text-[var(--ink-muted)]">{k}</div>
                <div className="font-semibold text-[var(--ink-primary)] mt-0.5">{v}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2b. Atomic Birth Chart Highlights (Strengths, Opportunities & Watch-Outs) */}
      <div className="jyotish-card p-5 space-y-3">
        <div>
          <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
            Key Birth Chart Highlights
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            Distinct patterns drawn directly from your birth planetary strengths, combinations, and support points
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {highlights.map((hl) => {
            const badgeCls =
              hl.tone === 'Strength'
                ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                : hl.tone === 'Opportunity'
                  ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                  : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]';
            return (
              <div key={hl.id} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[var(--accent-brass)]">{hl.category}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${badgeCls}`}>
                    {hl.tone}
                  </span>
                </div>
                <div className="font-semibold text-sm text-[var(--ink-primary)]">{hl.title}</div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">{hl.detail}</p>
                {readerMode === 'scholar' && (
                  <div className="font-mono-tech text-[10px] text-[var(--ink-muted)] pt-1 border-t border-[var(--border-hairline)]/60">
                    {hl.scholarBasis}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Full Ascendant & Moon Sign Narrative Reports (AstroSage / AstroVed style) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="jyotish-card p-5 space-y-3">
          <div className="border-b border-[var(--border-hairline)] pb-2">
            <div className="text-xs font-semibold text-[var(--accent-sindoor)]">
              {tTerm('ascendantReportTitle')}
            </div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              {locAsc.headline}
            </h3>
          </div>
          <div className="space-y-2.5 text-xs sm:text-[13px] text-[var(--ink-secondary)] leading-relaxed">
            <p>{locAsc.p1}</p>
            <p>{locAsc.p2}</p>
            <p>{locAsc.p3}</p>
            <p>{locAsc.p4}</p>
          </div>
        </div>

        <div className="jyotish-card p-5 space-y-3">
          <div className="border-b border-[var(--border-hairline)] pb-2">
            <div className="text-xs font-semibold text-[var(--accent-brass)]">
              {tTerm('moonReportTitle')}
            </div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              {locMoon.headline}
            </h3>
          </div>
          <div className="space-y-2.5 text-xs sm:text-[13px] text-[var(--ink-secondary)] leading-relaxed">
            <p>{locMoon.p1}</p>
            <p>{locMoon.p2}</p>
            <p>{locMoon.p3}</p>
          </div>

          {/* Current Life Chapter Narrative */}
          <div className="mt-3 pt-3 border-t border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--accent-peacock)] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {tTerm('runningChapter')}: {commercial.dashaReport.currentChapterHeadline}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              {locDashaSummary}
            </p>
            {lang === 'en' && commercial.dashaReport.antardashaParagraph && (
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                {commercial.dashaReport.antardashaParagraph}
              </p>
            )}
            <div className="rounded-md bg-[var(--bg-subtle)]/65 p-2.5 text-xs text-[var(--ink-primary)]">
              <strong>{tTerm('summary')}: </strong>
              {commercial.dashaReport.practicalTakeaway}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Planetary Considerations (Scholar Details Mode) */}
      {readerMode === 'scholar' && (
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              {tTerm('planetaryConsiderationsTitle')}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Select any planet to read what its sign, house, and condition mean for your life
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ALL_PLANETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPlanet(p)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  selectedPlanet === p
                    ? 'bg-[var(--accent-sindoor)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)]'
                }`}
              >
                {PLANET_META[p].symbol} {tPlanet(p)}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-chart)] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
              {tPlanet(activePlanetReport.planet)} · {tSign(chart.planets[activePlanetReport.planet].signIndex)} ({tTerm('house')} {chart.planets[activePlanetReport.planet].houseWholeSign})
            </h4>
            <span
              className={`px-2.5 py-0.5 rounded text-xs font-semibold ${
                activePlanetReport.statusTag === 'Very Strong' ||
                activePlanetReport.statusTag === 'Supportive'
                  ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                  : activePlanetReport.statusTag === 'Balanced'
                    ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                    : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
              }`}
            >
              {tVerdict(activePlanetReport.statusTag)}
            </span>
          </div>
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            {localizePlanetConsiderationNarrative(
              chart,
              activePlanetReport.planet,
              activePlanetReport.narrative,
              lang
            )}
          </p>
        </div>
      </div>
      )}

      {/* 5. Detailed Multi-Paragraph Life Reports + Holistic Scorecards */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
            {tTerm('lifeDomainsTitle')}
          </h3>
          <span className="text-[11px] font-mono-tech text-[var(--ink-muted)]">
            Calibrated with D-9/D-10 · Shadbala · Yogas · Active Dasha ({readerMode === 'scholar' ? 'Scholar' : 'Everyday'})
          </span>
        </div>

        {/* Calibrated Scorecards with "Why this score?" drilldown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {reading.domains.map((dom) => {
            const isOpen = expandedDriversId === dom.id;
            return (
              <div key={dom.id} className="jyotish-card p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {localizeDomainTitle(dom.id, dom.title, lang)}
                  </span>
                  <span className="font-mono-tech font-bold text-sm text-[var(--accent-peacock)]">
                    {dom.score}/100
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-peacock)] transition-all"
                    style={{ width: `${dom.score}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--ink-muted)]">{tVerdict(dom.rating)}</span>
                  <button
                    type="button"
                    onClick={() => setExpandedDriversId(isOpen ? null : dom.id)}
                    className="text-[11px] font-semibold text-[var(--accent-sindoor)] hover:underline cursor-pointer"
                  >
                    {isOpen ? 'Hide drivers' : 'Why this score?'}
                  </button>
                </div>
                {(isOpen || readerMode === 'scholar') && (
                  <div className="pt-1.5 border-t border-[var(--border-hairline)] flex flex-wrap gap-1">
                    {dom.scoreDrivers.map((drv, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded bg-[var(--bg-subtle)]/70 text-[10px] font-mono-tech text-[var(--ink-secondary)]"
                      >
                        {drv}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {commercial.domainReports.map((rep) => (
            <div key={rep.id} className="jyotish-card p-5 flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-2">
                  <div>
                    <h4 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                      {localizeDomainTitle(rep.id, rep.title, lang)}
                    </h4>
                    <div className="text-xs text-[var(--ink-muted)]">{rep.subtitle}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                      rep.rating === 'Exceptional' || rep.rating === 'Strong'
                        ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                        : rep.rating === 'Balanced'
                          ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                          : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                    }`}
                  >
                    {tVerdict(rep.rating)}
                  </span>
                </div>
                {lang === 'en' ? (
                  rep.paragraphs.map((para, i) => (
                    <p key={i} className="text-xs sm:text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                      {para}
                    </p>
                  ))
                ) : (
                  <p className="text-xs sm:text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                    {localizeDomainNarrative(rep.id, rep.rating, rep.paragraphs[0], lang)}
                  </p>
                )}
              </div>
              <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap gap-1.5">
                {rep.highlights.map((hl, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
                  >
                    {hl}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. 6-Year Upcoming Timeline Forecast */}
      {timeline.length > 0 && (
        <div className="jyotish-card p-5 space-y-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              {tTerm('timelineTitle')}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Upcoming life phases and the themes they bring into focus
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {timeline.map((m, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--accent-sindoor)]">{m.period}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      m.outlook === 'Very Supportive'
                        ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                        : m.outlook === 'Steady Progress'
                          ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {tVerdict(m.outlook)}
                  </span>
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-primary)]">
                  {formatDateDMY(m.startDate)} → {formatDateDMY(m.endDate)}
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">{m.narrative}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. 12 Areas of Life Explorer */}
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              {tTerm('bhavaByBhavaTitle')}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Select any house below to read what your chart shapes in that area
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {reading.bhavaReadings.map((b) => (
              <button
                key={b.house}
                type="button"
                onClick={() => setActiveBhava(b.house)}
                className={`px-2.5 py-1 rounded text-xs font-mono-tech font-semibold cursor-pointer ${
                  activeBhava === b.house
                    ? 'bg-[var(--accent-sindoor)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)]'
                }`}
              >
                {b.house}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-chart)] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono-tech text-[var(--accent-sindoor)] font-semibold">
                {tTerm('house')} {currentBhava.house} · {tSign(currentBhava.signName)}
              </span>
              <h4 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                {tHouse(currentBhava.house)}
              </h4>
            </div>
            <span className="px-2.5 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] text-xs font-semibold">
              {tVerdict(currentBhava.strengthLabel)}
            </span>
          </div>
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            {localizeHouseReadingText(chart, currentBhava.house, currentBhava.synthesis, lang)}
          </p>
        </div>
      </div>

      {/* 8. Helpful Daily Practices & Remedies */}
      <div className="jyotish-card p-5 space-y-3">
        <div>
          <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
            {tTerm('remediesTitle')}
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            Safe, chart-verified suggestions to strengthen your supportive planets and ease difficult chapters
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {reading.upayas.map((u) => (
            <div key={u.planet} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                  {tPlanet(u.planet)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                    u.gemstoneAllowed
                      ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                      : 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                  }`}
                >
                  {u.gemstoneAllowed ? 'Gemstone Optional' : 'Habits & Prayer Only'}
                </span>
              </div>
              <p className="text-[var(--ink-muted)]">{u.reason}</p>
              <div className="space-y-1 text-[var(--ink-secondary)]">
                <div><strong>{tTerm('lifestyle')}:</strong> {u.remedy.lifestyle}</div>
                <div><strong>{tTerm('charity')}:</strong> {u.remedy.daan}</div>
                <div><strong>{tTerm('mantra')}:</strong> <span className="italic">{u.remedy.beejMantra}</span></div>
                <div><strong>{tTerm('gemstone')}:</strong> {u.gemstoneNote}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Functional Ratna Shastra Gemstone Advisor */}
        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
          <div>
            <h4 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
              Personal Gemstone Advisor (Life · Lucky · Active Chapter Stones)
            </h4>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {gemAdvisor.generalDisclaimer}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {gemAdvisor.recommendations.map((g) => (
              <div key={g.role} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-peacock)]">
                      {g.role}
                    </div>
                    <div className="font-serif-display text-base font-bold text-[var(--ink-primary)]">
                      {g.primaryGem}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                      g.status === 'Safe & Recommended'
                        ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                        : g.status === 'Wear After 3-Day Trial'
                          ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                          : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                    }`}
                  >
                    {g.status}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">{g.reason}</p>
                <div className="rounded bg-[var(--bg-chart)] p-2 space-y-1 text-[11px] text-[var(--ink-secondary)]">
                  <div><strong>Gentle Substitute:</strong> {g.uparatna}</div>
                  <div><strong>Metal &amp; Finger:</strong> {g.wearingGuide.metal} · {g.wearingGuide.finger}</div>
                  <div><strong>When to Wear:</strong> {g.wearingGuide.dayAndTiming}</div>
                  <div><strong>Weight &amp; Mantra:</strong> {g.wearingGuide.weightNote} · <span className="italic">{g.wearingGuide.mantra}</span></div>
                </div>
              </div>
            ))}
          </div>

          {gemAdvisor.avoidGemstones.length > 0 && (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--badge-mixed-bg)]/35 p-3 text-xs space-y-1">
              <div className="font-semibold text-[var(--badge-mixed-ink)]">
                Gemstones to Avoid Without Expert Guidance ({gemAdvisor.lagnaSign} Rising):
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px] text-[var(--ink-secondary)]">
                {gemAdvisor.avoidGemstones.map((a) => (
                  <div key={a.planet}>
                    <strong>{tPlanet(a.planet)} ({a.gemstone}):</strong> {a.reason}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
