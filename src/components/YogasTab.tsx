import React, { useMemo, useState } from 'react';
import type { KundaliChart, YogaMatch } from '../engine/types';

interface YogasTabProps {
  chart: KundaliChart;
}

export const YogasTab: React.FC<YogasTabProps> = ({ chart }) => {
  const [filter, setFilter] = useState<'All' | 'Benefic' | 'Dosha' | 'Raja'>('All');

  const filtered = useMemo(() => {
    return chart.yogas.filter((y) => {
      if (filter === 'All') return true;
      if (filter === 'Benefic') return y.polarity === 'Benefic';
      if (filter === 'Dosha')
        return y.polarity === 'Malefic' || y.polarity === 'Mixed' || y.polarity === 'Cancelled';
      return y.category === 'Raja Yoga' || y.category === 'Dhana Yoga' || y.category === 'Pancha Mahapurusha';
    });
  }, [chart.yogas, filter]);

  const badgeStyle = (y: YogaMatch) => {
    if (y.polarity === 'Benefic') return 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]';
    if (y.polarity === 'Malefic') return 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]';
    return 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]';
  };

  return (
    <div className="space-y-5">
      <div className="jyotish-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
            Classical Vedic Yogas & Dosha Bhanga Analysis ({chart.yogas.length} Detected)
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            Evaluated directly from Parashari planetary positions, Kendras, Trikonas, Shadbala, and cancellation rules
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Raja', 'Benefic', 'Dosha'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === f
                  ? 'bg-[var(--accent-sindoor)] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
              }`}
            >
              {f === 'Raja' ? 'Raja / Dhana / Mahapurusha' : f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((y) => (
          <div key={y.id} className="jyotish-card p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono-tech text-[var(--accent-brass)] font-semibold">
                  {y.category} · {y.sanskritName}
                </div>
                <h4 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                  {y.name}
                </h4>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${badgeStyle(y)}`}>
                  {y.polarity}
                </span>
                <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)] text-[11px] font-mono-tech">
                  {y.strength}
                </span>
              </div>
            </div>

            <div className="text-xs font-mono-tech text-[var(--ink-muted)] bg-[var(--bg-subtle)]/45 rounded px-2.5 py-1.5">
              {y.classicalRule}
            </div>

            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{y.interpretation}</p>

            {y.cancellationNote && (
              <div className="text-xs rounded bg-[var(--badge-benefic-bg)]/60 text-[var(--badge-benefic-ink)] px-2.5 py-1.5">
                <strong>Bhanga (Cancellation):</strong> {y.cancellationNote}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
