import React, { useMemo, useState } from 'react';
import type { KundaliChart } from '../engine/types';
import { computeVarshaphala } from '../engine/varshaphala';
import { formatDMS } from '../engine/ephemeris';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';
import { SudarshanaChakraSVG } from './SudarshanaChakraSVG';

interface VarshaphalaTabProps {
  chart: KundaliChart;
  chartStyle: ChartStyle;
}

export const VarshaphalaTab: React.FC<VarshaphalaTabProps> = ({ chart, chartStyle }) => {
  const birthYear = Number(chart.input.date.split('-')[0]) || 2000;
  const currentYear = new Date().getFullYear();
  const [targetYear, setTargetYear] = useState<number>(Math.max(birthYear, currentYear));

  const varsha = useMemo(() => computeVarshaphala(chart, targetYear), [chart, targetYear]);

  return (
    <div className="space-y-6">
      {/* Year Picker & Summary Header */}
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              Tajika Varshaphala (Annual Solar Return) & Sudarshana Chakra
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Exact moment the Sun returns to its natal sidereal degree ({formatDMS(chart.planets.Sun.degreeInSign)} {chart.planets.Sun.signName})
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setTargetYear((y) => Math.max(birthYear, y - 1))}
              className="px-2.5 py-1 rounded border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              ← Prev Year
            </button>
            <input
              type="number"
              min={birthYear}
              max={birthYear + 110}
              value={targetYear}
              onChange={(e) => setTargetYear(Math.max(birthYear, Number(e.target.value) || birthYear))}
              className="w-20 rounded border border-[var(--border-strong)] bg-[var(--bg-chart)] px-2 py-1 font-mono-tech text-center font-bold"
            />
            <button
              type="button"
              onClick={() => setTargetYear((y) => y + 1)}
              className="px-2.5 py-1 rounded border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Next Year →
            </button>
          </div>
        </div>

        <p className="text-sm text-[var(--ink-primary)] leading-relaxed">{varsha.annualSummary}</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
            <div className="text-[var(--ink-muted)]">Exact Solar Return Moment</div>
            <div className="font-mono-tech font-bold text-sm mt-0.5">
              {varsha.solarReturnDate} · {varsha.solarReturnTime}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">Age {varsha.ageAtReturn} Solar Year</div>
          </div>

          <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
            <div className="text-[var(--ink-muted)]">Muntha Placement</div>
            <div className="font-semibold text-sm text-[var(--accent-sindoor)] mt-0.5">
              {varsha.muntha.signName} · House {varsha.muntha.houseInVarsha}
            </div>
            <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
              Lord: {varsha.muntha.lord}
            </div>
          </div>

          <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
            <div className="text-[var(--ink-muted)]">Varshesha (Year Lord)</div>
            <div className="font-semibold text-sm text-[var(--accent-peacock)] mt-0.5">
              {varsha.varshesha.planet}
            </div>
            <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
              {varsha.varshesha.reason}
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-[var(--bg-chart)] border border-[var(--border-hairline)] p-3 text-xs text-[var(--ink-secondary)]">
          <strong>Year Lord Outlook: </strong>
          {varsha.varshesha.outlook}
        </div>
      </div>

      {/* Dual Charts: Annual Varshaphala Chart + Sudarshana Chakra */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="jyotish-card p-4 space-y-2">
          <h4 className="font-serif-display text-lg font-bold">
            Varshaphala Chart ({targetYear})
          </h4>
          <KundaliChartSVG
            chart={varsha.varshaChart}
            varga="D1"
            style={chartStyle === 'wheel' ? 'north' : chartStyle}
            title={`Varsha ${targetYear}`}
          />
        </div>

        <div className="jyotish-card p-4 space-y-2">
          <h4 className="font-serif-display text-lg font-bold">
            Sudarshana Chakra (Natal Lagna + Moon + Sun)
          </h4>
          <SudarshanaChakraSVG chart={chart} />
        </div>
      </div>

      {/* Mudda Dasha + Tajika Sahams */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 jyotish-card p-4 space-y-2.5">
          <h4 className="font-serif-display text-lg font-bold">
            Mudda Dasha (365-Day Annual Periods)
          </h4>
          <div className="space-y-1.5 text-xs">
            {varsha.muddaDashas.map((m, i) => (
              <div
                key={`${m.planet}-${i}`}
                className={`rounded-lg p-2.5 border flex items-center justify-between ${
                  m.isCurrent
                    ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div>
                  <span className="font-semibold">{m.planet}</span>
                  <span className="ml-2 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                    ({m.days}d)
                  </span>
                </div>
                <span className="font-mono-tech text-[11px]">
                  {m.startDate} → {m.endDate}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 jyotish-card p-4 space-y-3">
          <h4 className="font-serif-display text-lg font-bold">
            Tajika Sahams & Annual Yogas
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {varsha.sahams.map((s) => (
              <div key={s.name} className="rounded-lg bg-[var(--bg-subtle)]/50 p-2.5">
                <div className="flex items-center justify-between font-semibold">
                  <span>{s.name}</span>
                  <span className="font-mono-tech text-[var(--accent-sindoor)]">
                    {s.signName} · H{s.houseInVarsha}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">{s.meaning}</p>
              </div>
            ))}
          </div>

          {varsha.tajikaYogas.length > 0 && (
            <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--ink-secondary)]">
                Active Tajika Yogas (Ithasala / Easarpha):
              </div>
              {varsha.tajikaYogas.map((ty, idx) => (
                <div key={idx} className="text-xs text-[var(--ink-secondary)]">
                  <strong className="text-[var(--ink-primary)]">{ty.name}:</strong> {ty.interpretation}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
