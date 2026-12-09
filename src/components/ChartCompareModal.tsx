import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import type { KundaliChart, VargaId } from '../engine/types';
import { ALL_PLANETS } from '../engine/constants';
import { buildKundaliChart } from '../engine/chartBuilder';
import { createRightNowPrashna } from '../data/sampleCharts';
import { useLang } from '../i18n/LanguageContext';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';

interface ChartCompareModalProps {
  open: boolean;
  chart: KundaliChart;
  chartStyle: ChartStyle;
  onClose: () => void;
}

export const ChartCompareModal: React.FC<ChartCompareModalProps> = ({
  open,
  chart,
  chartStyle,
  onClose,
}) => {
  const { tPlanet, tSign, tDignity } = useLang();
  const [rightMode, setRightMode] = useState<'D9' | 'D10' | 'D4' | 'transit'>('D9');

  const transitChart = useMemo(() => {
    if (!open || rightMode !== 'transit') return null;
    const nowInput = createRightNowPrashna(
      chart.input.latitude,
      chart.input.longitude,
      chart.input.timezoneOffsetMinutes,
      chart.input.placeName
    );
    return buildKundaliChart({
      ...nowInput,
      ayanamsha: chart.input.ayanamsha,
      useTrueNode: chart.input.useTrueNode,
    });
  }, [open, rightMode, chart.input]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="jyotish-card w-full max-w-5xl max-h-[92vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-[var(--accent-sindoor)]" />
            <div>
              <h2 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
                Side-by-Side Chart Comparison
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Compare {chart.input.name}’s Natal Rashi (D-1) alongside divisional charts or live sky transits
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={rightMode}
              onChange={(e) => setRightMode(e.target.value as 'D9' | 'D10' | 'D4' | 'transit')}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
            >
              <option value="D9">Navamsha (D-9 · Marriage & Soul Strength)</option>
              <option value="D10">Dashamsha (D-10 · Career & Status)</option>
              <option value="D4">Chaturthamsha (D-4 · Assets & Home)</option>
              <option value="transit">Current Sky (Gochar Overlay)</option>
            </select>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)] cursor-pointer"
              aria-label="Close comparison"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          <div className="jyotish-plate p-3 space-y-2">
            <div className="text-xs font-semibold text-[var(--accent-sindoor)]">
              Natal Birth Chart (D-1) · Asc {tSign(chart.ascendant.signIndex)}
            </div>
            <KundaliChartSVG
              chart={chart}
              varga="D1"
              style={chartStyle}
              transitChart={rightMode === 'transit' ? transitChart : null}
              title="Natal D-1"
            />
          </div>

          <div className="jyotish-plate p-3 space-y-2">
            <div className="text-xs font-semibold text-[var(--accent-peacock)]">
              {rightMode === 'transit' && transitChart
                ? `Current Sky Chart · Asc ${tSign(transitChart.ascendant.signIndex)}`
                : `${rightMode} Sub-Chart · Asc ${tSign(chart.vargas[rightMode as VargaId].ascendantSignIndex)}`}
            </div>
            <KundaliChartSVG
              chart={rightMode === 'transit' && transitChart ? transitChart : chart}
              varga={rightMode === 'transit' ? 'D1' : (rightMode as VargaId)}
              style={chartStyle}
              title={rightMode === 'transit' ? 'Live Gochar' : rightMode}
            />
          </div>
        </div>

        {/* Comparison Matrix */}
        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--bg-subtle)]/60 border-b border-[var(--border-hairline)] text-[11px] text-[var(--ink-muted)]">
                <th className="py-2 px-3">Planet</th>
                <th className="py-2 px-3">D-1 Sign & House</th>
                <th className="py-2 px-3">D-1 Dignity</th>
                <th className="py-2 px-3">
                  {rightMode === 'transit' ? 'Current Sky Sign (House from Moon)' : `${rightMode} Sign`}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]/60">
              {ALL_PLANETS.map((pid) => {
                const nat = chart.planets[pid];
                let rightText = '';
                if (rightMode === 'transit' && transitChart) {
                  const tr = transitChart.planets[pid];
                  const hFromMoon = ((tr.signIndex - chart.planets.Moon.signIndex + 12) % 12) + 1;
                  rightText = `${tSign(tr.signIndex)} (H${hFromMoon} from Moon)`;
                } else {
                  const vSign = chart.vargas[rightMode as VargaId].planetSigns[pid];
                  rightText = `${tSign(vSign)}${vSign === nat.signIndex ? ' · Vargottama' : ''}`;
                }
                return (
                  <tr key={pid}>
                    <td className="py-2 px-3 font-semibold text-[var(--ink-primary)]">{tPlanet(pid)}</td>
                    <td className="py-2 px-3 text-[var(--ink-secondary)]">
                      {tSign(nat.signIndex)} (H{nat.houseWholeSign})
                    </td>
                    <td className="py-2 px-3 text-[var(--ink-muted)]">{tDignity(nat.dignity)}</td>
                    <td className="py-2 px-3 font-medium text-[var(--accent-peacock)]">{rightText}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
