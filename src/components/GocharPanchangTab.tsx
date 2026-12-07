import React, { useMemo, useState } from 'react';
import type { BirthInput, KundaliChart } from '../engine/types';
import { PLANET_META } from '../engine/constants';
import { buildKundaliChart } from '../engine/chartBuilder';
import { formatDMS } from '../engine/ephemeris';
import { analyzeTransits } from '../engine/predictions';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';

interface GocharPanchangTabProps {
  natalChart: KundaliChart;
  chartStyle: ChartStyle;
}

export const GocharPanchangTab: React.FC<GocharPanchangTabProps> = ({
  natalChart,
  chartStyle,
}) => {
  const nowLocal = useMemo(() => {
    const offset = natalChart.input.timezoneOffsetMinutes;
    const d = new Date(Date.now() + offset * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
      time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
    };
  }, [natalChart.input.timezoneOffsetMinutes]);

  const [transitDate, setTransitDate] = useState(nowLocal.date);
  const [transitTime, setTransitTime] = useState(nowLocal.time);

  const transitChart = useMemo(() => {
    const tInput: BirthInput = {
      ...natalChart.input,
      id: 'transit-temp',
      name: 'Gochar Sky',
      date: transitDate,
      time: `${transitTime}:00`,
    };
    return buildKundaliChart(tInput);
  }, [natalChart.input, transitDate, transitTime]);

  const transitRows = useMemo(
    () => analyzeTransits(natalChart, transitChart),
    [natalChart, transitChart]
  );

  const p = transitChart.panchang;

  return (
    <div className="space-y-6">
      {/* Transit Date Controller + Sade Sati Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 jyotish-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-xl font-bold">
                Gochar Overlay (Transits on Natal D-1)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Teal T· markers show transiting planets over your natal chart
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 items-center text-xs">
            <input
              type="date"
              value={transitDate}
              onChange={(e) => setTransitDate(e.target.value)}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 font-mono-tech"
            />
            <input
              type="time"
              value={transitTime}
              onChange={(e) => setTransitTime(e.target.value)}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 font-mono-tech"
            />
            <button
              type="button"
              onClick={() => {
                setTransitDate(nowLocal.date);
                setTransitTime(nowLocal.time);
              }}
              className="px-2.5 py-1 rounded bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-medium hover:bg-[var(--border-hairline)] cursor-pointer"
            >
              Reset Now
            </button>
          </div>

          <KundaliChartSVG
            chart={natalChart}
            varga="D1"
            style={chartStyle === 'wheel' ? 'north' : chartStyle}
            transitChart={transitChart}
            title="Natal + Gochar"
          />
        </div>

        {/* Daily Panchang & Muhurta */}
        <div className="lg:col-span-7 space-y-4">
          <div className="jyotish-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
              <div>
                <h3 className="font-serif-display text-xl font-bold">
                  Drik Panchang & Muhurta ({transitDate})
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Calculated for {natalChart.input.placeName}
                </p>
              </div>
              <span className="font-mono-tech text-xs px-2 py-0.5 rounded bg-[var(--bg-subtle)]">
                Hora: {p.horaLord}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Vara (Weekday)</div>
                <div className="font-semibold text-sm">{p.vara.name} ({p.vara.sanskrit})</div>
                <div className="text-[11px] text-[var(--ink-muted)]">Lord: {p.vara.lord}</div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Tithi (Lunar Day)</div>
                <div className="font-semibold text-sm">{p.tithi.paksha} {p.tithi.name}</div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {p.tithi.percentRemaining}% left · {p.tithi.category}
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Nakshatra</div>
                <div className="font-semibold text-sm">{p.nakshatra.name} P{p.nakshatra.pada}</div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {p.nakshatra.percentRemaining}% left · {p.nakshatra.lord}
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Nitya Yoga</div>
                <div className="font-semibold text-sm">{p.yoga.name}</div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {p.yoga.quality} ({p.yoga.percentRemaining}%)
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Karana</div>
                <div className="font-semibold text-sm">{p.karana.name}</div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {p.karana.type} ({p.karana.percentRemaining}%)
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Sun / Moon Rise</div>
                <div className="font-mono-tech font-semibold text-sm">
                  {p.sunrise || '—'} / {p.sunset || '—'}
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  Moonrise: {p.moonrise || '—'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[var(--border-hairline)] text-xs">
              <div>
                <div className="text-[10px] text-[var(--accent-peacock)] font-semibold">Brahma Muhurta</div>
                <div className="font-mono-tech">{p.brahmaMuhurta || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--accent-peacock)] font-semibold">Abhijit Muhurta</div>
                <div className="font-mono-tech">{p.abhijitMuhurta || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--accent-sindoor)] font-semibold">Rahu Kalam</div>
                <div className="font-mono-tech">{p.rahuKalam || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--accent-sindoor)] font-semibold">Yamaganda</div>
                <div className="font-mono-tech">{p.yamaganda || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--ink-muted)] font-semibold">Gulika Kalam</div>
                <div className="font-mono-tech">{p.gulikaKalam || '—'}</div>
              </div>
            </div>
          </div>

          {/* Sade Sati Card */}
          <div className="jyotish-card p-4 border-l-4 border-l-[var(--accent-indigo)] space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="font-serif-display text-lg font-bold">
                Shani Sade Sati & Dhaiya Status
              </h4>
              <span
                className={`px-2 py-0.5 rounded text-xs font-semibold ${
                  natalChart.sadeSati.active
                    ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                    : 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                }`}
              >
                {natalChart.sadeSati.phase}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              {natalChart.sadeSati.interpretation}
            </p>
          </div>
        </div>
      </div>

      {/* Gochar Table */}
      <div className="jyotish-card p-4 overflow-x-auto">
        <h3 className="font-serif-display text-xl font-bold mb-2">
          Planetary Gochar (Transits from Natal Moon & Lagna with Vedha + Ashtakavarga)
        </h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
              <th className="py-2 pr-3">Planet</th>
              <th className="py-2 pr-3">Transit Sign & Deg</th>
              <th className="py-2 pr-3">From Moon</th>
              <th className="py-2 pr-3">From Lagna</th>
              <th className="py-2 pr-3">Vedha Status</th>
              <th className="py-2 pr-3">BAV / SAV</th>
              <th className="py-2">Interpretation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {transitRows.map((r) => (
              <tr key={r.planet} className="hover:bg-[var(--bg-subtle)]/35">
                <td className="py-2.5 pr-3 font-semibold" style={{ color: PLANET_META[r.planet].color }}>
                  {r.planet}
                </td>
                <td className="py-2.5 pr-3 font-mono-tech">
                  {r.transitSign} {formatDMS(r.transitDegree, false)}
                </td>
                <td className="py-2.5 pr-3 font-mono-tech">H{r.houseFromMoon}</td>
                <td className="py-2.5 pr-3 font-mono-tech">H{r.houseFromLagna}</td>
                <td className="py-2.5 pr-3">
                  {r.isFavorableFromMoon ? (
                    r.vedhaBlockedBy ? (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]">
                        Vedha by {r.vedhaBlockedBy}
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]">
                        Favorable Clear
                      </span>
                    )
                  ) : (
                    <span className="text-[var(--ink-muted)]">Neutral / Testing</span>
                  )}
                </td>
                <td className="py-2.5 pr-3 font-mono-tech">
                  {r.bavBindusInSign !== null ? `${r.bavBindusInSign}/8` : '—'} · {r.savBindusInSign}
                </td>
                <td className="py-2.5 text-[var(--ink-secondary)]">{r.interpretation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
