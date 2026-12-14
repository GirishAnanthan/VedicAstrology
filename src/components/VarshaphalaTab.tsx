import React, { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import type { KundaliChart } from '../engine/types';
import { computeVarshaphala } from '../engine/varshaphala';
import { formatDMS } from '../engine/ephemeris';
import { BHAVA_METADATA, getPlanetInHouseReading } from '../knowledge/interpretations';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';
import { SudarshanaChakraSVG } from './SudarshanaChakraSVG';
import { exportPrintableKundaliReport } from '../utils/pdfReport';
import { useLang } from '../i18n/LanguageContext';
import { localizeVarshaSummary } from '../i18n/localizedNarrative';
import { formatDateDMY } from '../utils/dateFormat';

interface VarshaphalaTabProps {
  chart: KundaliChart;
  chartStyle: ChartStyle;
}

export const VarshaphalaTab: React.FC<VarshaphalaTabProps> = ({ chart, chartStyle }) => {
  const { lang, tTerm, tSign, tPlanet, tHouse, tDignity } = useLang();
  const birthYear = Number(chart.input.date.split('-')[0]) || 2000;
  const currentYear = new Date().getFullYear();
  const [targetYear, setTargetYear] = useState<number>(Math.max(birthYear, currentYear));

  const varsha = useMemo(() => computeVarshaphala(chart, targetYear), [chart, targetYear]);

  const muddaExplanation = (planet: keyof KundaliChart['planets']) => {
    const pos = varsha.varshaChart.planets[planet];
    if (lang !== 'en') {
      return `${tHouse(pos.houseWholeSign)} · ${tSign(pos.signIndex)} (${tDignity(pos.dignity)})`;
    }
    return `Focuses on ${BHAVA_METADATA[pos.houseWholeSign].themes.slice(0, 2).join(' and ').toLowerCase()} (${pos.dignity.toLowerCase()} in House ${pos.houseWholeSign}).`;
  };

  return (
    <div className="space-y-6">
      {/* Year Picker & Summary Header */}
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
              {tTerm('varshaphalaTitle')} ({targetYear})
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              {tSign(chart.planets.Sun.signIndex)} {formatDMS(chart.planets.Sun.degreeInSign)}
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
            <button
              type="button"
              onClick={() =>
                exportPrintableKundaliReport(chart, {
                  sections: ['varshaphala'],
                  varshaYear: targetYear,
                  chartStyle,
                  lang,
                })
              }
              className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 font-semibold text-[var(--ink-primary)] hover:opacity-90 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
              Varsha PDF
            </button>
          </div>
        </div>

        <p className="text-sm text-[var(--ink-primary)] leading-relaxed">{localizeVarshaSummary(varsha, lang)}</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
            <div className="text-[var(--ink-muted)]">{tTerm('solarReturn')}</div>
            <div className="font-mono-tech font-bold text-sm mt-0.5">
              {formatDateDMY(varsha.solarReturnDate)} · {varsha.solarReturnTime}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">Age {varsha.ageAtReturn}</div>
          </div>

          <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
            <div className="text-[var(--ink-muted)]">{tTerm('muntha')}</div>
            <div className="font-semibold text-sm text-[var(--accent-sindoor)] mt-0.5">
              {tSign(varsha.muntha.signIndex)} · {tTerm('house')} {varsha.muntha.houseInVarsha}
            </div>
            <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
              {tTerm('lord')}: {tPlanet(varsha.muntha.lord)}
            </div>
          </div>

          <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
            <div className="text-[var(--ink-muted)]">{tTerm('varshesha')}</div>
            <div className="font-semibold text-sm text-[var(--accent-peacock)] mt-0.5">
              {tPlanet(varsha.varshesha.planet)}
            </div>
            <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
              {varsha.varshesha.reason}
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-[var(--bg-chart)] border border-[var(--border-hairline)] p-3 text-xs text-[var(--ink-secondary)]">
          <strong>What This Means For {targetYear}: </strong>
          {varsha.varshesha.outlook}
        </div>
      </div>

      {/* Dual Charts: Annual Varshaphala Chart + Sudarshana Chakra */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="jyotish-card p-4 space-y-2.5">
          <div>
            <h4 className="font-serif-display text-lg font-bold">
              Varshaphala Chart ({targetYear})
            </h4>
            <p className="text-xs text-[var(--ink-muted)]">
              Annual rising sign is {varsha.varshaChart.ascendant.signName} — {getPlanetInHouseReading(varsha.varshaChart.ascendant.lord, varsha.varshaChart.planets[varsha.varshaChart.ascendant.lord].houseWholeSign)}
            </p>
          </div>
          <KundaliChartSVG
            chart={varsha.varshaChart}
            varga="D1"
            style={chartStyle === 'wheel' ? 'north' : chartStyle}
            title={`Varsha ${targetYear}`}
          />
        </div>

        <div className="jyotish-card p-4 space-y-2.5">
          <div>
            <h4 className="font-serif-display text-lg font-bold">
              Sudarshana Chakra (Body · Mind · Soul Together)
            </h4>
            <p className="text-xs text-[var(--ink-muted)]">
              Combines three views at once: Inner ring = Lagna ({chart.ascendant.signName}, physical life), Middle ring = Moon ({chart.planets.Moon.signName}, mind & emotions), Outer ring = Sun ({chart.planets.Sun.signName}, soul & career). When the same house aligns strongly in all three rings, results manifest clearly.
            </p>
          </div>
          <SudarshanaChakraSVG chart={chart} />
        </div>
      </div>

      {/* Mudda Dasha + Tajika Sahams */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 jyotish-card p-4 space-y-2.5">
          <div>
            <h4 className="font-serif-display text-lg font-bold">
              {tTerm('muddaDasha')}
            </h4>
            <p className="text-xs text-[var(--ink-muted)]">
              Breaks your {targetYear} solar year into 9 shorter chapters with exact themes.
            </p>
          </div>
          <div className="space-y-1.5 text-xs">
            {varsha.muddaDashas.map((m, i) => (
              <div
                key={`${m.planet}-${i}`}
                className={`rounded-lg p-2.5 border space-y-0.5 ${
                  m.isCurrent
                    ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold">{tPlanet(m.planet)}</span>
                    <span className="ml-2 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      ({m.days}d)
                    </span>
                  </div>
                  <span className="font-mono-tech text-[11px]">
                    {formatDateDMY(m.startDate)} → {formatDateDMY(m.endDate)}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--ink-secondary)]">
                  {muddaExplanation(m.planet)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 jyotish-card p-4 space-y-3">
          <div>
            <h4 className="font-serif-display text-lg font-bold">
              {tTerm('tajikaSahams')}
            </h4>
            <p className="text-xs text-[var(--ink-muted)]">
              Sensitive points calculated for {targetYear} showing which house areas activate fortune, work, wealth, marriage, and reputation.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {varsha.sahams.map((s) => (
              <div key={s.name} className="rounded-lg bg-[var(--bg-subtle)]/50 p-2.5">
                <div className="flex items-center justify-between font-semibold">
                  <span>{s.name}</span>
                  <span className="font-mono-tech text-[var(--accent-sindoor)]">
                    {tSign(s.signName)} · H{s.houseInVarsha}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">{s.meaning}</p>
              </div>
            ))}
          </div>

          {varsha.tajikaYogas.length > 0 && (
            <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--ink-secondary)]">
                Active Annual Planetary Combinations (Tajika Yogas):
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
