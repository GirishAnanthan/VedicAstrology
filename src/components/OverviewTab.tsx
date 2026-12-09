import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, Download, Orbit, Sparkles } from 'lucide-react';
import type { KundaliChart, PlanetId, VargaId } from '../engine/types';
import { ALL_PLANETS, NAKSHATRAS, PLANET_META, VARGA_META } from '../engine/constants';
import { formatDMS } from '../engine/ephemeris';
import { buildKundaliChart } from '../engine/chartBuilder';
import { computeEffectivePlanetProfile } from '../engine/accuracyModifiers';
import { createRightNowPrashna } from '../data/sampleCharts';
import { LAGNA_PROFILES, getPlanetInHouseReading } from '../knowledge/interpretations';
import { getHouseLordPlacementReading } from '../knowledge/rulebooks';
import { useLang } from '../i18n/LanguageContext';
import { useReaderMode } from '../context/ReaderModeContext';
import { localizeHouseReadingText, localizePlanetConsiderationNarrative } from '../i18n/localizedNarrative';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';

interface OverviewTabProps {
  chart: KundaliChart;
  chartStyle: ChartStyle;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ chart, chartStyle }) => {
  const { lang, tTerm, tSign, tPlanet, tNakshatra, tDignity, tHouse, tVerdict, tVara, tVarga } = useLang();
  const { readerMode } = useReaderMode();
  const [secondaryVarga, setSecondaryVarga] = useState<VargaId>('D9');
  const [selectedHouse, setSelectedHouse] = useState<number>(1);
  const [showBhavaChalit, setShowBhavaChalit] = useState<boolean>(false);
  const [highlightedPlanet, setHighlightedPlanet] = useState<PlanetId | null>(null);
  const [showLiveTransits, setShowLiveTransits] = useState<boolean>(false);
  const d1ContainerRef = useRef<HTMLDivElement | null>(null);
  const vargaContainerRef = useRef<HTMLDivElement | null>(null);

  const liveTransitChart = useMemo(() => {
    if (!showLiveTransits) return null;
    const nowIn = createRightNowPrashna(
      chart.input.latitude,
      chart.input.longitude,
      chart.input.timezoneOffsetMinutes,
      chart.input.placeName
    );
    return buildKundaliChart({
      ...nowIn,
      ayanamsha: chart.input.ayanamsha,
      useTrueNode: chart.input.useTrueNode,
    });
  }, [showLiveTransits, chart.input]);

  const highlightedProfile = useMemo(
    () => (highlightedPlanet ? computeEffectivePlanetProfile(chart, highlightedPlanet) : null),
    [chart, highlightedPlanet]
  );

  const exportChartFile = (container: HTMLDivElement | null, label: string, format: 'svg' | 'png') => {
    const svgEl = container?.querySelector('svg');
    if (!svgEl) return;
    const cloned = svgEl.cloneNode(true) as SVGSVGElement;
    cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const serialized = new XMLSerializer().serializeToString(cloned);
    const safeName = `${chart.input.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}-${label.toLowerCase()}`;

    if (format === 'svg') {
      const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 960;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#fffdf8';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${safeName}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const selectedBhava = chart.bhavas[selectedHouse - 1];
  const lagnaMeta = LAGNA_PROFILES[chart.ascendant.signIndex];
  const moonNak = NAKSHATRAS[chart.planets.Moon.nakshatraIndex];
  const secVargaMeta = VARGA_META.find((v) => v.id === secondaryVarga);

  const englishHouseReading =
    getHouseLordPlacementReading(selectedHouse, selectedBhava.lordHouse, selectedBhava.lord) +
    (selectedBhava.occupants.length > 0
      ? ' ' + selectedBhava.occupants.map((p) => getPlanetInHouseReading(p, selectedHouse)).join(' ')
      : '');
  const selectedHouseReading = localizeHouseReadingText(chart, selectedHouse, englishHouseReading, lang);

  return (
    <div className="space-y-6">
      {chart.input.birthTimeUncertain && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--badge-mixed-bg)] px-4 py-3 text-xs text-[var(--badge-mixed-ink)] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Approximate Birth Time Mode:</strong> Your Moon sign, Nakshatra, Sun, Panchang, and Vimshottari Mahadasha remain highly reliable, while rising Lagna houses and fine D-9 divisions can shift if birth time varies by more than a few minutes. Use the <strong>BTR Assistant</strong> in Tools &amp; Vault to narrow down exact minutes.
          </div>
        </div>
      )}

      {/* Top Hero Strip: Lagna, Moon, Sun, Panchang Snapshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">{tTerm('risingSign')}</div>
          <div className="font-serif-display text-xl font-bold text-[var(--accent-sindoor)] mt-0.5">
            {tSign(chart.ascendant.signIndex)} {lang === 'en' ? `· ${chart.ascendant.signSanskrit}` : ''}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            {formatDMS(chart.ascendant.degreeInSign)} · {tNakshatra(chart.ascendant.nakshatraIndex)} P{chart.ascendant.nakshatraPada}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">
            {lang === 'en' ? lagnaMeta.archetype : `${tTerm('lord')}: ${tPlanet(chart.ascendant.lord)}`}
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">{tTerm('moonAndStar')}</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {tSign(chart.planets.Moon.signIndex)} · {tNakshatra(chart.planets.Moon.nakshatraIndex)}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            {tTerm('pada')} {chart.planets.Moon.nakshatraPada} · {tTerm('lord')}: {tPlanet(chart.planets.Moon.nakshatraLord)}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">
            {lang === 'en' ? `Mind & Emotions: ${moonNak.essence}` : `${tSign(chart.planets.Moon.signIndex)} (${tDignity(chart.planets.Moon.dignity)})`}
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">{tTerm('sunAndSoul')}</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {tSign(chart.planets.Sun.signIndex)} · {tPlanet(chart.jaiminiKarakas[0].planet)} (AK)
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            AL: {tSign(chart.specialLagnas.arudhaLagna)} · UL: {tSign(chart.specialLagnas.upapadaLagna)}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">
            {tTerm('lord')}: {tPlanet(chart.jaiminiKarakas[0].planet)}
          </div>
        </div>

        <div className="jyotish-card p-3.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">{tTerm('birthPanchang')}</div>
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)] mt-0.5">
            {tVerdict(chart.panchang.tithi.paksha)} {chart.panchang.tithi.name}
          </div>
          <div className="font-mono-tech text-xs text-[var(--ink-secondary)] mt-0.5">
            {tVara(chart.panchang.vara.name)} · {chart.panchang.yoga.name}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">
            {tVerdict(chart.panchang.yoga.quality)} · {chart.panchang.karana.name}
          </div>
        </div>
      </div>

      {/* Dual Charts: Rashi D-1 + Divisional Selector (default D-9 Navamsha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                {tTerm('mainBirthChart')}
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                {tTerm('clickHouseHint')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setShowLiveTransits((v) => !v)}
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                  showLiveTransits
                    ? 'border-[var(--accent-peacock)] bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                    : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
                title="Overlay current sky transits (T·) onto your natal D-1 chart"
              >
                <Orbit className="w-3 h-3" />
                {showLiveTransits ? 'Transits On' : 'Live Transits'}
              </button>
              <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                {chart.ayanamshaName.split(' ')[0]} {chart.ayanamshaValue.toFixed(2)}°
              </span>
              <button
                type="button"
                onClick={() => exportChartFile(d1ContainerRef.current, 'D1', 'png')}
                className="inline-flex items-center gap-0.5 rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Download D-1 chart as PNG image"
              >
                <Download className="w-2.5 h-2.5" />PNG
              </button>
              <button
                type="button"
                onClick={() => exportChartFile(d1ContainerRef.current, 'D1', 'svg')}
                className="inline-flex items-center gap-0.5 rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Download D-1 chart as vector SVG"
              >
                SVG
              </button>
            </div>
          </div>
          <div ref={d1ContainerRef}>
            <KundaliChartSVG
              chart={chart}
              varga="D1"
              style={chartStyle}
              selectedHouse={selectedHouse}
              onSelectHouse={setSelectedHouse}
              highlightedPlanet={highlightedPlanet}
              transitChart={liveTransitChart}
              title="Janma D-1"
            />
          </div>

          {/* Interactive Aspect Rays & Modifier Breakdown Bar */}
          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1 font-medium">
                <Sparkles className="w-3 h-3 text-[var(--accent-brass)]" />
                Inspect Planet Aspects &amp; Modifiers:
              </span>
              {highlightedPlanet && (
                <button
                  type="button"
                  onClick={() => setHighlightedPlanet(null)}
                  className="text-[10px] text-[var(--accent-sindoor)] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {ALL_PLANETS.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setHighlightedPlanet((cur) => (cur === pid ? null : pid))}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono-tech font-semibold cursor-pointer border transition-colors ${
                    highlightedPlanet === pid
                      ? 'border-[var(--accent-sindoor)] bg-[var(--accent-sindoor)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {PLANET_META[pid].symbol} {tPlanet(pid).slice(0, 3)}
                </button>
              ))}
            </div>
            {highlightedProfile && (
              <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-chart)] p-2.5 text-[11px] space-y-1">
                <div className="flex items-center justify-between font-semibold text-[var(--ink-primary)]">
                  <span>
                    {tPlanet(highlightedProfile.planet)} · Effective {highlightedProfile.effectiveScore}/10 ({highlightedProfile.label})
                  </span>
                  <span className="font-mono-tech text-[10px] text-[var(--accent-peacock)]">
                    D-9: {highlightedProfile.d9Dignity} · D-10: {highlightedProfile.d10Dignity}
                  </span>
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">
                  Aspects Houses [{chart.planets[highlightedProfile.planet].aspectsHouses.join(', ')}]. {highlightedProfile.modifierNote}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                {tVarga(secondaryVarga, secVargaMeta?.name || secondaryVarga)} ({secondaryVarga})
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                {secVargaMeta?.domain}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <select
                value={secondaryVarga}
                onChange={(e) => setSecondaryVarga(e.target.value as VargaId)}
                aria-label="Select Divisional Chart"
                className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 text-xs font-mono-tech text-[var(--ink-primary)]"
              >
                {VARGA_META.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} — {tVarga(v.id, v.name)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => exportChartFile(vargaContainerRef.current, secondaryVarga, 'png')}
                className="inline-flex items-center gap-0.5 rounded border border-[var(--border-hairline)] px-1.5 py-1 text-[10px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title={`Download ${secondaryVarga} chart as PNG image`}
              >
                PNG
              </button>
            </div>
          </div>
          <div ref={vargaContainerRef}>
            <KundaliChartSVG
              chart={chart}
              varga={secondaryVarga}
              style={chartStyle}
              title={secondaryVarga}
            />
          </div>
          <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
            <strong>{secondaryVarga}:</strong> {tSign(chart.vargas[secondaryVarga].ascendantSignIndex)} · {secVargaMeta?.domain}
          </p>
        </div>

        {/* Selected House Telemetry + Plain-English Explanation */}
        <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
            <div>
              <span className="text-xs font-mono-tech text-[var(--accent-sindoor)] font-semibold">
                {tTerm('house')} {selectedBhava.house} · {tHouse(selectedBhava.house)}
              </span>
              <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                {tSign(selectedBhava.signIndex)}
              </h3>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[var(--ink-muted)]">{tTerm('savPoints')}</div>
              <div className="font-mono-tech text-lg font-bold text-[var(--accent-peacock)]">
                {selectedBhava.savBindus}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md bg-[var(--bg-subtle)]/55 p-2">
              <span className="text-[var(--ink-muted)] block">{tTerm('lord')}</span>
              <span className="font-semibold text-[var(--ink-primary)]">
                {tPlanet(selectedBhava.lord)} ({tTerm('house')} {selectedBhava.lordHouse} · {tDignity(chart.planets[selectedBhava.lord].dignity)})
              </span>
            </div>
            <div className="rounded-md bg-[var(--bg-subtle)]/55 p-2">
              <span className="text-[var(--ink-muted)] block">{tTerm('bhavabalaTitle')}</span>
              <span className="font-mono-tech font-semibold text-[var(--ink-primary)]">
                {chart.bhavabala[selectedHouse - 1]?.totalRupas} Rupas · {selectedBhava.savBindus >= 29 ? tVerdict('Strong') : selectedBhava.savBindus >= 25 ? tVerdict('Balanced') : tVerdict('Developing')}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-[var(--bg-chart)] border border-[var(--border-hairline)] p-3 text-xs text-[var(--ink-secondary)] leading-relaxed">
            <strong className="text-[var(--ink-primary)] block mb-1">
              {tTerm('houseDetails')} ({tTerm('house')} {selectedHouse}):
            </strong>
            {selectedHouseReading}
          </div>

          <div className="text-xs space-y-1">
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">{tTerm('occupants')}: </span>
              <span className="text-[var(--ink-primary)]">
                {selectedBhava.occupants.length > 0 ? selectedBhava.occupants.map((p) => tPlanet(p)).join(', ') : tTerm('noneUnoccupied')}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--ink-secondary)]">Drishti: </span>
              <span className="text-[var(--ink-primary)]">
                {selectedBhava.aspectingPlanets.length > 0
                  ? selectedBhava.aspectingPlanets.map((p) => tPlanet(p)).join(', ')
                  : '—'}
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
              {tTerm('grahaTableTitle')}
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
              <th className="py-2 pr-3 font-semibold">{tTerm('planet')}</th>
              <th className="py-2 pr-3 font-semibold">{tTerm('sign')} &amp; {tTerm('degree')}</th>
              <th className="py-2 pr-3 font-semibold">{tTerm('house')}</th>
              {readerMode === 'scholar' && (
                <th className="py-2 pr-3 font-semibold">{tTerm('nakshatra')} / {tTerm('subLord')}</th>
              )}
              <th className="py-2 pr-3 font-semibold">{tTerm('dignity')}</th>
              <th className="py-2 font-semibold">{tTerm('summary')}</th>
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
                    {tPlanet(p.id)}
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
                    <div>{tSign(p.signIndex)}</div>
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
                  {readerMode === 'scholar' && (
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <div>
                        {tNakshatra(p.nakshatraIndex)} P{p.nakshatraPada}
                      </div>
                      <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                        {tPlanet(p.nakshatraLord)} · {tPlanet(p.subLord)}
                      </div>
                    </td>
                  )}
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
                      {tDignity(p.dignity)}
                    </span>
                    <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">
                      {p.functionalNature} · {p.baladiAvastha}
                    </div>
                  </td>
                  <td className="py-2.5 text-[var(--ink-secondary)] leading-relaxed max-w-md">
                    {localizePlanetConsiderationNarrative(
                      chart,
                      p.id,
                      getPlanetInHouseReading(p.id, p.houseWholeSign),
                      lang
                    )}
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
            {tTerm('upagrahasTitle')}
          </h4>
          <p className="text-xs text-[var(--ink-muted)]">
            {tTerm('birthPanchang')}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {chart.upagrahas.map((u) => (
              <div key={u.name} className="rounded-md bg-[var(--bg-subtle)]/50 p-2">
                <div className="font-semibold text-[var(--ink-primary)]">{u.name}</div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                  {tSign(u.signIndex)} · H{u.house}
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
