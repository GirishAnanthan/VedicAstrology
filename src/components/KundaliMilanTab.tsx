import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileDown, HeartHandshake, AlertTriangle } from 'lucide-react';
import type { BirthInput, KundaliChart } from '../engine/types';
import { buildKundaliChart } from '../engine/chartBuilder';
import { computeKundaliMilan } from '../engine/compatibility';
import { computeSynastryTimeline } from '../engine/synastryTimeline';
import { exportPrintableKundaliReport } from '../utils/pdfReport';
import { useLang } from '../i18n/LanguageContext';
import { useReaderMode } from '../context/ReaderModeContext';
import { localizeMilanSummary } from '../i18n/localizedNarrative';
import { formatDateDMY } from '../utils/dateFormat';

interface KundaliMilanTabProps {
  profiles: BirthInput[];
  activeChart: KundaliChart;
}

export const KundaliMilanTab: React.FC<KundaliMilanTabProps> = ({
  profiles,
  activeChart,
}) => {
  const { lang, tTerm, tSign, tNakshatra, tVerdict } = useLang();
  const { readerMode, setReaderMode } = useReaderMode();
  const isScholar = readerMode === 'scholar';
  const [showClassicalTables, setShowClassicalTables] = useState<boolean>(false);
  const [partner1Id, setPartner1Id] = useState<string>(activeChart.input.id || profiles[0].id!);
  const [partner2Id, setPartner2Id] = useState<string>(
    profiles.find((p) => p.id !== (activeChart.input.id || profiles[0].id))?.id || profiles[0].id!
  );

  const chart1 = useMemo(() => {
    const found = profiles.find((p) => p.id === partner1Id);
    return found ? buildKundaliChart(found) : activeChart;
  }, [profiles, partner1Id, activeChart]);

  const chart2 = useMemo(() => {
    const found = profiles.find((p) => p.id === partner2Id);
    return found ? buildKundaliChart(found) : activeChart;
  }, [profiles, partner2Id, activeChart]);

  const milan = useMemo(() => computeKundaliMilan(chart1, chart2), [chart1, chart2]);
  const synastry = useMemo(() => computeSynastryTimeline(chart1, chart2), [chart1, chart2]);

  return (
    <div className="space-y-6">
      {/* Selector Bar */}
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              {tTerm('milanTitle')}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Compares Moon Nakshatra, Rashi, Nadi, Bhakoot, Graha Maitri, and Mangal Dosha symmetry between any two saved profiles
            </p>
          </div>
          <div className="text-right space-y-1.5">
            <div className="font-mono-tech text-3xl font-bold text-[var(--accent-sindoor)]">
              {milan.totalPoints} <span className="text-base text-[var(--ink-muted)]">/ 36</span>
            </div>
            <div className="text-xs font-semibold text-[var(--accent-peacock)]">{tVerdict(milan.verdict)}</div>
            <div className="text-[11px] text-[var(--ink-muted)]">18+ is considered workable · 25+ is strong</div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setReaderMode('everyday')}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                    !isScholar ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Simple Language
                </button>
                <button
                  type="button"
                  onClick={() => setReaderMode('scholar')}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                    isScholar ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Astrologer Details
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportPrintableKundaliReport(chart1, {
                    sections: ['milan'],
                    partnerChart: chart2,
                    lang,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]/80 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                Export Milan PDF
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Partner 1 (Bride / Native A)
            </label>
            <select
              value={partner1Id}
              onChange={(e) => setPartner1Id(e.target.value)}
              className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatDateDMY(p.date)})
                </option>
              ))}
            </select>
            <div className="text-xs text-[var(--ink-muted)] mt-1.5 font-mono-tech">
              {tSign(chart1.ascendant.signIndex)} · {tSign(chart1.planets.Moon.signIndex)} ({tNakshatra(chart1.planets.Moon.nakshatraIndex)})
            </div>
          </div>

          <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
            <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
              Partner 2 (Groom / Native B)
            </label>
            <select
              value={partner2Id}
              onChange={(e) => setPartner2Id(e.target.value)}
              className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatDateDMY(p.date)})
                </option>
              ))}
            </select>
            <div className="text-xs text-[var(--ink-muted)] mt-1.5 font-mono-tech">
              {tSign(chart2.ascendant.signIndex)} · {tSign(chart2.planets.Moon.signIndex)} ({tNakshatra(chart2.planets.Moon.nakshatraIndex)})
            </div>
          </div>
        </div>
      </div>

      {/* Modern 4-Pillar Relationship Summary */}
      {(() => {
        const findK = (n: string) => milan.kootas.find((k) => k.name.toLowerCase().includes(n));
        const bhakoot = findK('bhakoot');
        const maitri = findK('maitri');
        const gana = findK('gana');
        const nadi = findK('nadi');
        const yoni = findK('yoni');

        const pct = (pts: number, max: number) => Math.round((pts / Math.max(1, max)) * 100);
        const emotionalPct = pct(
          (bhakoot?.points ?? 0) + (maitri?.points ?? 0),
          (bhakoot?.maxPoints ?? 7) + (maitri?.maxPoints ?? 5)
        );
        const commPct = pct(
          (maitri?.points ?? 0) + (gana?.points ?? 0),
          (maitri?.maxPoints ?? 5) + (gana?.maxPoints ?? 6)
        );
        const stabilityPct = pct(
          (nadi?.points ?? 0) + (yoni?.points ?? 0) + (milan.manglikCheck.compatible ? 4 : 1),
          (nadi?.maxPoints ?? 8) + (yoni?.maxPoints ?? 4) + 4
        );
        const bestYear = [...synastry].sort((a, b) => b.synergyScore - a.synergyScore)[0];

        return (
          <div className="jyotish-card p-5 space-y-4 border-l-4 border-l-[var(--accent-peacock)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-serif-display text-xl font-bold text-[var(--ink-primary)] flex items-center gap-2">
                  <HeartHandshake className="w-5 h-5 text-[var(--accent-sindoor)]" />
                  Relationship Overview: {chart1.input.name} &amp; {chart2.input.name}
                </h4>
                <p className="text-xs text-[var(--ink-muted)]">
                  Clear everyday summary of your emotional bond, communication style, stability, and practical watch-outs
                </p>
              </div>
              {bestYear && (
                <span className="px-2.5 py-1 rounded-full bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] text-xs font-semibold">
                  Peak Harmony Year: {bestYear.year} ({bestYear.synergyScore}%)
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between font-semibold text-[var(--ink-primary)]">
                  <span>Emotional Warmth</span>
                  <span className="font-mono-tech text-[var(--accent-peacock)]">{emotionalPct}%</span>
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">
                  {emotionalPct >= 70
                    ? 'Strong affection and natural emotional resonance keep you feeling understood and close.'
                    : 'Your emotional styles differ at times — gentle check-ins help keep feelings aligned.'}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between font-semibold text-[var(--ink-primary)]">
                  <span>Mindset &amp; Communication</span>
                  <span className="font-mono-tech text-[var(--accent-peacock)]">{commPct}%</span>
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">
                  {commPct >= 70
                    ? 'Shared curiosity and easy dialogue help you solve disagreements without lasting tension.'
                    : 'Allow each other space to process decisions differently before expecting instant agreement.'}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between font-semibold text-[var(--ink-primary)]">
                  <span>Long-Term Stability</span>
                  <span className="font-mono-tech text-[var(--accent-peacock)]">{stabilityPct}%</span>
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">
                  {milan.manglikCheck.compatible
                    ? 'Energy levels and practical life goals balance cleanly for steady long-term teamwork.'
                    : 'Build clear routines and share responsibilities fairly so differing drive levels stay supportive.'}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--badge-mixed-bg)]/40 p-3.5 space-y-1.5">
                <div className="font-semibold text-[var(--badge-mixed-ink)] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Practical Watch-Outs
                </div>
                <p className="text-[var(--ink-primary)] leading-relaxed">
                  {milan.totalPoints >= 25
                    ? 'Overall compatibility is high; protect quality couple time during busy career stretches.'
                    : milan.manglikCheck.compatible
                      ? 'Stay patient around financial priorities and family expectations, especially in slower years.'
                      : 'Practice calm listening when tempers rise — give big relationship talks time to cool.'}
                </p>
              </div>
            </div>

            {!isScholar && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowClassicalTables((s) => !s)}
                  className="text-xs font-semibold text-[var(--accent-indigo)] hover:underline cursor-pointer"
                >
                  {showClassicalTables
                    ? 'Hide Traditional Ashtakoota & Porutham Grid ▲'
                    : 'See Traditional 36-Point Ashtakoota & Porutham Breakdown ▼'}
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {(isScholar || showClassicalTables) && (
        <>
          {/* 8 Kootas Table */}
          <div className="jyotish-card p-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
                  <th className="py-2 pr-3">Koota</th>
                  <th className="py-2 pr-3">{chart1.input.name}</th>
                  <th className="py-2 pr-3">{chart2.input.name}</th>
                  <th className="py-2 pr-3">{tTerm('score')}</th>
                  <th className="py-2 pr-3">{tTerm('status')}</th>
                  <th className="py-2">{tTerm('summary')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {milan.kootas.map((k) => (
                  <tr key={k.name}>
                    <td className="py-2.5 pr-3 font-semibold">
                      {k.name} <span className="text-[var(--ink-muted)] font-normal">{k.sanskrit}</span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-tech">{k.person1Value}</td>
                    <td className="py-2.5 pr-3 font-mono-tech">{k.person2Value}</td>
                    <td className="py-2.5 pr-3 font-mono-tech font-bold">
                      {k.points} / {k.maxPoints}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          k.status === 'Excellent' || k.status === 'Good' || k.status === 'Cancelled'
                            ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                            : k.status === 'Dosha'
                              ? 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {k.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-[var(--ink-secondary)]">{k.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mangal Dosha, Papa Samya & Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="jyotish-card p-4 space-y-1.5">
              <h4 className="font-serif-display text-lg font-bold">{tTerm('manglikCheck')}</h4>
              <p className="text-xs text-[var(--ink-secondary)]">{milan.manglikCheck.note}</p>
            </div>
            <div className="jyotish-card p-4 space-y-1.5">
              <h4 className="font-serif-display text-lg font-bold">Papa Samya</h4>
              <p className="text-xs text-[var(--ink-secondary)]">{milan.papaSamya.note}</p>
            </div>
            <div className="jyotish-card p-4 space-y-1.5">
              <h4 className="font-serif-display text-lg font-bold">{tTerm('summary')}</h4>
              <p className="text-xs text-[var(--ink-secondary)]">{localizeMilanSummary(milan, chart1.input.name, chart2.input.name, lang)}</p>
            </div>
          </div>

          {/* South Indian Dashakoota (10 Porutham) */}
          <div className="jyotish-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-serif-display text-xl font-bold">
                {tTerm('dashakoota')}
              </h4>
              <span className="font-mono-tech text-sm font-bold text-[var(--accent-peacock)]">
                {milan.dashakoota.score} / {milan.dashakoota.maxScore} Matched
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              {milan.dashakoota.items.map((d) => (
                <div key={d.name} className="rounded-lg border border-[var(--border-hairline)] p-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-[var(--ink-primary)]">{d.name.split(' (')[0]}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        d.match
                          ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                          : 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                      }`}
                    >
                      {d.match ? 'Pass' : 'Watch'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">{d.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* 16-Year Relationship & Synastry Dasha Timeline */}
      {synastry.length > 0 && (
        <div className="jyotish-card p-4 space-y-3">
          <div>
            <h4 className="font-serif-display text-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-peacock)]" />
              {isScholar
                ? `Shared Relationship Timeline (Next ${synastry.length} Years · Combined Life Chapters)`
                : `Your Next ${synastry.length} Years Together`}
            </h4>
            <p className="text-xs text-[var(--ink-muted)]">
              {isScholar
                ? 'Overlays both partners’ Vimshottari chapters year by year to spot periods of peak harmony vs shared busyness'
                : 'Year-by-year forecast showing smoother seasons together versus busier periods needing extra patience'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {synastry.map((pt) => (
              <div key={pt.year} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech font-bold text-sm">{pt.year}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      pt.phaseLabel === 'Peak Harmony'
                        ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                        : pt.phaseLabel === 'Growth & Teamwork'
                          ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                          : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                    }`}
                  >
                    {pt.synergyScore}% · {pt.phaseLabel}
                  </span>
                </div>
                {isScholar && (
                  <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                    {pt.p1Chapter} + {pt.p2Chapter}
                  </div>
                )}
                <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">{pt.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
