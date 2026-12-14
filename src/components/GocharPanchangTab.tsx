import React, { useMemo, useState } from 'react';
import type { BirthInput, KundaliChart } from '../engine/types';
import { PLANET_META } from '../engine/constants';
import { buildKundaliChart } from '../engine/chartBuilder';
import { birthInputToUTCDate, formatDMS } from '../engine/ephemeris';
import { analyzeTransits } from '../engine/predictions';
import {
  computeExtendedPanchang,
  computePanchaPakshiDay,
  findShubhaMuhurtas,
  type MuhurtaPurpose,
} from '../engine/muhurta';
import { computeAnnualHinduFestivals, computeHinduCalendar, computeUpcomingEclipses } from '../engine/calendar';
import { computeSadeSatiTimeline } from '../engine/sadeSati';
import { KundaliChartSVG, type ChartStyle } from './KundaliChartSVG';
import { useLang } from '../i18n/LanguageContext';
import { formatDateDMY } from '../utils/dateFormat';

interface GocharPanchangTabProps {
  natalChart: KundaliChart;
  chartStyle: ChartStyle;
}

export const GocharPanchangTab: React.FC<GocharPanchangTabProps> = ({
  natalChart,
  chartStyle,
}) => {
  const { tTerm, tSign, tPlanet, tNakshatra, tVara, tVerdict } = useLang();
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
  const [muhurtaPurpose, setMuhurtaPurpose] = useState<MuhurtaPurpose>('business');
  const [plannerTab, setPlannerTab] = useState<'choghadiya' | 'gowri' | 'hora' | 'muhurta' | 'pakshi' | 'calendar'>('choghadiya');
  const [showSadeTimeline, setShowSadeTimeline] = useState(false);

  const transitInput = useMemo<BirthInput>(
    () => ({
      ...natalChart.input,
      id: 'transit-temp',
      name: 'Gochar Sky',
      date: transitDate,
      time: `${transitTime}:00`,
    }),
    [natalChart.input, transitDate, transitTime]
  );

  const transitChart = useMemo(() => buildKundaliChart(transitInput), [transitInput]);
  const transitUtc = useMemo(() => birthInputToUTCDate(transitInput), [transitInput]);
  const extPanchang = useMemo(
    () => computeExtendedPanchang(transitChart, transitUtc),
    [transitChart, transitUtc]
  );
  const muhurtas = useMemo(
    () => findShubhaMuhurtas(natalChart, muhurtaPurpose, transitUtc, 30),
    [natalChart, muhurtaPurpose, transitUtc]
  );
  const hinduCal = useMemo(() => computeHinduCalendar(natalChart, transitUtc, 30), [natalChart, transitUtc]);
  const annualFestivals = useMemo(
    () => computeAnnualHinduFestivals(natalChart, transitUtc.getUTCFullYear()),
    [natalChart, transitUtc]
  );
  const eclipses = useMemo(() => computeUpcomingEclipses(natalChart, transitUtc), [natalChart, transitUtc]);
  const pakshiDay = useMemo(() => computePanchaPakshiDay(natalChart, transitUtc), [natalChart, transitUtc]);
  const sadeTimeline = useMemo(
    () => computeSadeSatiTimeline(natalChart, transitUtc),
    [natalChart, transitUtc]
  );

  const transitRows = useMemo(
    () => analyzeTransits(natalChart, transitChart),
    [natalChart, transitChart]
  );

  const p = transitChart.panchang;

  return (
    <div className="space-y-6">
      {/* Transit Overlay + Daily Drik Panchang */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 jyotish-card p-4 space-y-3">
          <div>
            <h3 className="font-serif-display text-xl font-bold">
              {tTerm('gocharTitle')}
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              {tSign(natalChart.ascendant.signIndex)} · {tSign(natalChart.planets.Moon.signIndex)}
            </p>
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

        <div className="lg:col-span-7 space-y-4">
          <div className="jyotish-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2">
              <div>
                <h3 className="font-serif-display text-xl font-bold">
                  Drik Panchang & Samvat ({formatDateDMY(transitDate)})
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  {extPanchang.hinduMasa} Masa · Vikram Samvat {extPanchang.vikramSamvat} · Shaka {extPanchang.shakaSamvat} · {extPanchang.ayana} · {extPanchang.ritu}
                </p>
              </div>
              <span className="font-mono-tech text-xs px-2 py-0.5 rounded bg-[var(--bg-subtle)]">
                Hora: {p.horaLord} · Disha Shool: {extPanchang.dishaShool}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Vara (Weekday)</div>
                <div className="font-semibold text-sm">{tVara(p.vara.name)}</div>
                <div className="text-[11px] text-[var(--ink-muted)]">{tTerm('lord')}: {tPlanet(p.vara.lord)}</div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Tithi</div>
                <div className="font-semibold text-sm">{tVerdict(p.tithi.paksha)} {p.tithi.name}</div>
                <div className="font-mono-tech text-[11px] text-[var(--accent-peacock)] font-semibold">
                  {tTerm('end')}: {extPanchang.tithiEndsAt}
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">{tTerm('nakshatra')}</div>
                <div className="font-semibold text-sm">{tNakshatra(p.nakshatra.index)} P{p.nakshatra.pada}</div>
                <div className="font-mono-tech text-[11px] text-[var(--accent-peacock)] font-semibold">
                  {tTerm('end')}: {extPanchang.nakshatraEndsAt}
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Nitya Yoga</div>
                <div className="font-semibold text-sm">{p.yoga.name}</div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {tVerdict(p.yoga.quality)} · {extPanchang.yogaEndsAt}
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-2.5">
                <div className="text-[var(--ink-muted)]">Karana</div>
                <div className="font-semibold text-sm">{p.karana.name}</div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  Ends {extPanchang.karanaEndsAt}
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
                <div className="text-[10px] text-[var(--accent-peacock)] font-semibold">Brahma Muhurta (Meditation)</div>
                <div className="font-mono-tech">{p.brahmaMuhurta || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--accent-peacock)] font-semibold">Abhijit (Best Midday Slot)</div>
                <div className="font-mono-tech">{p.abhijitMuhurta || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--accent-sindoor)] font-semibold">Rahu Kalam (Avoid Starts)</div>
                <div className="font-mono-tech">{p.rahuKalam || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--accent-sindoor)] font-semibold">Yamaganda (Pause New Deals)</div>
                <div className="font-mono-tech">{p.yamaganda || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--ink-muted)] font-semibold">Gulika Kalam (Routine Work)</div>
                <div className="font-mono-tech">{p.gulikaKalam || '—'}</div>
              </div>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              <strong>How to use today’s Panchang:</strong> Schedule important calls or launches during <strong>Abhijit Muhurta</strong> or <strong>Amrit/Shubh Choghadiya</strong>; avoid starting new ventures during <strong>Rahu Kalam</strong> or traveling toward <strong>{extPanchang.dishaShool}</strong> if avoidable.
            </p>
          </div>

          <div className="jyotish-card p-4 border-l-4 border-l-[var(--accent-indigo)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-serif-display text-lg font-bold">
                Saturn Transit Status (Sade Sati &amp; Dhaiya)
              </h4>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    natalChart.sadeSati.active
                      ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                      : 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                  }`}
                >
                  {natalChart.sadeSati.phase}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSadeTimeline((v) => !v)}
                  className="px-2.5 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-chart)] cursor-pointer"
                >
                  {showSadeTimeline ? 'Hide Life Timeline' : `Life Timeline (${sadeTimeline.spans.length} Phases)`}
                </button>
              </div>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              {natalChart.sadeSati.interpretation}
            </p>
            {(sadeTimeline.activeSpan || sadeTimeline.nextMajorStart) && (
              <div className="text-[11px] text-[var(--ink-muted)] flex flex-wrap gap-3">
                {sadeTimeline.activeSpan && (
                  <span>
                    <strong className="text-[var(--ink-primary)]">Active Window:</strong>{' '}
                    {formatDateDMY(sadeTimeline.activeSpan.startDate)} → {formatDateDMY(sadeTimeline.activeSpan.endDate)} ({sadeTimeline.activeSpan.intensity})
                  </span>
                )}
                {sadeTimeline.nextMajorStart && (
                  <span>
                    <strong className="text-[var(--ink-primary)]">Next Cycle Starts:</strong> {sadeTimeline.nextMajorStart}
                  </span>
                )}
              </div>
            )}

            {showSadeTimeline && (
              <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
                <div className="text-[11px] text-[var(--ink-muted)]">
                  90-Year Saturn Cycles Relative to Natal Moon ({sadeTimeline.birthMoonSign}) · BAV-Calibrated Intensity
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1 text-[11px]">
                  {sadeTimeline.spans.map((sp, i) => (
                    <div
                      key={`${sp.startDate}-${i}`}
                      className={`rounded-lg border p-2.5 space-y-1 ${
                        sp.status === 'Current'
                          ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/45'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-chart)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[var(--ink-primary)]">{sp.type}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            sp.status === 'Current'
                              ? 'bg-[var(--accent-sindoor)] text-white'
                              : sp.status === 'Upcoming'
                                ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                                : 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                          }`}
                        >
                          {sp.status}
                        </span>
                      </div>
                      <div className="font-mono-tech text-[10px] text-[var(--accent-peacock)] font-semibold">
                        {formatDateDMY(sp.startDate)} → {formatDateDMY(sp.endDate)} · {sp.saturnSign} · {sp.intensity}
                      </div>
                      <p className="text-[var(--ink-secondary)] leading-relaxed">{sp.plainGuidance}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Choghadiya, 24h Hora Planner & 30-Day Muhurta Finder */}
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['choghadiya', 'Day & Night Choghadiya'],
                ['gowri', 'Gowri Panchangam'],
                ['hora', '24-Hour Hora Planner'],
                ['muhurta', 'Good Time Finder (30 Days)'],
                ['pakshi', 'Pancha Pakshi (5-Bird Biorhythm)'],
                ['calendar', 'Festivals, Punya Kala & Eclipses'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPlannerTab(id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  plannerTab === id
                    ? 'bg-[var(--accent-sindoor)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {plannerTab === 'muhurta' && (
            <select
              value={muhurtaPurpose}
              onChange={(e) => setMuhurtaPurpose(e.target.value as MuhurtaPurpose)}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1 text-xs font-medium"
            >
              <option value="business">Business Launch / Startup</option>
              <option value="job_interview">Job Interview / Career Move</option>
              <option value="contract_signing">Contract Signing / Agreement</option>
              <option value="investment">Investment / Financial Commitment</option>
              <option value="marriage">Marriage / Engagement</option>
              <option value="griha_pravesh">Griha Pravesh / Moving Home</option>
              <option value="property_purchase">Property / Land Purchase</option>
              <option value="vehicle">Vehicle / Major Purchase</option>
              <option value="travel">Long Travel / Relocation</option>
              <option value="study_exam">Exams &amp; Higher Study</option>
              <option value="medical_care">Medical Procedure / Recovery</option>
              <option value="new_project">Launching New Creative Project</option>
            </select>
          )}
        </div>

        {plannerTab === 'gowri' && (
          <div className="space-y-3 text-xs">
            <p className="text-[var(--ink-muted)]">
              Classical South Indian <strong>Gowri Nalla Neram</strong> divides day and night into 8 windows. Pick <strong>Amirdha</strong>, <strong>Dhanam</strong>, <strong>Labam</strong>, <strong>Sugam</strong>, or <strong>Uthi</strong> for key tasks; pause risky starts during <strong>Rogam</strong>, <strong>Soram</strong>, or <strong>Visham</strong>.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['Day', 'Night'] as const).map((period) => (
                <div key={period} className="space-y-2">
                  <h4 className="font-serif-display text-lg font-bold">{period} Gowri Panchangam</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {extPanchang.gowriPanchangam
                      .filter((g) => g.period === period)
                      .map((g, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-[var(--border-hairline)] p-2 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold">{g.name}</div>
                            <div className="text-[10px] text-[var(--ink-muted)]">{g.meaning}</div>
                            <div className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                              {g.startTime} – {g.endTime}
                            </div>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                              g.quality === 'Best' || g.quality === 'Good'
                                ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                                : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                            }`}
                          >
                            {g.quality}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {plannerTab === 'choghadiya' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {(['Day', 'Night'] as const).map((period) => (
              <div key={period} className="space-y-2">
                <h4 className="font-serif-display text-lg font-bold">{period} Choghadiya</h4>
                <div className="grid grid-cols-2 gap-2">
                  {extPanchang.choghadiyas
                    .filter((c) => c.period === period)
                    .map((c, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[var(--border-hairline)] p-2 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold">{c.name}</div>
                          <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                            {c.startTime} – {c.endTime}
                          </div>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            c.quality === 'Best' || c.quality === 'Good'
                              ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                              : c.quality === 'Neutral'
                                ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                                : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                          }`}
                        >
                          {c.quality}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {plannerTab === 'hora' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {extPanchang.horas.map((h) => (
              <div
                key={h.hourIndex}
                className="rounded-lg border border-[var(--border-hairline)] p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">
                    {h.period} H{h.hourIndex} · {h.lord}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      h.rating.startsWith('Green')
                        ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                        : h.rating.startsWith('Amber')
                          ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                          : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                    }`}
                  >
                    {h.rating.split(' ')[0]}
                  </span>
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {h.startTime} – {h.endTime}
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)]">{h.meaning}</p>
              </div>
            ))}
          </div>
        )}

        {plannerTab === 'muhurta' && (
          <div className="space-y-3 text-xs">
            <p className="text-[var(--ink-muted)]">
              Automatically screens out Rikta Tithis, Amavasya, Vishti Bhadra, and 8th-Moon windows, computing exact sunrise-based power hours for your location.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {muhurtas.map((m) => (
                <div
                  key={m.date}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech font-bold text-sm text-[var(--accent-sindoor)]">
                      {formatDateDMY(m.date)} ({m.weekday})
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] font-mono-tech font-semibold">
                      {m.score}/100
                    </span>
                  </div>
                  <div className="text-[var(--ink-primary)] font-medium">
                    {m.tithi} · {m.nakshatra} · {m.taraBala} Star
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-[var(--badge-benefic-bg)]/50 text-[var(--badge-benefic-ink)] font-mono-tech">
                      Best Time: {m.bestWindow}
                    </span>
                    {m.avoidWindow && (
                      <span className="px-2 py-0.5 rounded bg-[var(--badge-mixed-bg)]/50 text-[var(--badge-mixed-ink)] font-mono-tech">
                        Avoid: {m.avoidWindow}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">{m.reasons.join(' · ')}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {plannerTab === 'pakshi' && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-subtle)]/55 p-3">
              <div>
                <span className="font-semibold text-[var(--ink-primary)]">
                  Your Birth Bird: <span className="text-[var(--accent-sindoor)]">{pakshiDay.birthBird}</span>
                </span>
                <span className="text-[var(--ink-muted)] ml-2">
                  (Birth {pakshiDay.birthPaksha} Paksha · Today {pakshiDay.dayPaksha} Paksha)
                </span>
              </div>
              <span className="text-[11px] text-[var(--ink-secondary)]">
                Rule = Peak Power · Eat = Strong · Die = Pause Major Risks
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['Day', 'Night'] as const).map((period) => (
                <div key={period} className="space-y-2">
                  <h4 className="font-serif-display text-lg font-bold">{period} Yamas</h4>
                  <div className="space-y-1.5">
                    {pakshiDay.slots
                      .filter((s) => s.period === period)
                      .map((s) => (
                        <div
                          key={`${s.period}-${s.yamas}`}
                          className="rounded-lg border border-[var(--border-hairline)] p-2.5 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold">
                              Yama {s.yamas} · {s.activity}
                              <span className="font-mono-tech text-[11px] text-[var(--ink-muted)] ml-2">
                                {s.startTime} – {s.endTime}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--ink-secondary)]">{s.guidance}</div>
                          </div>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold ${
                              s.quality === 'Best' || s.quality === 'Good'
                                ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                                : s.quality === 'Neutral'
                                  ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                                  : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                            }`}
                          >
                            {s.activity}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {plannerTab === 'calendar' && (
          <div className="space-y-5 text-xs">
            {/* Upcoming Eclipses Mapped to Natal Chart */}
            {eclipses.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-serif-display text-lg font-bold">
                  Upcoming Solar & Lunar Eclipses (Mapped to Your Chart)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {eclipses.map((ec, i) => (
                    <div
                      key={`${ec.peakDate}-${i}`}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[var(--accent-sindoor)]">
                          {ec.kind} ({ec.classification})
                        </span>
                        <span className="font-mono-tech font-bold">{formatDateDMY(ec.peakDate)}</span>
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {ec.signName} · House {ec.natalHouse}
                      </div>
                      <p className="text-[var(--ink-secondary)]">{ec.interpretation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 30-Day Hindu Vrata & Moon Phase Calendar */}
            <div className="space-y-2">
              <h4 className="font-serif-display text-lg font-bold">
                Next 30 Days — Vrata, Sankranti & Moon Illumination Calendar
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {hinduCal.map((day) => (
                  <div
                    key={day.date}
                    className={`rounded-lg border p-2.5 space-y-1 ${
                      day.highlightType !== 'Regular'
                        ? 'border-[var(--accent-brass)] bg-[var(--badge-mixed-bg)]/35'
                        : 'border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono-tech">
                      <span className="font-bold">{formatDateDMY(day.date)}</span>
                      <span className="text-[10px] text-[var(--ink-muted)]">
                        ☾ {day.moonIlluminationPct}%
                      </span>
                    </div>
                    <div className="font-medium">
                      {day.paksha} {day.tithiName} · <span className="text-[var(--ink-muted)]">{day.lunarMasa}</span>
                    </div>
                    {day.observances.length > 0 && (
                      <div className="text-[11px] font-semibold text-[var(--accent-sindoor)]">
                        {day.observances.join(' · ')}
                      </div>
                    )}
                    {day.punyaKala && (
                      <div className="text-[10px] font-mono-tech text-[var(--accent-peacock)]">
                        {day.punyaKala}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Annual Named Hindu Festivals & Sankranti Punya Kala */}
            <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
              <h4 className="font-serif-display text-lg font-bold">
                {transitUtc.getUTCFullYear()} Hindu Festivals &amp; Sankranti Punya Kala Windows
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {annualFestivals.map((f) => (
                  <div key={`${f.date}-${f.festivals.join('-')}`} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--accent-sindoor)]">
                        {f.festivals[0] || f.observances[0]}
                      </span>
                      <span className="font-mono-tech font-bold text-[11px] shrink-0">
                        {formatDateDMY(f.date)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {f.lunarMasa} · {f.paksha} {f.tithiName}
                    </div>
                    {f.punyaKala && (
                      <div className="text-[10px] font-mono-tech text-[var(--accent-peacock)]">
                        {f.punyaKala}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Gochar Table */}
      <div className="jyotish-card p-4 overflow-x-auto">
        <h3 className="font-serif-display text-xl font-bold mb-2">
          Current Planetary Transits (Compared to Your Birth Chart)
        </h3>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
              <th className="py-2 pr-3">Planet</th>
              <th className="py-2 pr-3">Transit Sign & Deg</th>
              <th className="py-2 pr-3">From Moon</th>
              <th className="py-2 pr-3">From Lagna</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2">Plain-English Meaning</th>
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
                        Slowed by {r.vedhaBlockedBy}
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]">
                        Supportive
                      </span>
                    )
                  ) : (
                    <span className="text-[var(--ink-muted)]">Steady / Testing</span>
                  )}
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
