import React, { useMemo, useState } from 'react';
import type { DashaNode, KundaliChart } from '../engine/types';
import { PLANET_META } from '../engine/constants';
import {
  computeAshtottariDashas,
  computeKalachakraDashas,
  computeNarayanaDashas,
  computeSookshmaDashas,
} from '../engine/dashas';
import { birthInputToUTCDate } from '../engine/ephemeris';

interface DashasTabProps {
  chart: KundaliChart;
}

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export const DashasTab: React.FC<DashasTabProps> = ({ chart }) => {
  const [system, setSystem] = useState<
    'vimshottari' | 'yogini' | 'chara' | 'ashtottari' | 'kalachakra' | 'narayana'
  >('vimshottari');
  const [lookupDate, setLookupDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const targetMs = useMemo(() => {
    const parsed = new Date(`${lookupDate}T12:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? Date.now() : parsed.getTime();
  }, [lookupDate]);

  const defaultMD =
    chart.vimshottariDashas.find(
      (d) => targetMs >= d.startDate.getTime() && targetMs < d.endDate.getTime()
    ) || chart.vimshottariDashas[0];

  const [selectedMDIndex, setSelectedMDIndex] = useState<number>(() =>
    Math.max(0, chart.vimshottariDashas.indexOf(defaultMD))
  );
  const [selectedADIndex, setSelectedADIndex] = useState<number>(0);
  const [selectedPDIndex, setSelectedPDIndex] = useState<number>(0);

  const birthUtc = useMemo(() => birthInputToUTCDate(chart.input), [chart.input]);
  const ashtottariList = useMemo(
    () => computeAshtottariDashas(chart.planets.Moon.siderealLongitude, birthUtc, new Date(targetMs)),
    [chart.planets.Moon.siderealLongitude, birthUtc, targetMs]
  );
  const kalachakraList = useMemo(
    () => computeKalachakraDashas(chart.planets.Moon.siderealLongitude, birthUtc, new Date(targetMs)),
    [chart.planets.Moon.siderealLongitude, birthUtc, targetMs]
  );
  const narayanaList = useMemo(() => {
    const pSigns = Object.fromEntries(
      chart.planetList.map((p) => [p.id, p.signIndex])
    ) as Record<import('../engine/types').PlanetId, number>;
    return computeNarayanaDashas(chart.ascendant.signIndex, pSigns, birthUtc, new Date(targetMs));
  }, [chart.ascendant.signIndex, chart.planetList, birthUtc, targetMs]);

  const mdList = chart.vimshottariDashas;
  const activeMD = mdList[selectedMDIndex] || mdList[0];
  const adList = activeMD?.children || [];
  const activeAD = adList[selectedADIndex] || adList[0];
  const pdList = activeAD?.children || [];
  const activePD = pdList[selectedPDIndex] || pdList[0];
  const sdList = useMemo(
    () => (activePD ? computeSookshmaDashas(activePD, new Date(targetMs)) : []),
    [activePD, targetMs]
  );

  const jumpToDate = (dateStr: string) => {
    setLookupDate(dateStr);
    const ms = new Date(`${dateStr}T12:00:00Z`).getTime();
    if (Number.isNaN(ms)) return;
    const mdIdx = mdList.findIndex((m) => ms >= m.startDate.getTime() && ms < m.endDate.getTime());
    if (mdIdx >= 0) {
      setSelectedMDIndex(mdIdx);
      const ads = mdList[mdIdx].children || [];
      const adIdx = ads.findIndex((a) => ms >= a.startDate.getTime() && ms < a.endDate.getTime());
      if (adIdx >= 0) {
        setSelectedADIndex(adIdx);
        const pds = ads[adIdx].children || [];
        const pdIdx = pds.findIndex((p) => ms >= p.startDate.getTime() && ms < p.endDate.getTime());
        setSelectedPDIndex(Math.max(0, pdIdx));
      } else {
        setSelectedADIndex(0);
        setSelectedPDIndex(0);
      }
    }
  };

  // Current running chain for lookupDate
  const runningChain = useMemo(() => {
    const md = mdList.find((m) => targetMs >= m.startDate.getTime() && targetMs < m.endDate.getTime());
    const ad = md?.children?.find((a) => targetMs >= a.startDate.getTime() && targetMs < a.endDate.getTime());
    const pd = ad?.children?.find((p) => targetMs >= p.startDate.getTime() && targetMs < p.endDate.getTime());
    const sd = pd
      ? computeSookshmaDashas(pd, new Date(targetMs)).find(
          (s) => targetMs >= s.startDate.getTime() && targetMs < s.endDate.getTime()
        )
      : undefined;
    return { md, ad, pd, sd };
  }, [mdList, targetMs]);

  const isTargetNode = (n: DashaNode) =>
    targetMs >= n.startDate.getTime() && targetMs < n.endDate.getTime();

  return (
    <div className="space-y-5">
      {/* Controls & Running Dasha Banner */}
      <div className="jyotish-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['vimshottari', 'Vimshottari (120y)'],
              ['yogini', 'Yogini (36y)'],
              ['chara', 'Jaimini Chara'],
              ['ashtottari', 'Ashtottari (108y)'],
              ['kalachakra', 'Kalachakra'],
              ['narayana', 'Narayana Dasha'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSystem(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                system === id
                  ? 'bg-[var(--accent-sindoor)] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="text-[var(--ink-muted)] font-medium">Find Dasha on Date:</label>
          <input
            type="date"
            value={lookupDate}
            onChange={(e) => jumpToDate(e.target.value)}
            className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1 font-mono-tech text-xs text-[var(--ink-primary)]"
          />
        </div>
      </div>

      {runningChain.md && system === 'vimshottari' && (
        <div className="jyotish-plate p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-medium text-[var(--ink-muted)]">
              Active Vimshottari Hierarchy on {lookupDate}
            </div>
            <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
              {runningChain.md.planet} Mahadasha
              {runningChain.ad ? ` → ${runningChain.ad.planet} Antardasha` : ''}
              {runningChain.pd ? ` → ${runningChain.pd.planet} Pratyantardasha` : ''}
              {runningChain.sd ? ` → ${runningChain.sd.planet} Sookshma` : ''}
            </div>
          </div>
          {runningChain.sd && (
            <div className="font-mono-tech text-xs text-[var(--accent-peacock)] font-semibold">
              Sookshma Window: {fmtDate(runningChain.sd.startDate)} → {fmtDate(runningChain.sd.endDate)}
            </div>
          )}
        </div>
      )}

      {system === 'vimshottari' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Column 1: Mahadasha */}
          <div className="jyotish-card p-3.5 space-y-2">
            <h4 className="font-serif-display text-lg font-bold border-b border-[var(--border-hairline)] pb-1.5">
              1. Mahadasha
            </h4>
            <div className="space-y-1.5">
              {mdList.map((md, idx) => {
                const active = idx === selectedMDIndex;
                const current = isTargetNode(md);
                return (
                  <button
                    key={`${md.planet}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedMDIndex(idx);
                      setSelectedADIndex(0);
                      setSelectedPDIndex(0);
                    }}
                    className={`w-full text-left rounded-lg p-2.5 text-xs transition-colors cursor-pointer border ${
                      active
                        ? 'border-[var(--accent-sindoor)] bg-[color-mix(in_srgb,var(--accent-sindoor)_8%,transparent)]'
                        : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span style={{ color: PLANET_META[md.planet].color }}>
                        {PLANET_META[md.planet].symbol} {md.planet}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                        {md.years.toFixed(1)}y
                        {current && (
                          <span className="ml-1.5 px-1 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]">
                            Active
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                      {fmtDate(md.startDate)} → {fmtDate(md.endDate)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 2: Antardasha */}
          <div className="jyotish-card p-3.5 space-y-2">
            <h4 className="font-serif-display text-lg font-bold border-b border-[var(--border-hairline)] pb-1.5">
              2. Antardasha ({activeMD?.planet})
            </h4>
            <div className="space-y-1.5">
              {adList.map((ad, idx) => {
                const active = idx === selectedADIndex;
                const current = isTargetNode(ad);
                return (
                  <button
                    key={`${ad.planet}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedADIndex(idx);
                      setSelectedPDIndex(0);
                    }}
                    className={`w-full text-left rounded-lg p-2.5 text-xs transition-colors cursor-pointer border ${
                      active
                        ? 'border-[var(--accent-brass)] bg-[color-mix(in_srgb,var(--accent-brass)_10%,transparent)]'
                        : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>
                        {activeMD.planet} / {ad.planet}
                      </span>
                      {current && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] text-[10px]">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                      {fmtDate(ad.startDate)} → {fmtDate(ad.endDate)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 3: Pratyantardasha */}
          <div className="jyotish-card p-3.5 space-y-2">
            <h4 className="font-serif-display text-lg font-bold border-b border-[var(--border-hairline)] pb-1.5">
              3. Pratyantardasha ({activeAD?.planet})
            </h4>
            <div className="space-y-1.5">
              {pdList.map((pd, idx) => {
                const active = idx === selectedPDIndex;
                const current = isTargetNode(pd);
                return (
                  <button
                    key={`${pd.planet}-${idx}`}
                    type="button"
                    onClick={() => setSelectedPDIndex(idx)}
                    className={`w-full text-left rounded-lg p-2.5 text-xs transition-colors cursor-pointer border ${
                      active
                        ? 'border-[var(--accent-peacock)] bg-[color-mix(in_srgb,var(--accent-peacock)_10%,transparent)]'
                        : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>
                        {activeMD.planet}/{activeAD.planet}/{pd.planet}
                      </span>
                      {current && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] text-[10px]">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                      {fmtDate(pd.startDate)} → {fmtDate(pd.endDate)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 4: Sookshma Dasha */}
          <div className="jyotish-card p-3.5 space-y-2">
            <h4 className="font-serif-display text-lg font-bold border-b border-[var(--border-hairline)] pb-1.5">
              4. Sookshma ({activePD?.planet})
            </h4>
            <div className="space-y-1.5">
              {sdList.map((sd, idx) => {
                const current = isTargetNode(sd);
                return (
                  <div
                    key={`${sd.planet}-${idx}`}
                    className={`rounded-lg p-2.5 text-xs border ${
                      current
                        ? 'border-[var(--accent-peacock)] bg-[var(--badge-benefic-bg)]/50'
                        : 'border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>{sd.planet} Sookshma</span>
                      {current && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] text-[10px]">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                      {fmtDate(sd.startDate)} → {fmtDate(sd.endDate)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {system === 'yogini' && (
        <div className="jyotish-card p-4 overflow-x-auto">
          <h3 className="font-serif-display text-xl font-bold mb-3">
            Yogini Dasha (36-Year Cycle · Siddha / Sankata / Mangala)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {chart.yoginiDashas.slice(0, 16).map((y, idx) => {
              const active = targetMs >= y.startDate.getTime() && targetMs < y.endDate.getTime();
              return (
                <div
                  key={`${y.yogini}-${idx}`}
                  className={`rounded-lg p-3 border text-xs ${
                    active
                      ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                      : 'border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      {y.yogini} ({y.planet})
                    </span>
                    <span className="font-mono-tech">{y.years.toFixed(1)}y</span>
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                    {fmtDate(y.startDate)} → {fmtDate(y.endDate)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {system === 'chara' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 jyotish-card p-4">
            <h3 className="font-serif-display text-xl font-bold mb-3">
              Jaimini Chara Dasha (Sign-Based Periods)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {chart.charaDashas.map((c, idx) => {
                const active = targetMs >= c.startDate.getTime() && targetMs < c.endDate.getTime();
                return (
                  <div
                    key={`${c.signName}-${idx}`}
                    className={`rounded-lg p-3 border text-xs ${
                      active
                        ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                        : 'border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>
                        {c.signName} ({c.signSanskrit})
                      </span>
                      <span className="font-mono-tech">{c.years} yrs</span>
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                      {fmtDate(c.startDate)} → {fmtDate(c.endDate)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 jyotish-card p-4">
            <h3 className="font-serif-display text-xl font-bold mb-3">
              Jaimini Chara Karakas (Soul Significators)
            </h3>
            <div className="space-y-2">
              {chart.jaiminiKarakas.map((k) => (
                <div
                  key={k.karaka}
                  className="rounded-lg bg-[var(--bg-subtle)]/50 p-2.5 text-xs flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-[var(--ink-primary)]">
                      {k.karaka} · {k.fullName} — <span className="text-[var(--accent-sindoor)]">{k.planet}</span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">{k.meaning}</div>
                  </div>
                  <span className="font-mono-tech text-[11px] shrink-0 text-[var(--ink-secondary)]">
                    {k.degreeInSign.toFixed(2)}°
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {system === 'ashtottari' && (
        <div className="jyotish-card p-4">
          <h3 className="font-serif-display text-xl font-bold mb-3">
            Ashtottari Dasha (108-Year Nakshatra Cycle)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ashtottariList.map((a, idx) => (
              <div
                key={`${a.planet}-${idx}`}
                className={`rounded-lg p-3 border text-xs ${
                  a.isCurrent
                    ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>{a.planet}</span>
                  <span className="font-mono-tech">{a.years.toFixed(1)}y</span>
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                  {fmtDate(a.startDate)} → {fmtDate(a.endDate)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {system === 'kalachakra' && (
        <div className="jyotish-card p-4">
          <h3 className="font-serif-display text-xl font-bold mb-1">
            Kalachakra Dasha ({kalachakraList[0]?.group} Navamsha Sequence)
          </h3>
          <p className="text-xs text-[var(--ink-muted)] mb-3">
            Sign-based longevity and directional Dasha driven by the Moon’s exact Navamsha quarter
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {kalachakraList.map((k, idx) => (
              <div
                key={`${k.signName}-${idx}`}
                className={`rounded-lg p-3 border text-xs ${
                  k.isCurrent
                    ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>{k.signName}</span>
                  <span className="font-mono-tech">{k.years.toFixed(1)}y</span>
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                  {fmtDate(k.startDate)} → {fmtDate(k.endDate)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {system === 'narayana' && (
        <div className="jyotish-card p-4">
          <h3 className="font-serif-display text-xl font-bold mb-1">
            Narayana Dasha (Jaimini Padakrama Phalita)
          </h3>
          <p className="text-xs text-[var(--ink-muted)] mb-3">
            Rashi-based progression stepping by Movable (consecutive), Fixed (6th), or Dual (Kendra) leaps
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {narayanaList.map((n, idx) => (
              <div
                key={`${n.signName}-${idx}`}
                className={`rounded-lg p-3 border text-xs ${
                  n.isCurrent
                    ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>
                    {n.signName} ({n.signSanskrit})
                  </span>
                  <span className="font-mono-tech">{n.years}y</span>
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] mt-1">
                  {fmtDate(n.startDate)} → {fmtDate(n.endDate)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
