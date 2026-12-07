import React, { useState } from 'react';
import type { KundaliChart, VargaId } from '../engine/types';
import { NAKSHATRAS, PLANET_META, SIGNS, VARGA_META } from '../engine/constants';
import { formatDMS } from '../engine/ephemeris';
import { BHAVA_METADATA, LAGNA_PROFILES, getPlanetInHouseReading } from '../knowledge/interpretations';
import { getHouseLordPlacementReading } from '../knowledge/rulebooks';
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
  const lagnaMeta = LAGNA_PROFILES[chart.ascendant.signIndex];
  const moonNak = NAKSHATRAS[chart.planets.Moon.nakshatraIndex];
  const secVargaMeta = VARGA_META.find((v) => v.id === secondaryVarga);
  const secVargaAsc = SIGNS[chart.vargas[secondaryVarga].ascendantSignIndex];

  const selectedHouseReading =
    getHouseLordPlacementReading(selectedHouse, selectedBhava.lordHouse, selectedBhava.lord) +
    (selectedBhava.occupants.length > 0
      ? ' ' + selectedBhava.occupants.map((p) => getPlanetInHouseReading(p, selectedHouse)).join(' ')
      : '');

  return (
    <div className="space-y-6">
      {/* Top Hero Strip: Lagna, Moon, Sun, Panchang Snapshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">Rising Sign (Lagna)</div>
          <div className="font-serif-display text-xl font-bold text-[var(--accent-sindoor)] mt-0.5">
            {chart.ascendant.signName} · {chart.ascendant.signSanskrit}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            {formatDMS(chart.ascendant.degreeInSign)} · {chart.ascendant.nakshatraName} P{chart.ascendant.nakshatraPada}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">
            {lagnaMeta.archetype}
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">Moon Sign & Birth Star</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {chart.planets.Moon.signName} · {chart.planets.Moon.nakshatraName}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            Quarter (Pada) {chart.planets.Moon.nakshatraPada} · Ruled by {chart.planets.Moon.nakshatraLord}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">
            Mind & Emotions: {moonNak.essence}
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">Sun Sign & Soul Driver</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {chart.planets.Sun.signName} · {chart.jaiminiKarakas[0].planet} (AK)
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            Public Image: {SIGNS[chart.specialLagnas.arudhaLagna].name} · Marriage: {SIGNS[chart.specialLagnas.upapadaLagna].name}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">
            Core life purpose guided by {chart.jaiminiKarakas[0].planet}.
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">Birth Day Almanac (Panchang)</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {chart.panchang.tithi.paksha} {chart.panchang.tithi.name}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            {chart.panchang.vara.name} · {chart.panchang.yoga.name} Yoga
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">
            Yoga Quality: {chart.panchang.yoga.quality} · Karana: {chart.panchang.karana.name}
          </div>
        </div>
      </div>

      {/* Dual Charts: Rashi D-1 + Divisional Selector (default D-9 Navamsha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                Main Birth Chart (D-1)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Your overall life blueprint — click any house to read what it means
              </p>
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
                {secVargaMeta?.name} ({secondaryVarga})
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Focus: {secVargaMeta?.domain}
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
          <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
            <strong>How to read {secondaryVarga}:</strong> {secVargaAsc.name} rises here, coloring how {secVargaMeta?.domain.toLowerCase()} matures over your life. Planets repeated in the same sign as D-1 (marked ◈) act with extra consistency.
          </p>
        </div>

        {/* Selected House Telemetry + Plain-English Explanation */}
        <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
            <div>
              <span className="text-xs font-mono-tech text-[var(--accent-sindoor)] font-semibold">
                House {selectedBhava.house} · {selectedMeta.name}
              </span>
              <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                {SIGNS[selectedBhava.signIndex].name} ({SIGNS[selectedBhava.signIndex].sanskrit})
              </h3>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[var(--ink-muted)]">Support Score</div>
              <div className="font-mono-tech text-lg font-bold text-[var(--accent-peacock)]">
                {selectedBhava.savBindus} <span className="text-[10px] font-normal">pts</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md bg-[var(--bg-subtle)]/55 p-2">
              <span className="text-[var(--ink-muted)] block">Guiding Planet</span>
              <span className="font-semibold text-[var(--ink-primary)]">
                {selectedBhava.lord} in H{selectedBhava.lordHouse} ({chart.planets[selectedBhava.lord].dignity})
              </span>
            </div>
            <div className="rounded-md bg-[var(--bg-subtle)]/55 p-2">
              <span className="text-[var(--ink-muted)] block">House Strength</span>
              <span className="font-mono-tech font-semibold text-[var(--ink-primary)]">
                {chart.bhavabala[selectedHouse - 1]?.totalRupas} Rupas · {selectedBhava.savBindus >= 29 ? 'Strong' : selectedBhava.savBindus >= 25 ? 'Balanced' : 'Gentle'}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-[var(--bg-chart)] border border-[var(--border-hairline)] p-3 text-xs text-[var(--ink-secondary)] leading-relaxed">
            <strong className="text-[var(--ink-primary)] block mb-1">
              What House {selectedHouse} Means For You:
            </strong>
            {selectedHouseReading}
          </div>

          <div className="text-xs space-y-1">
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">Planets inside: </span>
              <span className="text-[var(--ink-primary)]">
                {selectedBhava.occupants.length > 0 ? selectedBhava.occupants.join(', ') : 'None (empty houses work through their guiding planet)'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">Planets influencing from afar: </span>
              <span className="text-[var(--ink-primary)]">
                {selectedBhava.aspectingPlanets.length > 0
                  ? selectedBhava.aspectingPlanets.join(', ')
                  : 'None'}
              </span>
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

      {/* Planetary Positions Table + Plain-English Meaning Column */}
      <div className="jyotish-card p-4 overflow-x-auto space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
              Planetary Placements & Plain-English Meanings
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              (R) Retrograde = inward/deep energy · (C) Combust = close to Sun · ◈ Vargottama = extra steady across charts · ★ Pushkara = fortunate degree
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={showBhavaChalit}
              onChange={(e) => setShowBhavaChalit(e.target.checked)}
              className="accent-[var(--accent-sindoor)]"
            />
            Show Bhava Chalit house shifts
          </label>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
              <th className="py-2 pr-3 font-semibold">Planet</th>
              <th className="py-2 pr-3 font-semibold">Sign & Degree</th>
              <th className="py-2 pr-3 font-semibold">House</th>
              <th className="py-2 pr-3 font-semibold">Birth Star / KP Sub</th>
              <th className="py-2 pr-3 font-semibold">Strength & Role</th>
              <th className="py-2 font-semibold">What It Brings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {chart.planetList.map((p) => {
              const shifted = p.houseBhavaChalit !== p.houseWholeSign;
              return (
                <tr key={p.id} className="hover:bg-[var(--bg-subtle)]/35 align-top">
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
                    <div className="font-mono-tech text-[10px] text-[var(--ink-muted)] mt-0.5">
                      {p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? '(R) ' : ''}
                      {p.isCombust ? `(C ${p.combustOrb}°) ` : ''}
                      {p.isVargottama ? '◈ ' : ''}
                      {p.isPushkaraNavamsha || p.isPushkaraBhaga ? '★ ' : ''}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <div>{p.signName}</div>
                    <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      {formatDMS(p.degreeInSign)}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tech whitespace-nowrap">
                    H{p.houseWholeSign}
                    {showBhavaChalit && shifted && (
                      <span className="block mt-0.5 px-1 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)] text-[10px]">
                        Chalit H{p.houseBhavaChalit}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <div>
                      {p.nakshatraName} P{p.nakshatraPada}
                    </div>
                    <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                      Star: {p.nakshatraLord} · Sub: {p.subLord}
                    </div>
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
                    <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">
                      {p.functionalNature} · {p.baladiAvastha}
                    </div>
                  </td>
                  <td className="py-2.5 text-[var(--ink-secondary)] leading-relaxed max-w-md">
                    {getPlanetInHouseReading(p.id, p.houseWholeSign)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Upagrahas & Astronomical Telemetry */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="jyotish-card p-4 space-y-2">
          <h4 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
            Sensitive Shadow Points (Upagrahas & Gulika)
          </h4>
          <p className="text-xs text-[var(--ink-muted)]">
            Subtle mathematical points showing where extra care, humility, or mindful routines protect your energy.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {chart.upagrahas.map((u) => (
              <div key={u.name} className="rounded-md bg-[var(--bg-subtle)]/50 p-2">
                <div className="font-semibold text-[var(--ink-primary)]">{u.name}</div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                  {SIGNS[u.signIndex].name} · H{u.house}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="jyotish-card p-4 space-y-2">
          <h4 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
            Birth Day Sky & Muhurta Summary
          </h4>
          <p className="text-xs text-[var(--ink-muted)]">
            Exact astronomical conditions at the moment and location of birth.
          </p>
          <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 text-xs">
            <div><span className="text-[var(--ink-muted)]">Sunrise / Sunset:</span> <span className="font-mono-tech">{chart.panchang.sunrise || '—'} / {chart.panchang.sunset || '—'}</span></div>
            <div><span className="text-[var(--ink-muted)]">Birth Hora Lord:</span> <span className="font-semibold">{chart.panchang.horaLord}</span></div>
            <div><span className="text-[var(--ink-muted)]">Midday Power Window:</span> <span className="font-mono-tech">{chart.panchang.abhijitMuhurta || '—'}</span></div>
            <div><span className="text-[var(--ink-muted)]">Rahu Kalam:</span> <span className="font-mono-tech">{chart.panchang.rahuKalam || '—'}</span></div>
            <div><span className="text-[var(--ink-muted)]">Julian Day (UT):</span> <span className="font-mono-tech">{chart.julianDayUT.toFixed(5)}</span></div>
            <div><span className="text-[var(--ink-muted)]">Sidereal Time:</span> <span className="font-mono-tech">{chart.siderealTimeHours.toFixed(3)} hrs</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};
