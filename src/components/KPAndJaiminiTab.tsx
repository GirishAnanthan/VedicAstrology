import React, { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import type { KundaliChart } from '../engine/types';
import { SIGNS } from '../engine/constants';
import { formatDMS } from '../engine/ephemeris';
import { computeKPAnalysis, getKPHorary249Longitude } from '../engine/kp';
import { computeJaiminiAnalysis } from '../engine/jaimini';
import { BHAVA_METADATA } from '../knowledge/interpretations';
import { exportPrintableKundaliReport } from '../utils/pdfReport';
import { useLang } from '../i18n/LanguageContext';

interface KPAndJaiminiTabProps {
  chart: KundaliChart;
}

export const KPAndJaiminiTab: React.FC<KPAndJaiminiTabProps> = ({ chart }) => {
  const { lang, tTerm, tSign, tPlanet } = useLang();
  const [tradition, setTradition] = useState<'kp' | 'jaimini'>('kp');
  const [useHorary, setUseHorary] = useState(false);
  const [horaryNum, setHoraryNum] = useState<number>(108);

  const kp = useMemo(
    () => computeKPAnalysis(chart, useHorary ? horaryNum : undefined),
    [chart, useHorary, horaryNum]
  );
  const horaryMeta = useMemo(() => getKPHorary249Longitude(horaryNum), [horaryNum]);
  const jaimini = useMemo(() => computeJaiminiAnalysis(chart), [chart]);

  const alPada = jaimini.arudhaPadas[0];
  const ulPada = jaimini.arudhaPadas[11];

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="jyotish-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTradition('kp')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tradition === 'kp'
                ? 'bg-[var(--accent-sindoor)] text-white'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            Krishnamurti Paddhati (KP Event Timing)
          </button>
          <button
            type="button"
            onClick={() => setTradition('jaimini')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tradition === 'jaimini'
                ? 'bg-[var(--accent-sindoor)] text-white'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            Jaimini Sutras (Arudha, Argala & Soul Purpose)
          </button>
          <button
            type="button"
            onClick={() =>
              exportPrintableKundaliReport(chart, {
                sections: ['kp_jaimini'],
                kpHoraryNum: useHorary ? horaryNum : undefined,
                lang,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:opacity-90 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
            KP &amp; Jaimini PDF
          </button>
        </div>

        {tradition === 'kp' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={useHorary}
                onChange={(e) => setUseHorary(e.target.checked)}
                className="accent-[var(--accent-sindoor)]"
              />
              KP Horary Seed (1–249)
            </label>
            {useHorary && (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={249}
                  value={horaryNum}
                  onChange={(e) =>
                    setHoraryNum(Math.max(1, Math.min(249, Number(e.target.value) || 1)))
                  }
                  className="w-16 rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 font-mono-tech text-xs"
                />
                <span className="font-mono-tech text-[11px] text-[var(--accent-peacock)]">
                  #{horaryMeta.number}: {tSign(horaryMeta.signName)} · {tPlanet(horaryMeta.starLord)}/{tPlanet(horaryMeta.subLord)}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {tradition === 'kp' && (
        <div className="space-y-5">
          {/* Ruling Planets & Event Promises */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 jyotish-card p-4 space-y-3">
              <h3 className="font-serif-display text-xl font-bold">
                {tTerm('rulingPlanets')}
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                In KP Astrology, an event happens when your Dasha planets match both the house’s Significators and these Ruling Planets of the moment.
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-[var(--bg-subtle)]/55 p-2">
                  <span className="text-[var(--ink-muted)] block">{tTerm('lord')}</span>
                  <span className="font-semibold">{tPlanet(kp.rulingPlanets.dayLord)}</span>
                </div>
                <div className="rounded bg-[var(--bg-subtle)]/55 p-2">
                  <span className="text-[var(--ink-muted)] block">Lagna</span>
                  <span className="font-mono-tech font-semibold">
                    {tPlanet(kp.rulingPlanets.lagnaSignLord)} / {tPlanet(kp.rulingPlanets.lagnaStarLord)} / {tPlanet(kp.rulingPlanets.lagnaSubLord)}
                  </span>
                </div>
                <div className="col-span-2 rounded bg-[var(--bg-subtle)]/55 p-2">
                  <span className="text-[var(--ink-muted)] block">{tPlanet('Moon')}</span>
                  <span className="font-mono-tech font-semibold">
                    {tPlanet(kp.rulingPlanets.moonSignLord)} / {tPlanet(kp.rulingPlanets.moonStarLord)} / {tPlanet(kp.rulingPlanets.moonSubLord)}
                  </span>
                </div>
              </div>
              <div className="pt-1">
                <div className="text-[11px] text-[var(--ink-muted)] mb-1">
                  {tTerm('rulingPlanets')}:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {kp.rulingPlanets.uniqueStrongRPs.map((rp) => (
                    <span
                      key={rp}
                      className="px-2 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] text-xs font-semibold"
                    >
                      {tPlanet(rp)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 jyotish-card p-4 space-y-3">
              <div>
                <h3 className="font-serif-display text-xl font-bold">
                  {tTerm('eventPromises')}
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  KP checks the “Sub-Lord” of each house cusp to judge whether a goal is naturally promised and which houses activate it.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {kp.eventAssessments.map((ev) => (
                  <div
                    key={ev.topic}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {ev.topic} (Cusp {ev.primaryCusp})
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          ev.verdict === 'Strong Promise'
                            ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                            : ev.verdict === 'Moderate / Conditional'
                              ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                              : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                        }`}
                      >
                        {ev.verdict}
                      </span>
                    </div>
                    <p className="text-[var(--ink-secondary)] leading-relaxed">{ev.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 12 Placidus KP Cusps */}
          <div className="jyotish-card p-4 overflow-x-auto space-y-2">
            <div>
              <h3 className="font-serif-display text-xl font-bold">
                Placidus House Cusps & Sub-Lords
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Each house starting degree has a Sign Lord, Star Lord, and Sub-Lord (CSL). The Sub-Lord is the final judge of whether that area delivers smooth results.
              </p>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
                  <th className="py-2 pr-3">Cusp</th>
                  <th className="py-2 pr-3">Life Area</th>
                  <th className="py-2 pr-3">Sign & Degree</th>
                  <th className="py-2 pr-3">Star Lord</th>
                  <th className="py-2 pr-3">Sub-Lord (Judge)</th>
                  <th className="py-2">Sub-Sub</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] font-mono-tech">
                {kp.cusps.map((c) => (
                  <tr key={c.house} className="hover:bg-[var(--bg-subtle)]/35">
                    <td className="py-2 pr-3 font-bold">Cusp {c.house}</td>
                    <td className="py-2 pr-3 font-sans text-[var(--ink-secondary)]">
                      {BHAVA_METADATA[c.house].themes[0]}
                    </td>
                    <td className="py-2 pr-3 font-sans">
                      {c.signName} <span className="font-mono-tech text-[var(--ink-muted)]">{formatDMS(c.degreeInSign, false)}</span>
                    </td>
                    <td className="py-2 pr-3 font-sans">{c.starLord}</td>
                    <td className="py-2 pr-3 font-sans font-bold text-[var(--accent-sindoor)]">
                      {c.subLord}
                    </td>
                    <td className="py-2 font-sans text-[var(--ink-muted)]">{c.subSubLord}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 4-Step ABCD Significators */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="jyotish-card p-4 overflow-x-auto space-y-2">
              <div>
                <h4 className="font-serif-display text-lg font-bold">
                  Planet Significators (4-Step Priority A → D)
                </h4>
                <p className="text-xs text-[var(--ink-muted)]">
                  Level A is strongest (planet in the star of an occupant), followed by B (occupant itself), C (star of house lord), and D (house lord).
                </p>
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                    <th className="py-1.5 pr-2">Planet</th>
                    <th className="py-1.5 pr-2">Star / Sub</th>
                    <th className="py-1.5 pr-2">A (Strongest)</th>
                    <th className="py-1.5 pr-2">B</th>
                    <th className="py-1.5 pr-2">C</th>
                    <th className="py-1.5">D</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] font-mono-tech">
                  {kp.planetSignificators.map((ps) => (
                    <tr key={ps.planet}>
                      <td className="py-2 pr-2 font-sans font-semibold">{ps.planet}</td>
                      <td className="py-2 pr-2 font-sans text-[var(--ink-muted)]">
                        {ps.starLord} / {ps.subLord}
                      </td>
                      <td className="py-2 pr-2 font-bold text-[var(--accent-peacock)]">
                        {ps.levelA.join(',')}
                      </td>
                      <td className="py-2 pr-2">{ps.levelB.join(',')}</td>
                      <td className="py-2 pr-2">{ps.levelC.join(',') || '—'}</td>
                      <td className="py-2">{ps.levelD.join(',') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="jyotish-card p-4 overflow-x-auto space-y-2">
              <div>
                <h4 className="font-serif-display text-lg font-bold">
                  House Significators (Which Planets Deliver Each Area)
                </h4>
                <p className="text-xs text-[var(--ink-muted)]">
                  When you run the Dasha of any planet listed for a house, that area of life activates cleanly.
                </p>
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                    <th className="py-1.5 pr-2">House</th>
                    <th className="py-1.5 pr-2">CSL</th>
                    <th className="py-1.5">Planets Activating This House</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {kp.houseSignificators.map((hs) => (
                    <tr key={hs.house}>
                      <td className="py-2 pr-2 font-mono-tech font-semibold">
                        H{hs.house} ({BHAVA_METADATA[hs.house].themes[0].split(' ')[0]})
                      </td>
                      <td className="py-2 pr-2 font-semibold text-[var(--accent-sindoor)]">
                        {hs.cuspSubLord}
                      </td>
                      <td className="py-2 text-[var(--ink-secondary)]">
                        {hs.allSignificators.join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tradition === 'jaimini' && (
        <div className="space-y-5">
          {/* Ishta Devata, Palana Devata & Karakamsha */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="jyotish-card p-4 space-y-2 border-l-4 border-l-[var(--accent-brass)]">
              <h3 className="font-serif-display text-xl font-bold">
                Soul Guide & Spiritual Support (Karakamsha)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Jaimini identifies your highest-degree planet as your Soul Driver (Atmakaraka) and looks at its position in your inner Navamsha chart to show your deepest spiritual alignment.
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">
                <strong>Soul Driver:</strong> {chart.jaiminiKarakas[0].planet} ·{' '}
                <strong>Karakamsha Sign:</strong> {jaimini.ishtaDevata.karakamshaSign}
              </p>
              <p className="text-xs text-[var(--ink-primary)] font-medium">
                {jaimini.ishtaDevata.devataGuidance}
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">{jaimini.palanaDevata.guidance}</p>
            </div>

            <div className="jyotish-card p-4 space-y-2">
              <h3 className="font-serif-display text-xl font-bold">What Your Karakamsha Reveals</h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Key real-world talents and spiritual inclinations linked to your soul sign:
              </p>
              <ul className="space-y-1.5 text-xs text-[var(--ink-secondary)] list-disc pl-4">
                {jaimini.karakamshaSutras.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 12 Arudha Padas */}
          <div className="jyotish-card p-4 space-y-3">
            <div>
              <h3 className="font-serif-display text-xl font-bold">
                12 Arudha Padas (How Others Experience Your Life)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Your <strong>Arudha Lagna ({alPada.signName}, H{alPada.houseFromLagna})</strong> reflects your public image and reputation, while <strong>Upapada Lagna ({ulPada.signName}, H{ulPada.houseFromLagna})</strong> reflects marriage and committed family life.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 text-xs">
              {jaimini.arudhaPadas.map((ap) => (
                <div key={ap.code} className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5 space-y-0.5">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-[var(--accent-sindoor)]">{ap.code}</span>
                    <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      H{ap.houseFromLagna}
                    </span>
                  </div>
                  <div className="font-medium text-[var(--ink-primary)]">{ap.signName} ({ap.signSanskrit})</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">{ap.name}</div>
                  {ap.occupants.length > 0 && (
                    <div className="text-[11px] font-mono-tech text-[var(--accent-peacock)]">
                      Planets: {ap.occupants.join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Argala & Rashi Drishti */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="jyotish-card p-4 space-y-3">
              <div>
                <h4 className="font-serif-display text-lg font-bold">
                  Support vs Friction (Argala & Obstructions)
                </h4>
                <p className="text-xs text-[var(--ink-muted)]">
                  Shows which planets actively push or assist key life pillars versus which create healthy checks and balances.
                </p>
              </div>
              <div className="space-y-2.5">
                {jaimini.argalas.map((arg) => (
                  <div
                    key={arg.targetName}
                    className="rounded-lg border border-[var(--border-hairline)] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>{arg.targetName}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${
                          arg.netStatus === 'Unobstructed Argala'
                            ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                            : arg.netStatus === 'Balanced / Obstructed'
                              ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                        }`}
                      >
                        {arg.netStatus === 'Unobstructed Argala' ? 'Clear Support' : arg.netStatus}
                      </span>
                    </div>
                    <div className="text-[var(--ink-secondary)]">
                      <strong>Supporting Planets:</strong>{' '}
                      {arg.primarySupport.map((s) => `H${s.fromHouse} (${s.planets.join(', ')})`).join('; ') || 'None'}
                    </div>
                    <div className="text-[var(--ink-muted)]">
                      <strong>Balancing Checks:</strong>{' '}
                      {arg.obstructions.map((o) => `H${o.fromHouse} (${o.planets.join(', ')})`).join('; ') || 'None'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="jyotish-card p-4 overflow-x-auto space-y-2">
              <div>
                <h4 className="font-serif-display text-lg font-bold">
                  Sign Aspects (Jaimini Rashi Drishti)
                </h4>
                <p className="text-xs text-[var(--ink-muted)]">
                  Unlike Parashari planet-to-planet aspects, Jaimini reads whole signs influencing each other continuously across your life.
                </p>
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                    <th className="py-1.5 pr-2">Sign</th>
                    <th className="py-1.5 pr-2">Connects With</th>
                    <th className="py-1.5">Planets Influencing This Sign</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {jaimini.rashiDrishti.map((rd) => (
                    <tr key={rd.signIndex}>
                      <td className="py-1.5 pr-2 font-semibold">{rd.signName}</td>
                      <td className="py-1.5 pr-2 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                        {rd.aspectsSigns.map((i) => SIGNS[i].sanskrit.slice(0, 3)).join(', ')}
                      </td>
                      <td className="py-1.5 text-[var(--ink-secondary)]">
                        {rd.aspectingPlanets.join(', ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
