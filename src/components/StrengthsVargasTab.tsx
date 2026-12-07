import React, { useState } from 'react';
import type { KundaliChart, SevenPlanetId } from '../engine/types';
import { PLANET_META, SEVEN_PLANETS, SIGNS, VARGA_META } from '../engine/constants';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';

interface StrengthsVargasTabProps {
  chart: KundaliChart;
  chartStyle: ChartStyle;
}

export const StrengthsVargasTab: React.FC<StrengthsVargasTabProps> = ({ chart, chartStyle }) => {
  const [section, setSection] = useState<'shadbala' | 'ashtakavarga' | 'vargas'>('shadbala');
  const [selectedBAVPlanet, setSelectedBAVPlanet] = useState<SevenPlanetId>('Jupiter');

  return (
    <div className="space-y-5">
      <div className="jyotish-card p-3 flex flex-wrap gap-2">
        {[
          { id: 'shadbala', label: 'Shadbala & Bhavabala (6-Fold Strength)' },
          { id: 'ashtakavarga', label: 'Ashtakavarga (SAV 337 & BAV Matrices)' },
          { id: 'vargas', label: 'Shodashvarga (All 16 Charts D-1 to D-60)' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id as 'shadbala' | 'ashtakavarga' | 'vargas')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              section === item.id
                ? 'bg-[var(--accent-sindoor)] text-white'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === 'shadbala' && (
        <div className="space-y-5">
          {/* Shadbala Table */}
          <div className="jyotish-card p-4 overflow-x-auto">
            <h3 className="font-serif-display text-xl font-bold mb-1">
              Shadbala — Six-Fold Quantitative Planetary Strength (BPHS)
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mb-3">
              Values in Virupas (60 Virupas = 1 Rupa). Ratio ≥ 1.00 satisfies classical minimum strength.
            </p>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
                  <th className="py-2 pr-3">Planet</th>
                  <th className="py-2 pr-2">Sthana</th>
                  <th className="py-2 pr-2">Dig</th>
                  <th className="py-2 pr-2">Kala</th>
                  <th className="py-2 pr-2">Cheshta</th>
                  <th className="py-2 pr-2">Naisargika</th>
                  <th className="py-2 pr-2">Drik</th>
                  <th className="py-2 pr-3">Total (Rupas)</th>
                  <th className="py-2 pr-3">Required</th>
                  <th className="py-2 pr-3">Strength Ratio</th>
                  <th className="py-2">Ishta / Kashta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] font-mono-tech">
                {SEVEN_PLANETS.map((p) => {
                  const s = chart.shadbala[p];
                  const pct = Math.min(100, Math.round(s.ratio * 65));
                  return (
                    <tr key={p} className="hover:bg-[var(--bg-subtle)]/35">
                      <td className="py-2.5 pr-3 font-sans font-semibold" style={{ color: PLANET_META[p].color }}>
                        {p}
                      </td>
                      <td className="py-2.5 pr-2">{s.sthanaBala.total}</td>
                      <td className="py-2.5 pr-2">{s.digBala}</td>
                      <td className="py-2.5 pr-2">{s.kalaBala.total}</td>
                      <td className="py-2.5 pr-2">{s.cheshtaBala}</td>
                      <td className="py-2.5 pr-2">{s.naisargikaBala}</td>
                      <td className="py-2.5 pr-2">{s.drikBala}</td>
                      <td className="py-2.5 pr-3 font-bold text-[var(--ink-primary)]">
                        {s.totalRupas}R
                      </td>
                      <td className="py-2.5 pr-3 text-[var(--ink-muted)]">{s.requiredRupas}R</td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: s.isStrong
                                  ? 'var(--accent-peacock)'
                                  : 'var(--accent-sindoor)',
                              }}
                            />
                          </div>
                          <span className={s.isStrong ? 'text-[var(--accent-peacock)] font-semibold' : 'text-[var(--accent-sindoor)]'}>
                            {s.ratio.toFixed(2)}×
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5">
                        <span className="text-[var(--accent-peacock)]">{s.ishtaPhala}</span> /{' '}
                        <span className="text-[var(--accent-sindoor)]">{s.kashtaPhala}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bhava Bala + Vimshopaka Bala */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="jyotish-card p-4">
              <h4 className="font-serif-display text-lg font-bold mb-2">
                Bhava Bala (12-House Strength in Rupas)
              </h4>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs">
                {chart.bhavabala.map((b) => (
                  <div key={b.house} className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                    <div className="text-[var(--ink-muted)]">House {b.house}</div>
                    <div className="font-mono-tech text-base font-bold text-[var(--ink-primary)]">
                      {b.totalRupas}R
                    </div>
                    <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                      {b.totalVirupas} Virupas
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="jyotish-card p-4">
              <h4 className="font-serif-display text-lg font-bold mb-2">
                Vimshopaka Bala (Divisional Dignity Score / 20)
              </h4>
              <table className="w-full text-left text-xs font-mono-tech">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)] font-sans">
                    <th className="py-1.5">Planet</th>
                    <th className="py-1.5">Shadvarga</th>
                    <th className="py-1.5">Saptavarga</th>
                    <th className="py-1.5">Dashavarga</th>
                    <th className="py-1.5">Shodashvarga</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {SEVEN_PLANETS.map((p) => {
                    const v = chart.vimshopaka[p];
                    return (
                      <tr key={p}>
                        <td className="py-1.5 font-sans font-semibold">{p}</td>
                        <td className="py-1.5">{v.shadvarga}</td>
                        <td className="py-1.5">{v.saptavarga}</td>
                        <td className="py-1.5">{v.dashavarga}</td>
                        <td className="py-1.5 font-bold text-[var(--accent-peacock)]">{v.shodashvarga}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {section === 'ashtakavarga' && (
        <div className="space-y-5">
          {/* Sarvashtakavarga Grid */}
          <div className="jyotish-card p-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-serif-display text-xl font-bold">
                  Sarvashtakavarga (SAV) & Bhinna Ashtakavarga (Total = 337 Bindus)
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  SAV ≥ 30 indicates a strongly fortified house; 25–29 is balanced; &lt; 25 requires careful transit timing.
                </p>
              </div>
            </div>
            <table className="w-full text-center border-collapse text-xs font-mono-tech">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
                  <th className="py-2 text-left pr-3 font-sans">Planet / Total</th>
                  {SIGNS.map((s) => (
                    <th key={s.index} className="py-2 px-1">
                      <div>{s.sanskrit.slice(0, 3)}</div>
                      <div className="text-[10px] font-normal">
                        H{((s.index - chart.ascendant.signIndex + 12) % 12) + 1}
                      </div>
                    </th>
                  ))}
                  <th className="py-2 pl-2">Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {SEVEN_PLANETS.map((p) => {
                  const row = chart.ashtakavarga.bhinna[p];
                  const sum = row.reduce((a, b) => a + b, 0);
                  return (
                    <tr key={p} className="hover:bg-[var(--bg-subtle)]/30">
                      <td className="py-2 text-left pr-3 font-sans font-semibold">{p}</td>
                      {row.map((val, idx) => (
                        <td
                          key={idx}
                          className={`py-2 px-1 ${
                            val >= 5
                              ? 'text-[var(--accent-peacock)] font-bold'
                              : val <= 2
                                ? 'text-[var(--accent-sindoor)]'
                                : ''
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                      <td className="py-2 pl-2 font-bold">{sum}</td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-[var(--border-strong)] bg-[var(--bg-subtle)]/60 font-bold">
                  <td className="py-2.5 text-left pr-3 font-sans">SAV Total</td>
                  {chart.ashtakavarga.sarva.map((val, idx) => (
                    <td
                      key={idx}
                      className={`py-2.5 px-1 ${
                        val >= 30
                          ? 'text-[var(--accent-peacock)]'
                          : val < 25
                            ? 'text-[var(--accent-sindoor)]'
                            : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                  <td className="py-2.5 pl-2 text-[var(--accent-brass)]">
                    {chart.ashtakavarga.sarva.reduce((a, b) => a + b, 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Bhinna Matrix + Shodhana */}
          <div className="jyotish-card p-4 overflow-x-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-serif-display text-lg font-bold">
                Bhinna Ashtakavarga Contributor Matrix & Shodhana Reduction ({selectedBAVPlanet})
              </h4>
              <div className="flex flex-wrap gap-1">
                {SEVEN_PLANETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedBAVPlanet(p)}
                    className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                      selectedBAVPlanet === p
                        ? 'bg-[var(--accent-brass)] text-white font-semibold'
                        : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <table className="w-full text-center border-collapse text-xs font-mono-tech">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                  <th className="py-1.5 text-left pr-3 font-sans">Contributor</th>
                  {SIGNS.map((s) => (
                    <th key={s.index} className="py-1.5 px-1">{s.sanskrit.slice(0, 3)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Ascendant'] as const).map(
                  (c) => (
                    <tr key={c}>
                      <td className="py-1.5 text-left pr-3 font-sans font-medium">{c}</td>
                      {chart.ashtakavarga.bhinnaMatrices[selectedBAVPlanet][c].map((v, i) => (
                        <td key={i} className={v === 1 ? 'text-[var(--accent-peacock)] font-bold' : 'text-[var(--ink-muted)]/40'}>
                          {v}
                        </td>
                      ))}
                    </tr>
                  )
                )}
                <tr className="bg-[var(--bg-subtle)]/40 font-semibold">
                  <td className="py-1.5 text-left pr-3 font-sans">Trikona Shodhana</td>
                  {chart.ashtakavarga.trikonaReduced[selectedBAVPlanet].map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                </tr>
                <tr className="bg-[var(--bg-subtle)]/60 font-semibold">
                  <td className="py-1.5 text-left pr-3 font-sans">Ekadhipatya Shodhana</td>
                  {chart.ashtakavarga.ekadhipatyaReduced[selectedBAVPlanet].map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'vargas' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VARGA_META.map((v) => (
            <div key={v.id} className="jyotish-card p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-serif-display text-base font-bold text-[var(--ink-primary)]">
                    {v.id} · {v.name}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] truncate max-w-[210px]">
                    {v.domain}
                  </div>
                </div>
              </div>
              <KundaliChartSVG
                chart={chart}
                varga={v.id}
                style={chartStyle === 'wheel' ? 'north' : chartStyle}
                title={v.id}
                compact
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
