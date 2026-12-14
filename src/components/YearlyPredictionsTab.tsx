import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, CheckCircle2, Compass, FileDown, ShieldCheck, Sparkles, Star, TrendingUp } from 'lucide-react';
import type { KundaliChart } from '../engine/types';
import { PLANET_META } from '../engine/constants';
import { computeFullYearPredictions } from '../engine/yearlyPredictions';
import { useLang } from '../i18n/LanguageContext';
import { useReaderMode } from '../context/ReaderModeContext';
import {
  localizeYearlyAlert,
  localizeYearlyCategory,
  localizeYearlyExecutive,
  localizeYearlyMonthSummary,
  localizeYearlyQuarter,
  localizeYearlyTransit,
} from '../i18n/localizedNarrative';
import { exportPrintableKundaliReport } from '../utils/pdfReport';
import { formatDateDMY } from '../utils/dateFormat';

interface YearlyPredictionsTabProps {
  chart: KundaliChart;
}

export const YearlyPredictionsTab: React.FC<YearlyPredictionsTabProps> = ({ chart }) => {
  const { lang, tTerm, tSign, tPlanet } = useLang();
  const { readerMode, setReaderMode } = useReaderMode();
  const isScholar = readerMode === 'scholar';
  const birthYear = Number(chart.input.date.split('-')[0]) || 2000;
  const currentYear = new Date().getFullYear();
  const [targetYear, setTargetYear] = useState<number>(Math.max(birthYear, currentYear));
  const [focusedMonth, setFocusedMonth] = useState<number | null>(null);

  const yr = useMemo(
    () => computeFullYearPredictions(chart, targetYear),
    [chart, targetYear]
  );
  const execI18n = useMemo(() => localizeYearlyExecutive(yr, chart, lang), [yr, chart, lang]);

  const ratingBadge = (rating: string) => {
    if (rating === 'Excellent' || rating === 'Peak Month' || rating === 'Golden Growth Year') {
      return 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]';
    }
    if (rating === 'Favorable' || rating === 'Progressive & Supportive' || rating === 'Balanced') {
      return 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]';
    }
    return 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]';
  };

  return (
    <div className="space-y-6">
      {/* Header + Year Selector + PDF Export */}
      <div className="jyotish-card p-5 space-y-4 border-l-4 border-l-[var(--accent-brass)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <div className="text-xs font-semibold text-[var(--accent-brass)] flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4" />
              {isScholar
                ? `${tTerm('risingSign')}: ${tSign(chart.ascendant.signIndex)} · ${tTerm('moonAndStar')}: ${tSign(chart.planets.Moon.signIndex)}`
                : `Personal Yearly Guide for ${chart.input.name}`}
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] mt-0.5">
              {tTerm('yearlyPredictionsTitle')} — {targetYear}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              {isScholar
                ? `Synthesizes Natal Strength, SAV/BAV Bindus, active ${targetYear} Vimshottari Dashas, and planetary Gochar across all 12 months.`
                : `An easy-to-read guide to ${targetYear} — showing your strongest months, slower periods, and what to focus on in career, money, love, and health.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5">
              <button
                type="button"
                onClick={() => setReaderMode('everyday')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  !isScholar ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs' : 'text-[var(--ink-muted)]'
                }`}
              >
                Simple Language
              </button>
              <button
                type="button"
                onClick={() => setReaderMode('scholar')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  isScholar ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs' : 'text-[var(--ink-muted)]'
                }`}
              >
                Astrologer Details
              </button>
            </div>
            <button
              type="button"
              onClick={() => setTargetYear((y) => Math.max(birthYear, y - 1))}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              ← {targetYear - 1}
            </button>
            <input
              type="number"
              min={birthYear}
              max={birthYear + 110}
              value={targetYear}
              onChange={(e) => setTargetYear(Math.max(birthYear, Number(e.target.value) || currentYear))}
              aria-label="Prediction Target Year"
              className="w-20 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-chart)] px-2 py-1.5 font-mono-tech text-center font-bold"
            />
            <button
              type="button"
              onClick={() => setTargetYear((y) => y + 1)}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {targetYear + 1} →
            </button>
            <button
              type="button"
              onClick={() =>
                exportPrintableKundaliReport(chart, {
                  sections: ['yearly'],
                  yearlyYear: targetYear,
                  lang,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-peacock)] px-3 py-1.5 font-semibold text-white hover:opacity-90 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              {targetYear} PDF
            </button>
          </div>
        </div>

        {/* Executive Overview Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-3 rounded-xl bg-[var(--bg-subtle)]/65 p-4 text-center space-y-1">
            <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] font-semibold">
              {targetYear} Annual Alignment
            </div>
            <div className="font-mono-tech text-4xl font-bold text-[var(--accent-sindoor)]">
              {yr.overallScore}
              <span className="text-base font-normal text-[var(--ink-muted)]"> / 100</span>
            </div>
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${ratingBadge(yr.overallVerdict)}`}>
              {execI18n.overallVerdict}
            </span>
          </div>

          <div className="lg:col-span-9 space-y-3">
            {yr.yearHeadline && lang === 'en' && (
              <div className="text-base font-semibold text-[var(--ink-primary)]">
                {yr.yearHeadline}
              </div>
            )}
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              {execI18n.executiveSummary}
            </p>
            <div className="flex flex-wrap gap-3 text-xs">
              <div className="rounded-lg bg-[var(--badge-benefic-bg)]/50 px-3 py-1.5 text-[var(--badge-benefic-ink)]">
                <strong>Best Months:</strong> {yr.peakMonths.join(', ')}
              </div>
              <div className="rounded-lg bg-[var(--badge-mixed-bg)]/60 px-3 py-1.5 text-[var(--badge-mixed-ink)]">
                <strong>Slow-Down Months:</strong> {yr.cautionMonths.join(', ')}
              </div>
            </div>
          </div>
        </div>

        {/* Concrete Decisions for targetYear */}
        {lang === 'en' && yr.decisions && yr.decisions.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2.5">
            <div className="text-xs font-semibold text-[var(--ink-secondary)]">
              Practical Decisions for Your {targetYear}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {yr.decisions.map((d) => {
                const badgeCls =
                  d.verdict === 'Go Ahead'
                    ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                    : d.verdict === 'Pick Right Timing'
                      ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                      : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]';
                return (
                  <div
                    key={d.question}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-[var(--ink-primary)] leading-snug">
                          {d.question}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeCls}`}>
                          {d.verdict}
                        </span>
                        <span className="text-[10px] font-mono-tech font-semibold text-[var(--accent-sindoor)]">
                          Best: {d.bestWindow}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">{d.reason}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Concrete Opportunities & Watchouts + Best Months For... */}
        {lang === 'en' && yr.topOpportunities && yr.keyWatchouts && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-hairline)] text-xs">
            <div className="rounded-xl bg-[var(--badge-benefic-bg)]/40 border border-[var(--accent-peacock)]/25 p-3.5 space-y-2">
              <div className="font-semibold text-[var(--badge-benefic-ink)] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Biggest Opportunities in {targetYear}
              </div>
              <ul className="space-y-1.5 text-[var(--ink-primary)]">
                {yr.topOpportunities.map((op, i) => (
                  <li key={i} className="leading-relaxed">• {op}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-[var(--badge-mixed-bg)]/45 border border-[var(--accent-brass)]/25 p-3.5 space-y-2">
              <div className="font-semibold text-[var(--badge-mixed-ink)] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                What to Watch Out For
              </div>
              <ul className="space-y-1.5 text-[var(--ink-primary)]">
                {yr.keyWatchouts.map((wo, i) => (
                  <li key={i} className="leading-relaxed">• {wo}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {lang === 'en' && yr.bestTimingByGoal && (
          <div className="pt-1">
            <div className="text-xs font-semibold text-[var(--ink-secondary)] mb-2">
              Quick Timing Planner — Best Months For Your Goals
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
              {yr.bestTimingByGoal.map((item) => (
                <div
                  key={item.goal}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 space-y-1"
                >
                  <div className="text-[11px] font-semibold text-[var(--ink-muted)]">{item.goal}</div>
                  <div className="font-mono-tech text-xs font-bold text-[var(--accent-sindoor)]">
                    {item.months}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)] leading-snug">
                    {item.advice}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Planetary Chapters (Scholar / Detailed View) */}
        {isScholar && (
          <div className="pt-2 border-t border-[var(--border-hairline)]">
            <div className="text-xs font-semibold text-[var(--ink-secondary)] mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-peacock)]" />
              Active Planetary Chapters (Vimshottari Mahadasha / Antardasha) During {targetYear}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {yr.activeDashaWindows.map((w, i) => (
                <div key={i} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 space-y-1">
                  <div className="font-semibold text-[var(--accent-sindoor)]">
                    {w.label}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                    {formatDateDMY(w.startDate)} → {formatDateDMY(w.endDate)}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">{w.focus}</div>
                  {w.scholarNote && (
                    <div className="text-[10px] font-mono-tech text-[var(--ink-muted)]">{w.scholarNote}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Layer 2: 5 Life Area Scorecards */}
      <div className="space-y-3">
        <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)] flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[var(--accent-peacock)]" />
          {targetYear} Life Predictions by Category (Career, Finance, Love, Health &amp; Learning)
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {yr.categories.map((cat) => {
            const catI18n = localizeYearlyCategory(cat, lang);
            return (
            <div key={cat.id} className="jyotish-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
                <div>
                  <h4 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                    {catI18n.title}
                  </h4>
                  <div className="text-xs font-medium text-[var(--accent-brass)] mt-0.5">
                    {catI18n.headline}
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <div className="flex items-center justify-end gap-0.5 text-[var(--accent-brass)]">
                    {Array.from({ length: 5 }, (_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${idx < cat.stars ? 'fill-current' : 'opacity-25'}`}
                      />
                    ))}
                  </div>
                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${ratingBadge(cat.verdict)}`}>
                    {cat.score}/100 · {catI18n.verdict}
                  </span>
                </div>
              </div>

              {lang === 'en' && cat.whyForYou && (
                <div className="rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-hairline)] px-3 py-2 text-[11px] text-[var(--ink-primary)] leading-relaxed">
                  <span className="font-semibold text-[var(--accent-peacock)]">Why this applies to you: </span>
                  {cat.whyForYou}
                </div>
              )}

              <p className="text-xs sm:text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                {catI18n.detailedReading}
              </p>

              {lang === 'en' && cat.wins && cat.cautions && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-[var(--badge-benefic-bg)]/35 px-2.5 py-2 space-y-1">
                    <div className="font-semibold text-[var(--badge-benefic-ink)]">Green Lights</div>
                    {cat.wins.map((w, i) => (
                      <div key={i} className="text-[var(--ink-primary)]">✓ {w}</div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-[var(--badge-mixed-bg)]/40 px-2.5 py-2 space-y-1">
                    <div className="font-semibold text-[var(--badge-mixed-ink)]">Be Careful</div>
                    {cat.cautions.map((c, i) => (
                      <div key={i} className="text-[var(--ink-primary)]">! {c}</div>
                    ))}
                  </div>
                </div>
              )}

              <ul className="space-y-1 text-xs text-[var(--ink-muted)] list-disc pl-4">
                {catI18n.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
            );
          })}
        </div>
      </div>

      {/* Astrologer Details Section: Outer Transits, Quarters, Double Transit & Varshaphala */}
      {isScholar && (
        <>
          <div className="jyotish-card p-5 space-y-4">
            <div>
              <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)] flex items-center gap-2">
                <Compass className="w-5 h-5 text-[var(--accent-sindoor)]" />
                Major Planetary Transits in {targetYear} (Gochar Phala)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Slow-moving outer planets reshape your year’s overarching luck, responsibility, and breakthroughs based on their movement relative to your Moon &amp; Lagna.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {yr.majorTransits.map((mt) => {
                const mtI18n = localizeYearlyTransit(mt, lang);
                return (
                <div key={mt.planet} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-serif-display text-lg font-bold flex items-center gap-1.5" style={{ color: PLANET_META[mt.planet].color }}>
                      <span>{PLANET_META[mt.planet].symbol}</span>
                      <span>{tPlanet(mt.planet)} Transit</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {mt.spans.map((sp, i) => (
                        <span
                          key={i}
                          className={`px-2 py-0.5 rounded font-mono-tech text-[10px] font-semibold ${
                            sp.isFavorableFromMoon
                              ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          {tSign(sp.signIndex)} · H{sp.houseFromLagna} (Moon H{sp.houseFromMoon}) · SAV {sp.savBindus}
                          {sp.bavBindus !== undefined ? ` · BAV ${sp.bavBindus}/8` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="font-semibold text-[var(--ink-primary)]">{mtI18n.headline}</div>
                  <p className="text-[var(--ink-secondary)] leading-relaxed">{mtI18n.reading}</p>
                  <div className="rounded bg-[var(--bg-subtle)]/55 p-2 text-[11px] text-[var(--ink-muted)]">
                    <strong>Helpful Tip:</strong> {mtI18n.remedyNote}
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {yr.quarters.map((q) => {
              const qI18n = localizeYearlyQuarter(q, lang);
              return (
              <div key={q.quarter} className="jyotish-card p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--ink-primary)]">{q.quarter}</span>
                  <span className="font-mono-tech font-bold text-[var(--accent-peacock)]">{q.score}/100</span>
                </div>
                <div className="text-[11px] font-semibold text-[var(--accent-brass)]">{qI18n.theme}</div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">{qI18n.summary}</p>
                <div className="text-[11px] text-[var(--ink-muted)] pt-1">
                  <strong>Best Window:</strong> {qI18n.bestFor}
                </div>
              </div>
              );
            })}
            {(yr.varshaphalaFusion || yr.multiDashaConfluence || yr.doubleTransitHouses.length > 0) && (
              <div className="sm:col-span-2 lg:col-span-4 space-y-2 text-xs">
                {yr.doubleTransitHouses.length > 0 && (
                  <div className="rounded-lg border border-[var(--accent-peacock)]/40 bg-[var(--badge-benefic-bg)]/35 px-3.5 py-2.5 text-[var(--ink-primary)]">
                    <strong className="text-[var(--accent-peacock)]">Classical Double Transit Activation (Jupiter + Saturn):</strong>{' '}
                    House{yr.doubleTransitHouses.length > 1 ? 's' : ''} {yr.doubleTransitHouses.join(', ')} receive joint outer-planet delivery this year.
                  </div>
                )}
                {yr.varshaphalaFusion && (
                  <div className="rounded-lg border border-[var(--accent-brass)]/40 bg-[var(--bg-chart)] px-3.5 py-2 text-[var(--ink-primary)]">
                    <strong className="text-[var(--accent-brass)]">Tajika Varshaphala Fusion:</strong>{' '}
                    {yr.varshaphalaFusion.summary}
                  </div>
                )}
                {yr.multiDashaConfluence && (
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 px-3.5 py-2 text-[var(--ink-secondary)]">
                    <strong className="text-[var(--ink-primary)]">Multi-Dasha Confluence:</strong>{' '}
                    {yr.multiDashaConfluence.summary}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Review, Eclipse & Caution Windows */}
      {(yr.astronomicalAlerts.length > 0 || (yr.eclipseAlerts && yr.eclipseAlerts.length > 0)) && (
        <div className="jyotish-card p-4 space-y-2.5">
          <div>
            <h3 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
              {isScholar
                ? `Retrograde (Vakri), Eclipses & Tara Asta Windows in ${targetYear}`
                : `Dates to Slow Down & Double-Check Plans in ${targetYear}`}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              {isScholar
                ? 'Astronomical caution/review periods useful when scheduling major contracts, launches, or ceremonies.'
                : 'Helpful calendar windows for reviewing ongoing work or planning big celebrations with fewer last-minute surprises.'}
            </p>
          </div>
          {lang === 'en' && yr.eclipseAlerts && yr.eclipseAlerts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              {yr.eclipseAlerts.map((ec, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-[var(--accent-sindoor)]/30 bg-[var(--badge-mixed-bg)]/45 p-2.5 space-y-1"
                >
                  <div className="font-semibold text-[var(--accent-sindoor)]">
                    {ec.kind} Eclipse Window · {formatDateDMY(ec.date)}
                  </div>
                  <div className="text-[11px] text-[var(--ink-primary)]">{ec.guidance}</div>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {yr.astronomicalAlerts.map((al, idx) => {
              const alI18n = localizeYearlyAlert(al, lang);
              return (
              <div key={idx} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span style={{ color: PLANET_META[al.planet].color }}>
                    {isScholar
                      ? `${tPlanet(al.planet)} · ${alI18n.kind}`
                      : al.plainKind || alI18n.kind}
                  </span>
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--accent-sindoor)]">
                  {formatDateDMY(al.startDate)} → {formatDateDMY(al.endDate)}
                </div>
                <div className="text-[11px] text-[var(--ink-secondary)]">{alI18n.advice}</div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 12-Month Forecast */}
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              Month-by-Month Guide (Jan – Dec {targetYear})
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              {isScholar
                ? 'Calculated from exact monthly longitudes of Sun, Mars, Mercury, Venus, Jupiter & Saturn paired with your running Mahadasha/Antardasha.'
                : 'Click any month bar below to focus on a single month and see what it favors most.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setFocusedMonth(null)}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                focusedMonth === null
                  ? 'bg-[var(--accent-sindoor)] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
              }`}
            >
              All 12
            </button>
            {yr.months.map((m) => (
              <button
                key={m.month}
                type="button"
                onClick={() => setFocusedMonth(m.month)}
                className={`px-2 py-1 rounded text-xs font-mono-tech font-semibold cursor-pointer ${
                  focusedMonth === m.month
                    ? 'bg-[var(--accent-sindoor)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {m.shortName}
              </button>
            ))}
          </div>
        </div>

        {/* Visual 12-Month Score Bar */}
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end pt-2 pb-1">
          {yr.months.map((m) => (
            <button
              key={m.month}
              type="button"
              onClick={() => setFocusedMonth(focusedMonth === m.month ? null : m.month)}
              className="flex flex-col items-center gap-1 cursor-pointer group"
              title={`${m.monthName}: ${m.score}/100 (${m.rating})`}
            >
              <span className="font-mono-tech text-[10px] font-bold text-[var(--ink-secondary)]">
                {m.score}
              </span>
              <div className="w-full h-16 rounded-md bg-[var(--bg-subtle)] flex items-end overflow-hidden p-0.5">
                <div
                  className="w-full rounded-sm transition-all"
                  style={{
                    height: `${Math.max(20, m.score)}%`,
                    backgroundColor:
                      m.score >= 76
                        ? 'var(--accent-peacock)'
                        : m.score >= 62
                          ? 'var(--accent-brass)'
                          : 'var(--accent-sindoor)',
                  }}
                />
              </div>
              <span className="text-[10px] font-semibold text-[var(--ink-muted)] group-hover:text-[var(--ink-primary)]">
                {m.shortName}
              </span>
            </button>
          ))}
        </div>

        {/* Monthly Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {yr.months
            .filter((m) => focusedMonth === null || m.month === focusedMonth)
            .map((m) => {
              const mI18n = localizeYearlyMonthSummary(m, targetYear, lang);
              return (
              <div
                key={m.month}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3.5 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                      {mI18n.monthTitle}
                    </div>
                    {isScholar && (
                      <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                        {tPlanet(m.activeMD)} / {tPlanet(m.activeAD)} / {tPlanet(m.activePD)}
                      </div>
                    )}
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${ratingBadge(m.rating)}`}>
                    {m.score}/100 · {mI18n.rating}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[var(--accent-sindoor)]">
                    {lang === 'en' && m.headline ? m.headline : m.focusArea}
                  </div>
                  {m.hasEclipse && (
                    <span className="px-1.5 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)] text-[10px] font-semibold">
                      Eclipse Care
                    </span>
                  )}
                </div>

                {lang === 'en' && m.bestFor && m.watchOut && (
                  <div className="space-y-1 text-[11px]">
                    <div className="rounded bg-[var(--badge-benefic-bg)]/45 px-2 py-1 text-[var(--badge-benefic-ink)]">
                      <strong>Do:</strong> {m.bestFor}
                    </div>
                    <div className="rounded bg-[var(--badge-mixed-bg)]/45 px-2 py-1 text-[var(--badge-mixed-ink)]">
                      <strong>Avoid:</strong> {m.watchOut}
                    </div>
                  </div>
                )}

                {lang === 'en' && m.personalTrigger && (
                  <div className="rounded bg-[var(--bg-subtle)]/70 px-2 py-1 text-[11px] text-[var(--ink-primary)]">
                    <strong className="text-[var(--accent-peacock)]">Personal Note:</strong> {m.personalTrigger}
                  </div>
                )}

                {isScholar && (
                  <div className="flex flex-wrap gap-1.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">{tPlanet('Sun')} H{m.sunHouseLagna}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">{tPlanet('Mars')} H{m.marsHouseLagna}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">{tPlanet('Venus')} H{m.venusHouseLagna}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">{tPlanet('Jupiter')} M{m.jupiterHouseMoon}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">{tPlanet('Saturn')} M{m.saturnHouseMoon}</span>
                    {m.jupKakshya && (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--badge-benefic-bg)]/50 text-[var(--badge-benefic-ink)]">
                        Kakshya: {m.jupKakshya}
                      </span>
                    )}
                    {m.vedhaNotes && m.vedhaNotes.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]">
                        {m.vedhaNotes[0]}
                      </span>
                    )}
                  </div>
                )}

                <p className="text-[var(--ink-secondary)] leading-relaxed">{mI18n.summary}</p>
              </div>
              );
            })}
        </div>
      </div>

      {/* Annual Remedies / Simple Habits */}
      <div className="jyotish-card p-5 space-y-3">
        <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[var(--accent-peacock)]" />
          {isScholar
            ? `Recommended ${targetYear} Remedies & Harmonizers`
            : `Simple Everyday Habits to Support Your ${targetYear}`}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {yr.annualRemedies.map((rem) => (
            <div key={rem.planet} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3 space-y-1.5">
              {isScholar && (
                <div className="font-serif-display text-base font-bold text-[var(--accent-sindoor)]">
                  {tPlanet(rem.planet)}
                </div>
              )}
              <div className="font-medium text-[var(--ink-primary)]">{rem.reason}</div>
              <div className="text-[var(--ink-secondary)]"><strong>What to do:</strong> {rem.action}</div>
              {isScholar && (
                <div><strong>Mantra:</strong> <span className="italic">{rem.mantra}</span></div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
