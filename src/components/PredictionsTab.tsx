import React, { useMemo, useState } from 'react';
import type { KundaliChart } from '../engine/types';
import { synthesizeChartReading } from '../engine/predictions';
import { getUpcomingTimelineForecast } from '../engine/enquiry';
import { LAGNA_PROFILES } from '../knowledge/interpretations';

interface PredictionsTabProps {
  chart: KundaliChart;
}

export const PredictionsTab: React.FC<PredictionsTabProps> = ({ chart }) => {
  const reading = useMemo(() => synthesizeChartReading(chart), [chart]);
  const timeline = useMemo(() => getUpcomingTimelineForecast(chart), [chart]);
  const lagnaProfile = LAGNA_PROFILES[chart.ascendant.signIndex];
  const [activeBhava, setActiveBhava] = useState<number>(1);
  const currentBhava = reading.bhavaReadings[activeBhava - 1];

  return (
    <div className="space-y-6">
      {/* Core Personality & Current Life Chapter */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 jyotish-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
            <div>
              <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
                Your Core Personality & Life Path
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                {lagnaProfile.title} · {lagnaProfile.archetype}
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] font-medium">
              Key Lucky Planets: {lagnaProfile.yogakaraka}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[var(--ink-primary)]">{reading.coreIdentity}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
            <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
              <div className="font-semibold text-[var(--accent-peacock)] mb-1">Natural Strengths</div>
              <p className="text-[var(--ink-secondary)]">{lagnaProfile.strengths}</p>
            </div>
            <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
              <div className="font-semibold text-[var(--accent-sindoor)] mb-1">Things to Watch Out For</div>
              <p className="text-[var(--ink-secondary)]">{lagnaProfile.watchouts}</p>
            </div>
          </div>
        </div>

        {/* Active Life Chapter */}
        {reading.activeDasha && (
          <div className="jyotish-card p-5 space-y-3 border-l-4 border-l-[var(--accent-brass)]">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                Your Current Life Chapter
              </h3>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]">
                {reading.activeDasha.combinedTone}
              </span>
            </div>
            <div className="font-mono-tech text-xs font-semibold text-[var(--accent-sindoor)]">
              Main Theme: {reading.activeDasha.mahadasha.planet}
              {reading.activeDasha.antardasha ? ` · Sub-Theme: ${reading.activeDasha.antardasha.planet}` : ''}
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              {reading.activeDasha.mdAnalysis}
            </p>
            {reading.activeDasha.adAnalysis && (
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                {reading.activeDasha.adAnalysis}
              </p>
            )}
            <p className="text-xs text-[var(--ink-muted)] italic">
              {reading.activeDasha.relationshipNote}
            </p>
            <div className="rounded-md bg-[var(--bg-subtle)]/65 p-2.5 text-xs text-[var(--ink-primary)]">
              <span className="font-semibold">Practical Advice: </span>
              {reading.activeDasha.actionGuidance}
            </div>
          </div>
        )}
      </div>

      {/* 6 Life Domains */}
      <div>
        <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)] mb-3">
          Life Predictions by Area
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reading.domains.map((dom) => (
            <div key={dom.id} className="jyotish-card p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <h4 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                      {dom.title}
                    </h4>
                    <div className="text-[11px] text-[var(--ink-muted)]">{dom.sanskrit}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded text-[11px] font-semibold ${
                      dom.rating === 'Exceptional' || dom.rating === 'Strong'
                        ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                        : dom.rating === 'Balanced'
                          ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                          : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                    }`}
                  >
                    {dom.rating}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{dom.summary}</p>
              </div>
              <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap gap-1.5">
                {dom.keyFactors.map((kf, i) => (
                  <span
                    key={i}
                    className="text-[10px] px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
                  >
                    {kf}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6-Year Upcoming Timeline Forecast */}
      {timeline.length > 0 && (
        <div className="jyotish-card p-5 space-y-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              What’s Ahead: Next 6 Years Timeline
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
                    {m.outlook}
                  </span>
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-primary)]">
                  {m.startDate} → {m.endDate}
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">{m.narrative}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 12 Areas of Life Explorer */}
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              12 Areas of Life — Detailed Breakdown
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Select any house below to see how your chart shapes that part of life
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
                {currentBhava.sanskrit} · {currentBhava.signName} Sign
              </span>
              <h4 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                {currentBhava.title}
              </h4>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] font-semibold">
                {currentBhava.strengthLabel}
              </span>
            </div>
          </div>
          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
            {currentBhava.synthesis}
          </p>
        </div>
      </div>

      {/* Helpful Daily Practices & Remedies */}
      <div className="jyotish-card p-5 space-y-3">
        <div>
          <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
            Helpful Daily Habits & Remedies
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            Simple, safe ways to strengthen your supportive planets and ease challenging phases
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {reading.upayas.map((u) => (
            <div key={u.planet} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                  Aligning with {u.planet}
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
                <div><strong>Daily Habit:</strong> {u.remedy.lifestyle}</div>
                <div><strong>Kindness / Charity:</strong> {u.remedy.daan}</div>
                <div><strong>Prayer / Mantra:</strong> <span className="italic">{u.remedy.beejMantra}</span></div>
                <div><strong>Gemstone Guidance:</strong> {u.gemstoneNote}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
