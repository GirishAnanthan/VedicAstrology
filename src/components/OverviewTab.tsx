import React, { useState } from 'react';
import type { KundaliChart, VargaId } from '../engine/types';
import { PLANET_META, SIGNS, VARGA_META } from '../engine/constants';
import { formatDMS } from '../engine/ephemeris';
import { BHAVA_METADATA } from '../knowledge/interpretations';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';

interface OverviewTabProps {
  chart: KundaliChart;
  chartStyle: ChartStyle;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ chart, chartStyle }) => {
  const [secondaryVarga, setSecondaryVarga] = useState<VargaId>('D9');
  const [selectedHouse, setSelectedHouse] = useState<number>(1);
  const [showBhavaChalit, setShowBhavaChalit] = useState<boolean>(false);

  const selectedBhava = chart.bhavas[selectedHouse - 1];
  const selectedMeta = BHAVA_METADATA[selectedHouse];

  return (
    <div className="space-y-6">
      {/* Top Hero Strip: Lagna, Moon, Sun, Panchang Snapshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">Lagna (Ascendant)</div>
          <div className="font-serif-display text-xl font-bold text-[var(--accent-sindoor)] mt-0.5">
            {chart.ascendant.signName} · {chart.ascendant.signSanskrit}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            {formatDMS(chart.ascendant.degreeInSign)} · {chart.ascendant.nakshatraName} P{chart.ascendant.nakshatraPada}
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">Janma Rashi (Moon)</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {chart.planets.Moon.signName} · {chart.planets.Moon.signSanskrit}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            {chart.planets.Moon.nakshatraName} Pada {chart.planets.Moon.nakshatraPada} ({chart.planets.Moon.nakshatraLord})
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">Surya (Sun) & Atmakaraka</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {chart.planets.Sun.signName} · AK: {chart.jaiminiKarakas[0].planet}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            AL: {SIGNS[chart.specialLagnas.arudhaLagna].sanskrit} · UL: {SIGNS[chart.specialLagnas.upapadaLagna].sanskrit}
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">Janma Panchang</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {chart.panchang.tithi.paksha} {chart.panchang.tithi.name}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            {chart.panchang.vara.sanskrit} · {chart.panchang.yoga.name} · {chart.panchang.karana.name}
          </div>
        </div>
      </div>

      {/* Dual Charts: Rashi D-1 + Divisional Selector (default D-9 Navamsha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                Lagna Kundali (D-1)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">Click any house to inspect details</p>
            </div>
            <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
              {chart.ayanamshaName.split(' ')[0]} {chart.ayanamshaValue.toFixed(2)}°
            </span>
          </div>
          <KundaliChartSVG
            chart={chart}
            varga="D1"
            style={chartStyle}
            selectedHouse={selectedHouse}
            onSelectHouse={setSelectedHouse}
            title="Janma D-1"
          />
        </div>

        <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                {VARGA_META.find((v) => v.id === secondaryVarga)?.name} ({secondaryVarga})
              </h3>
              <p className="text-xs text-[var(--ink-muted)] truncate max-w-[200px]">
                {VARGA_META.find((v) => v.id === secondaryVarga)?.domain}
              </p>
            </div>
            <select
              value={secondaryVarga}
              onChange={(e) => setSecondaryVarga(e.target.value as VargaId)}
              aria-label="Select Divisional Chart"
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 text-xs font-mono-tech text-[var(--ink-primary)]"
            >
              {VARGA_META.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} — {v.name}
                </option>
              ))}
            </select>
          </div>
          <KundaliChartSVG
            chart={chart}
            varga={secondaryVarga}
            style={chartStyle}
            title={secondaryVarga}
          />
        </div>

        {/* Selected House Telemetry Panel */}
        <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
            <div>
              <span className="text-xs font-mono-tech text-[var(--accent-sindoor)] font-semibold">
                House {selectedBhava.house} · {selectedMeta.sanskrit}
              </span>
              <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                {SIGNS[selectedBhava.signIndex].name} ({SIGNS[selectedBhava.signIndex].sanskrit})
              </h3>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[var(--ink-muted)]">SAV Bindus</div>
              <div className="font-mono-tech text-lg font-bold text-[var(--accent-peacock)]">
                {selectedBhava.savBindus}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md bg-[var(--bg-subtle)]/55 p-2">
              <span className="text-[var(--ink-muted)] block">Bhava Lord</span>
              <span className="font-semibold text-[var(--ink-primary)]">
                {selectedBhava.lord} in H{selectedBhava.lordHouse} ({chart.planets[selectedBhava.lord].dignity})
              </span>
            </div>
            <div className="rounded-md bg-[var(--bg-subtle)]/55 p-2">
              <span className="text-[var(--ink-muted)] block">Sripati Cusp & Strength</span>
              <span className="font-mono-tech font-semibold text-[var(--ink-primary)]">
                {formatDMS(selectedBhava.cuspLongitude, false)} · {chart.bhavabala[selectedHouse - 1]?.totalRupas}R
              </span>
            </div>
          </div>

          <div className="text-xs space-y-1.5">
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">Occupants: </span>
              <span className="text-[var(--ink-primary)]">
                {selectedBhava.occupants.length > 0 ? selectedBhava.occupants.join(', ') : 'Empty'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">Drishti (Aspects): </span>
              <span className="text-[var(--ink-primary)]">
                {selectedBhava.aspectingPlanets.length > 0
                  ? selectedBhava.aspectingPlanets.join(', ')
                  : 'None'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">Significations: </span>
              <span className="text-[var(--ink-muted)]">{selectedMeta.themes.join(' · ')}</span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">Karaka: </span>
              <span className="text-[var(--ink-muted)]">{selectedMeta.karaka}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap gap-1">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setSelectedHouse(h)}
                className={`w-7 h-7 rounded text-xs font-mono-tech font-semibold cursor-pointer transition-colors ${
                  selectedHouse === h
                    ? 'bg-[var(--accent-sindoor)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)]'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Planetary Positions Table */}
      <div className="jyotish-card p-4 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
              Graha Sphuta — Planetary Positions, Nakshatras & KP Sub-Lords
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Symbols: (R) Retrograde · (C) Combust · ◈ Vargottama · ★ Pushkara Navamsha/Bhaga
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={showBhavaChalit}
              onChange={(e) => setShowBhavaChalit(e.target.checked)}
              className="accent-[var(--accent-sindoor)]"
            />
            Highlight Sripati Bhava Chalit shifts
          </label>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
              <th className="py-2 pr-3 font-semibold">Graha</th>
              <th className="py-2 pr-3 font-semibold">Rashi (Sign)</th>
              <th className="py-2 pr-3 font-semibold">Degree</th>
              <th className="py-2 pr-3 font-semibold">House</th>
              <th className="py-2 pr-3 font-semibold">Nakshatra / Pada</th>
              <th className="py-2 pr-3 font-semibold">KP Sub</th>
              <th className="py-2 pr-3 font-semibold">Dignity & Role</th>
              <th className="py-2 pr-3 font-semibold">Avastha</th>
              <th className="py-2 font-semibold">Special Flags</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {chart.planetList.map((p) => {
              const shifted = p.houseBhavaChalit !== p.houseWholeSign;
              return (
                <tr key={p.id} className="hover:bg-[var(--bg-subtle)]/35">
                  <td className="py-2.5 pr-3 font-semibold whitespace-nowrap">
                    <span style={{ color: PLANET_META[p.id].color }} className="mr-1.5">
                      {PLANET_META[p.id].symbol}
                    </span>
                    {p.id}
                    {p.jaiminiKaraka && (
                      <span className="ml-1.5 font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--accent-brass)]">
                        {p.jaiminiKaraka}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    {p.signName} <span className="text-[var(--ink-muted)]">({p.signSanskrit})</span>
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tech whitespace-nowrap">
                    {formatDMS(p.degreeInSign)}
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tech whitespace-nowrap">
                    H{p.houseWholeSign}
                    {showBhavaChalit && shifted && (
                      <span className="ml-1 px-1 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)] text-[10px]">
                        Chalit H{p.houseBhavaChalit}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    {p.nakshatraName} P{p.nakshatraPada}{' '}
                    <span className="text-[var(--ink-muted)]">({p.nakshatraLord})</span>
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tech whitespace-nowrap text-[var(--ink-secondary)]">
                    {p.subLord} / {p.subSubLord}
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${
                        p.dignity === 'Exalted' || p.dignity === 'Moolatrikona' || p.dignity === 'Own Sign'
                          ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                          : p.dignity === 'Debilitated' || p.dignity === 'Great Enemy'
                            ? 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {p.dignity}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[var(--ink-muted)]">
                      {p.functionalNature}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap text-[var(--ink-muted)]">
                    {p.baladiAvastha} · {p.jagradadiAvastha}
                  </td>
                  <td className="py-2.5 whitespace-nowrap font-mono-tech text-[11px]">
                    {p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' && (
                      <span className="mr-1 px-1 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]">
                        (R)
                      </span>
                    )}
                    {p.isCombust && (
                      <span className="mr-1 px-1 py-0.5 rounded bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]">
                        (C {p.combustOrb}°)
                      </span>
                    )}
                    {p.isVargottama && (
                      <span className="mr-1 px-1 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]">
                        ◈ Vargottama
                      </span>
                    )}
                    {(p.isPushkaraNavamsha || p.isPushkaraBhaga) && (
                      <span className="mr-1 px-1 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]">
                        ★ Pushkara
                      </span>
                    )}
                    {p.isGandanta && (
                      <span className="mr-1 px-1 py-0.5 rounded bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]">
                        Gandanta
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Upagrahas & Astronomical Metadata */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="jyotish-card p-4">
          <h4 className="font-serif-display text-lg font-bold text-[var(--ink-primary)] mb-2">
            Upagrahas (Gulika / Mandi & Aprakash Grahas)
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {chart.upagrahas.map((u) => (
              <div key={u.name} className="rounded-md bg-[var(--bg-subtle)]/50 p-2">
                <div className="font-semibold text-[var(--ink-primary)]">{u.name}</div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                  {SIGNS[u.signIndex].sanskrit} {formatDMS(u.degreeInSign, false)} · H{u.house}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="jyotish-card p-4">
          <h4 className="font-serif-display text-lg font-bold text-[var(--ink-primary)] mb-2">
            Birth Panchang & Astronomical Telemetry
          </h4>
          <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 text-xs">
            <div><span className="text-[var(--ink-muted)]">Sunrise / Sunset:</span> <span className="font-mono-tech">{chart.panchang.sunrise || '—'} / {chart.panchang.sunset || '—'}</span></div>
            <div><span className="text-[var(--ink-muted)]">Planetary Hora:</span> <span className="font-semibold">{chart.panchang.horaLord}</span></div>
            <div><span className="text-[var(--ink-muted)]">Abhijit Muhurta:</span> <span className="font-mono-tech">{chart.panchang.abhijitMuhurta || '—'}</span></div>
            <div><span className="text-[var(--ink-muted)]">Rahu Kalam:</span> <span className="font-mono-tech">{chart.panchang.rahuKalam || '—'}</span></div>
            <div><span className="text-[var(--ink-muted)]">Julian Day (UT):</span> <span className="font-mono-tech">{chart.julianDayUT.toFixed(5)}</span></div>
            <div><span className="text-[var(--ink-muted)]">Sidereal Time:</span> <span className="font-mono-tech">{chart.siderealTimeHours.toFixed(3)} hrs</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};
