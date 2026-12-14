import React, { useMemo, useState } from 'react';
import type { KundaliChart, SevenPlanetId } from '../engine/types';
import { PLANET_META, SEVEN_PLANETS, SIGNS, VARGA_META } from '../engine/constants';
import { BHAVA_METADATA } from '../knowledge/interpretations';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';
import { useLang } from '../i18n/LanguageContext';

interface StrengthsVargasTabProps {
  chart: KundaliChart;
  chartStyle: ChartStyle;
}

export const StrengthsVargasTab: React.FC<StrengthsVargasTabProps> = ({ chart, chartStyle }) => {
  const { lang, tTerm, tPlanet, tSign, tHouse, tVerdict, tVarga } = useLang();
  const [section, setSection] = useState<'shadbala' | 'ashtakavarga' | 'vargas'>('shadbala');
  const [selectedBAVPlanet, setSelectedBAVPlanet] = useState<SevenPlanetId>('Jupiter');

  const shadbalaSummary = useMemo(() => {
    const sorted = [...SEVEN_PLANETS].sort(
      (a, b) => chart.shadbala[b].ratio - chart.shadbala[a].ratio
    );
    const strongest = sorted.slice(0, 2);
    const weakest = sorted.slice(-2);
    const sortedHouses = [...chart.bhavabala].sort((a, b) => b.totalRupas - a.totalRupas);
    return {
      strongest,
      weakest,
      topHouse: sortedHouses[0],
      softHouse: sortedHouses[sortedHouses.length - 1],
    };
  }, [chart]);

  const savHighlights = useMemo(() => {
    const houses = chart.bhavas.map((b) => ({
      house: b.house,
      sign: SIGNS[b.signIndex].name,
      bindus: b.savBindus,
      theme: BHAVA_METADATA[b.house].themes[0],
    }));
    const strong = houses.filter((h) => h.bindus >= 30);
    const gentle = houses.filter((h) => h.bindus < 25);
    return { strong, gentle };
  }, [chart]);

  return (
    <div className="space-y-5">
      <div className="jyotish-card p-3 flex flex-wrap gap-2">
        {[
          { id: 'shadbala', label: tTerm('shadbalaTitle') },
          { id: 'ashtakavarga', label: tTerm('ashtakavargaTitle') },
          { id: 'vargas', label: tTerm('shodashvargaTitle') },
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
          {/* Plain-English Shadbala Summary */}
          <div className="jyotish-card p-4 border-l-4 border-l-[var(--accent-peacock)] space-y-2">
            <h3 className="font-serif-display text-xl font-bold">
              What Your Strength Scores Reveal (Plain-English Summary)
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
              Your strongest, most dependable planets are{' '}
              <strong>{shadbalaSummary.strongest.join(' and ')}</strong> — their life themes come naturally and give reliable results.{' '}
              <strong>{shadbalaSummary.weakest.join(' and ')}</strong> carry softer scores, meaning their results improve steadily through patience and conscious habits.
              Among your 12 houses, <strong>House {shadbalaSummary.topHouse.house} ({BHAVA_METADATA[shadbalaSummary.topHouse.house].themes[0]})</strong> is your powerhouse ({shadbalaSummary.topHouse.totalRupas} Rupas), while{' '}
              <strong>House {shadbalaSummary.softHouse.house} ({BHAVA_METADATA[shadbalaSummary.softHouse.house].themes[0]})</strong> rewards extra planning.
            </p>
            <p className="text-xs text-[var(--ink-muted)]">
              <strong>Guide to Columns:</strong> Sthana = sign/house position strength · Dig = directional power · Kala = time-of-birth strength · Cheshta = motion/retrograde power · Naisargika = natural brightness · Drik = support from other planets’ aspects · Ishta/Kashta = auspicious vs testing delivery capacity.
            </p>
          </div>

          {/* Shadbala Table */}
          <div className="jyotish-card p-4 overflow-x-auto">
            <h3 className="font-serif-display text-xl font-bold mb-1">
              {tTerm('shadbalaTitle')}
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mb-3">
              {tPlanet(shadbalaSummary.strongest[0])}, {tPlanet(shadbalaSummary.strongest[1])} — {tTerm('house')} {shadbalaSummary.topHouse.house} ({tHouse(shadbalaSummary.topHouse.house)})
            </p>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
                  <th className="py-2 pr-3">{tTerm('planet')}</th>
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
            <div className="jyotish-card p-4 space-y-2">
              <h4 className="font-serif-display text-lg font-bold">
                {tTerm('bhavabalaTitle')}
              </h4>
              <p className="text-xs text-[var(--ink-muted)]">
                Rupas
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs">
                {chart.bhavabala.map((b) => (
                  <div key={b.house} className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                    <div className="text-[var(--ink-muted)]">
                      H{b.house} · {lang === 'en' ? BHAVA_METADATA[b.house].themes[0].split(' ')[0] : tHouse(b.house).split(' ')[0]}
                    </div>
                    <div className="font-mono-tech text-base font-bold text-[var(--ink-primary)]">
                      {b.totalRupas}R
                    </div>
                    <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                      {b.totalRupas >= 8 ? tVerdict('Strong') : b.totalRupas >= 6.5 ? tVerdict('Balanced') : tVerdict('Developing')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="jyotish-card p-4 space-y-2">
              <h4 className="font-serif-display text-lg font-bold">
                {tTerm('vimshopakaTitle')}
              </h4>
              <p className="text-xs text-[var(--ink-muted)]">
                Shodashvarga (/20)
              </p>
              <table className="w-full text-left text-xs font-mono-tech">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)] font-sans">
                    <th className="py-1.5">{tTerm('planet')}</th>
                    <th className="py-1.5">6</th>
                    <th className="py-1.5">7</th>
                    <th className="py-1.5">10</th>
                    <th className="py-1.5">16</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {SEVEN_PLANETS.map((p) => {
                    const v = chart.vimshopaka[p];
                    return (
                      <tr key={p}>
                        <td className="py-1.5 font-sans font-semibold">{tPlanet(p)}</td>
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

          {chart.krantisamya && chart.krantisamya.length > 0 && (
            <div className="jyotish-card p-4 space-y-2.5">
              <div>
                <h4 className="font-serif-display text-lg font-bold">
                  Declination Parallels (Krantisamya · ≤ 1.0° Orb)
                </h4>
                <p className="text-xs text-[var(--ink-muted)]">
                  Planets aligned on the same or opposite celestial declination strengthen or polarize each other across signs
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {chart.krantisamya.map((kp, idx) => (
                  <div key={idx} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 space-y-1">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-[var(--ink-primary)]">
                        {tPlanet(kp.planetA)} · {tPlanet(kp.planetB)}
                      </span>
                      <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--accent-peacock)]">
                        {kp.kind} · {kp.orb}°
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">{kp.interpretation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'ashtakavarga' && (
        <div className="space-y-5">
          {/* Plain-English Ashtakavarga Summary */}
          <div className="jyotish-card p-4 border-l-4 border-l-[var(--accent-brass)] space-y-2">
            <h3 className="font-serif-display text-xl font-bold">
              What Your 337 Ashtakavarga Points Mean
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
              Every birth chart has 337 total support points distributed across the 12 signs (average 28 per house).{' '}
              {savHighlights.strong.length > 0
                ? `Your strongest, best-supported zones are ${savHighlights.strong
                    .map((h) => `House ${h.house} (${h.theme}, ${h.bindus} pts)`)
                    .join(', ')} — when planets transit these signs, opportunities flow smoothly.`
                : 'Your points are evenly balanced across the 12 houses.'}{' '}
              {savHighlights.gentle.length > 0
                ? `Houses with under 25 points (${savHighlights.gentle
                    .map((h) => `H${h.house} ${h.theme}`)
                    .join(', ')}) benefit from patient planning during major transits.`
                : ''}
            </p>
          </div>

          <div className="jyotish-card p-4 overflow-x-auto">
            <h3 className="font-serif-display text-xl font-bold mb-1">
              {tTerm('ashtakavargaTitle')}
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mb-3">
              SAV ≥ 30 / BAV ≥ 5
            </p>
            <table className="w-full text-center border-collapse text-xs font-mono-tech">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
                  <th className="py-2 text-left pr-3 font-sans">{tTerm('planet')}</th>
                  {SIGNS.map((s) => (
                    <th key={s.index} className="py-2 px-1">
                      <div>{tSign(s.index).slice(0, 4)}</div>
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
              <div>
                <h4 className="font-serif-display text-lg font-bold">
                  Contributor Breakdown & Shodhana Reduction ({selectedBAVPlanet})
                </h4>
                <p className="text-xs text-[var(--ink-muted)]">
                  1 = supportive point contributed by that planet/Lagna. Trikona & Ekadhipatya Shodhana refine net strength after removing overlapping trine/dual-sign points.
                </p>
              </div>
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
        <div className="space-y-4">
          <div className="jyotish-card p-4 border-l-4 border-l-[var(--accent-indigo)] text-xs text-[var(--ink-secondary)]">
            <strong>How to Read Shodashvarga (16 Charts):</strong> Each divisional chart zooms into one specific area of life — for example, <strong>D-9 (Navamsha)</strong> shows marriage & inner strength, <strong>D-10 (Dashamsha)</strong> shows career & authority, <strong>D-4</strong> shows property & home, and <strong>D-24</strong> shows education. Planets in strong dignity or rising signs in these sub-charts confirm lasting success in that area.
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {VARGA_META.map((v) => {
              const vc = chart.vargas[v.id];
              const ascSignName = tSign(vc.ascendantSignIndex);
              const ascLord = tPlanet(SIGNS[vc.ascendantSignIndex].lord);
              return (
                <div key={v.id} className="jyotish-card p-3 space-y-2">
                  <div>
                    <div className="font-serif-display text-base font-bold text-[var(--ink-primary)]">
                      {v.id} · {tVarga(v.id, v.name)}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {v.domain}
                    </div>
                  </div>
                  <KundaliChartSVG
                    chart={chart}
                    varga={v.id}
                    style={chartStyle === 'wheel' ? 'north' : chartStyle}
                    title={v.id}
                    compact
                  />
                  <div className="text-[11px] text-[var(--ink-secondary)] pt-1 border-t border-[var(--border-hairline)]">
                    {tTerm('sign')}: <strong>{ascSignName}</strong> ({tTerm('lord')}: {ascLord})
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
