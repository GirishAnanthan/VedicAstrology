import React, { useMemo, useState } from 'react';
import { Dices, FileDown } from 'lucide-react';
import type { BirthInput, KundaliChart } from '../engine/types';
import { buildKundaliChart } from '../engine/chartBuilder';
import { computeBCPAge, computeNadiAnalysis } from '../engine/nadi';
import { computeAshtamangalaPrashna, drawAshtamangalaKavadi } from '../engine/prashna';
import { createRightNowPrashna } from '../data/sampleCharts';
import { formatDMS } from '../engine/ephemeris';
import { BHAVA_METADATA } from '../knowledge/interpretations';
import { exportPrintableKundaliReport } from '../utils/pdfReport';
import { useLang } from '../i18n/LanguageContext';

interface NadiAndPrashnaTabProps {
  chart: KundaliChart;
}

export const NadiAndPrashnaTab: React.FC<NadiAndPrashnaTabProps> = ({ chart }) => {
  const { lang, tTerm, tSign, tPlanet } = useLang();
  const [section, setSection] = useState<'nadi' | 'prashna'>('nadi');

  const defaultAge = useMemo(() => {
    const birthYear = Number(chart.input.date.split('-')[0]) || 2000;
    return Math.max(1, Math.min(96, new Date().getFullYear() - birthYear + 1));
  }, [chart.input.date]);
  const [selectedAge, setSelectedAge] = useState<number>(defaultAge);

  const nadi = useMemo(() => computeNadiAnalysis(chart, selectedAge), [chart, selectedAge]);
  const activeBCP = useMemo(() => computeBCPAge(chart, selectedAge), [chart, selectedAge]);

  const [kavadi, setKavadi] = useState<[number, number, number]>([3, 8, 4]);
  const [goldCoinHouse, setGoldCoinHouse] = useState<number>(0);
  const [prashnaInput, setPrashnaInput] = useState<BirthInput>(() =>
    createRightNowPrashna(
      chart.input.latitude,
      chart.input.longitude,
      chart.input.timezoneOffsetMinutes,
      chart.input.placeName
    )
  );

  const prashnaChart = useMemo(() => buildKundaliChart(prashnaInput), [prashnaInput]);
  const prashnaResult = useMemo(
    () =>
      computeAshtamangalaPrashna(prashnaChart, {
        kavadiStacks: kavadi,
        goldCoinHouse: goldCoinHouse > 0 ? goldCoinHouse : undefined,
      }),
    [prashnaChart, kavadi, goldCoinHouse]
  );

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="jyotish-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSection('nadi')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              section === 'nadi'
                ? 'bg-[var(--accent-sindoor)] text-white'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            Nadi Astrology (Life Flow & Yearly Age Wheel)
          </button>
          <button
            type="button"
            onClick={() => setSection('prashna')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              section === 'prashna'
                ? 'bg-[var(--accent-sindoor)] text-white'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            Keraleeya Ashtamangala Prashna (Kavadi Oracle)
          </button>
        </div>
        <button
          type="button"
          onClick={() =>
            exportPrintableKundaliReport(chart, {
              sections: ['nadi_prashna'],
              kavadiStacks: kavadi,
              bcpAge: selectedAge,
              lang,
            })
          }
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:opacity-90 cursor-pointer"
        >
          <FileDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
          Nadi &amp; Prashna PDF
        </button>
      </div>

      {section === 'nadi' && (
        <div className="space-y-5">
          {/* Jeeva & Karma Progressions + 150 Nadi Amsa */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 jyotish-card p-4 space-y-3">
              <h3 className="font-serif-display text-xl font-bold">
                {tTerm('nadiTitle')}
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Nadi astrology tracks your <strong>Jeeva (Jupiter — personal growth & wisdom)</strong> and <strong>Karma (Saturn — work & duty)</strong> along trines and degree order: lower-degree planets describe earlier influences, while higher-degree planets describe what you grow into.
              </p>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3 text-xs space-y-1.5">
                <div>
                  <strong className="text-[var(--accent-brass)]">Life Growth (Jupiter) Path: </strong>
                  {nadi.jeevaSequence}
                </div>
                <div>
                  <strong className="text-[var(--accent-indigo)]">Career & Duty (Saturn) Path: </strong>
                  {nadi.karmaSequence}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 jyotish-card p-4 space-y-2.5">
              <div>
                <h3 className="font-serif-display text-xl font-bold">
                  Fine-Degree Signature (150 Nadi Amsa)
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Divides each sign into 150 micro-slices (12 arcminutes each) to identify the exact temperamental flavor of your rising degree, Moon, and Sun.
                </p>
              </div>
              <div className="space-y-2 text-xs">
                {nadi.nadiAmsas.map((na) => (
                  <div
                    key={na.point}
                    className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold">
                        {na.point} · {na.amsaName} Nadi (#{na.amsaNumber}/150)
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {tSign(na.signName)} {formatDMS(na.degreeInSign)} · {na.elementalQuality}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4 Directional Trine Groups */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {nadi.trineGroups.map((tg) => (
              <div key={tg.direction} className="jyotish-card p-3.5 space-y-2">
                <div>
                  <div className="text-xs font-bold text-[var(--accent-sindoor)]">{tg.direction}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">{tg.signNames.join(' · ')}</div>
                </div>
                <div className="space-y-1">
                  {tg.planetsOrderedByDegree.map((p) => (
                    <div
                      key={p.planet}
                      className="rounded bg-[var(--bg-subtle)]/50 px-2 py-1 text-xs flex items-center justify-between"
                    >
                      <span className="font-semibold">{tPlanet(p.planet)}</span>
                      <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                        {tSign(p.signName).slice(0, 4)} {p.degreeInSign.toFixed(1)}°
                      </span>
                    </div>
                  ))}
                  {tg.planetsOrderedByDegree.length === 0 && (
                    <div className="text-xs text-[var(--ink-muted)] italic">No planets in this group</div>
                  )}
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">{tg.synthesis}</p>
              </div>
            ))}
          </div>

          {/* Bhrigu Chakra Paddhati (BCP) Interactive Age Progression */}
          <div className="jyotish-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif-display text-xl font-bold">
                  Yearly Age Activation Wheel (Bhrigu Chakra Paddhati)
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Every birthday shifts your yearly spotlight to the next house in a 12-year spiral (Age 1 = House 1, Age 2 = House 2, etc.). Pick any age to see what theme dominates that year.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <label className="font-medium">Inspect Age:</label>
                <input
                  type="number"
                  min={1}
                  max={108}
                  value={selectedAge}
                  onChange={(e) => setSelectedAge(Math.max(1, Math.min(108, Number(e.target.value) || 1)))}
                  className="w-16 rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 font-mono-tech"
                />
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-chart)] p-4 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-serif-display text-lg font-bold text-[var(--accent-sindoor)]">
                  Age {activeBCP.age} → House {activeBCP.house}: {BHAVA_METADATA[activeBCP.house].name} ({activeBCP.signName})
                </span>
                <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded bg-[var(--bg-subtle)]">
                  Guided by {activeBCP.lord} (in H{activeBCP.lordHouse})
                </span>
              </div>
              <p className="text-sm text-[var(--ink-primary)]">{activeBCP.theme}</p>
              <div className="text-[var(--ink-secondary)]">
                <strong>Planets directly in this year’s house:</strong> {activeBCP.occupants.join(', ') || 'None'} ·{' '}
                <strong>Influencing planets:</strong> {activeBCP.aspectingPlanets.join(', ') || 'None'}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
              {nadi.bcpWheel.map((b) => (
                <button
                  key={b.age}
                  type="button"
                  onClick={() => setSelectedAge(b.age)}
                  className={`rounded-lg p-2 text-left border cursor-pointer ${
                    b.age === selectedAge
                      ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                      : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]/50'
                  }`}
                >
                  <div className="font-mono-tech font-bold">Age {b.age}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    H{b.house} · {BHAVA_METADATA[b.house].themes[0].split(' ')[0]}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* BNN Pairwise Yogas */}
          <div className="jyotish-card p-4 space-y-3">
            <div>
              <h4 className="font-serif-display text-lg font-bold">
                Planetary Partnerships in Your Nadi Chart
              </h4>
              <p className="text-xs text-[var(--ink-muted)]">
                Shows how pairs of planets sitting in the same trine, adjacent sign, or opposite sign combine their real-world effects.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {nadi.bnnLinks.map((lnk, idx) => (
                <div
                  key={`${lnk.title}-${idx}`}
                  className="rounded-lg border border-[var(--border-hairline)] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--ink-primary)]">{lnk.title}</span>
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] font-mono-tech text-[10px]">
                      {lnk.relation}
                    </span>
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--accent-brass)]">
                    {lnk.sequenceNote}
                  </div>
                  <p className="text-[var(--ink-secondary)]">{lnk.interpretation}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'prashna' && (
        <div className="space-y-5">
          {/* Ashtamangala Cowrie Control Bar */}
          <div className="jyotish-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)]">
                  Keraleeya Ashtamangala Prashna (Cowrie Shell Oracle)
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Traditional Kerala horary method: hold a specific question in mind, draw 108 cowries into 3 stacks (Past · Present · Future), and combine the draw with today’s rising sky to evaluate success and obstacles.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setKavadi(drawAshtamangalaKavadi());
                    setPrashnaInput(
                      createRightNowPrashna(
                        chart.input.latitude,
                        chart.input.longitude,
                        chart.input.timezoneOffsetMinutes,
                        chart.input.placeName
                      )
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent-sindoor)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <Dices className="w-4 h-4" />
                  Draw 108 Kavadi Shells Now
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[var(--ink-muted)] mb-1">
                  3 Stack Numbers (Past · Present · Future, 1–8)
                </label>
                <div className="flex gap-1.5">
                  {[0, 1, 2].map((idx) => (
                    <input
                      key={idx}
                      type="number"
                      min={1}
                      max={8}
                      value={kavadi[idx]}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(8, Number(e.target.value) || 1));
                        const next: [number, number, number] = [...kavadi] as [number, number, number];
                        next[idx] = val;
                        setKavadi(next);
                      }}
                      className="w-12 rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 font-mono-tech text-center"
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[var(--ink-muted)] mb-1">
                  Arudha House (0 = Auto from Draw)
                </label>
                <select
                  value={goldCoinHouse}
                  onChange={(e) => setGoldCoinHouse(Number(e.target.value))}
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1.5 font-mono-tech"
                >
                  <option value={0}>Auto from Draw ({prashnaResult.kavadiDigits.join('-')})</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>
                      House {h} from Udaya
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Rising / Question / Outcome Signs</div>
                <div className="font-semibold text-[var(--ink-primary)] mt-0.5">
                  {prashnaResult.udayaLagnaName} / {prashnaResult.arudhaName} / {prashnaResult.chhatraName}
                </div>
              </div>

              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Success Likelihood (Karya Siddhi)</div>
                <div className="font-mono-tech text-lg font-bold text-[var(--accent-peacock)]">
                  {prashnaResult.karyaSiddhi.score}/100
                </div>
                <div className="text-[11px] font-medium">{prashnaResult.karyaSiddhi.verdict}</div>
              </div>
            </div>
          </div>

          {/* Mooka Prashna & Karya Siddhi Factors */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="jyotish-card p-4 space-y-2 border-l-4 border-l-[var(--accent-brass)]">
              <h4 className="font-serif-display text-lg font-bold">
                Hidden Question Focus (Mooka Prashna)
              </h4>
              <p className="text-xs text-[var(--ink-muted)]">
                Reads what your subconscious concern centers on based on where the Arudha sign lands relative to the rising moment.
              </p>
              <p className="text-xs text-[var(--ink-primary)] leading-relaxed">
                {prashnaResult.mookaPrashnaInference}
              </p>
              <div className="text-xs text-[var(--ink-muted)]">
                <strong>Draw Digits:</strong> {prashnaResult.kavadiDigits.join(' – ')} ·{' '}
                <strong>Gulika Sign:</strong> {prashnaResult.gulikaName}
              </div>
            </div>

            <div className="jyotish-card p-4 space-y-2">
              <h4 className="font-serif-display text-lg font-bold">
                Why This Outcome Score Was Given
              </h4>
              <ul className="space-y-1 text-xs text-[var(--ink-secondary)] list-disc pl-4">
                {prashnaResult.karyaSiddhi.factors.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Keraleeya Sphutas */}
          <div className="jyotish-card p-4 space-y-2">
            <div>
              <h4 className="font-serif-display text-lg font-bold">
                Keraleeya Vital Points (Sphutas)
              </h4>
              <p className="text-xs text-[var(--ink-muted)]">
                Mathematical blend points of Lagna, Moon, Sun, and Gulika used in Kerala Prashna to pinpoint vitality, hidden hurdles, and timing.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {prashnaResult.sphutas.map((sp) => (
                <div key={sp.name} className="rounded-lg bg-[var(--bg-subtle)]/50 p-3 space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      {sp.name} <span className="text-[var(--ink-muted)]">({sp.sanskrit})</span>
                    </span>
                    <span className="font-mono-tech text-[var(--accent-sindoor)]">
                      {sp.signName} {formatDMS(sp.degreeInSign, false)}
                    </span>
                  </div>
                  <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">{sp.formula}</div>
                  <p className="text-[var(--ink-secondary)]">{sp.meaning}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Devaprasna Diagnostics */}
          <div className="jyotish-card p-4 space-y-3">
            <div>
              <h4 className="font-serif-display text-lg font-bold">
                Obstacle & Remedial Check (Devaprasna Diagnostics)
              </h4>
              <p className="text-xs text-[var(--ink-muted)]">
                Checks for ancestral, nodal, or Badhaka friction in the question chart and suggests simple balancing practices.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {prashnaResult.devaprasnaDiagnostics.map((d) => (
                <div key={d.indicator} className="rounded-lg border border-[var(--border-hairline)] p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{d.indicator}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        d.present
                          ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                          : 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                      }`}
                    >
                      {d.present ? 'Attention Noted' : 'Clear'}
                    </span>
                  </div>
                  <p className="text-[var(--ink-secondary)]">{d.detail}</p>
                  <p className="text-[var(--ink-muted)]">
                    <strong>Suggested Practice:</strong> {d.parihara}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
