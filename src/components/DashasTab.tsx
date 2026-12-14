import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Plus, Trash2, TrendingUp } from 'lucide-react';
import type { DashaNode, KundaliChart, PlanetId } from '../engine/types';
import { PLANET_META, SIGNS } from '../engine/constants';
import {
  computeAshtottariDashas,
  computeDashaSandhiStatus,
  computeKalachakraDashas,
  computeNarayanaDashas,
  computeSookshmaDashas,
  scoreDashaHarmony,
} from '../engine/dashas';
import {
  computeMultiYearLifePredictor,
  evaluatePastEventAgainstChart,
  type LifeEventCategory,
  type PastEventEvaluation,
} from '../engine/lifePredictor';
import { birthInputToUTCDate } from '../engine/ephemeris';
import { BHAVA_METADATA, getPlanetInHouseReading } from '../knowledge/interpretations';
import { getMDADPairReading } from '../knowledge/rulebooks';
import { useLang } from '../i18n/LanguageContext';
import { useReaderMode, type CalibrationStatus } from '../context/ReaderModeContext';
import { localizeDashaChapterSummary, localizePlanetConsiderationNarrative } from '../i18n/localizedNarrative';
import { formatDateDMY } from '../utils/dateFormat';

interface DashasTabProps {
  chart: KundaliChart;
}

function fmtDate(d: Date): string {
  return formatDateDMY(d);
}

const PLAIN_CHAPTER_TITLE: Record<PlanetId, string> = {
  Sun: 'Leadership & Visibility Era',
  Moon: 'Home & Emotional Rhythm Era',
  Mars: 'Bold Action & Property Era',
  Mercury: 'Learning & Smart Strategy Era',
  Jupiter: 'Growth, Wisdom & Fortune Era',
  Venus: 'Love, Comfort & Harmony Era',
  Saturn: 'Steady Career & Mastery Era',
  Rahu: 'Ambition & Bold Shifts Era',
  Ketu: 'Inner Focus & Simplifying Era',
};

const YOGINI_MEANINGS: Record<string, string> = {
  Mangala: 'A gentle, auspicious 1-year cycle favoring emotional peace, blessings, and smooth beginnings.',
  Pingala: 'An energetic 2-year cycle highlighting vitality, confidence, and bold leadership.',
  Dhanya: 'A prosperous 3-year cycle supporting abundance, learning, family joy, and mentor support.',
  Bhramari: 'A dynamic 4-year cycle bringing travel, physical drive, and energetic restructuring.',
  Bhadrika: 'An intellectual 5-year cycle boosting business skill, communication, learning, and networking.',
  Ulka: 'A disciplined 6-year cycle teaching patience, hard work, and steady long-term consolidation.',
  Siddha: 'A deeply rewarding 7-year cycle supporting harmony, love, comfort, and creative breakthroughs.',
  Sankata: 'A transformative 8-year cycle pushing bold pivots, foreign links, and breaking old limits.',
};

export const DashasTab: React.FC<DashasTabProps> = ({ chart }) => {
  const { lang, tTerm, tPlanet, tSign, tVerdict, tHouse } = useLang();
  const { readerMode, setReaderMode, calibrations, setCalibration } = useReaderMode();
  const isScholar = readerMode === 'scholar';
  const [system, setSystem] = useState<
    'vimshottari' | 'yogini' | 'chara' | 'ashtottari' | 'kalachakra' | 'narayana'
  >('vimshottari');
  const [lookupDate, setLookupDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [curveMetric, setCurveMetric] = useState<'overall' | 'career' | 'money' | 'love' | 'health'>('overall');
  const [focusedYear, setFocusedYear] = useState<number>(() => new Date().getFullYear());

  const eventsStorageKey = `jyotish_life_events_v1_${chart.input.id || chart.input.name}`;
  const [savedEvents, setSavedEvents] = useState<
    Array<{ id: string; date: string; category: LifeEventCategory; description: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(eventsStorageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [evDate, setEvDate] = useState('2022-06-15');
  const [evCategory, setEvCategory] = useState<LifeEventCategory>('career');
  const [evDesc, setEvDesc] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(eventsStorageKey);
      setSavedEvents(raw ? JSON.parse(raw) : []);
    } catch {
      setSavedEvents([]);
    }
  }, [eventsStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(eventsStorageKey, JSON.stringify(savedEvents));
    } catch {
      // ignore storage errors
    }
  }, [eventsStorageKey, savedEvents]);

  const lifeCurve = useMemo(
    () => computeMultiYearLifePredictor(chart, new Date().getFullYear() - 2, 10),
    [chart]
  );
  const focusedYearObj =
    lifeCurve.find((y) => y.year === focusedYear) ??
    lifeCurve.find((y) => y.year === new Date().getFullYear()) ??
    lifeCurve[0];

  const evaluatedEvents: Array<PastEventEvaluation & { id: string }> = useMemo(
    () =>
      savedEvents.map((ev) => ({
        id: ev.id,
        ...evaluatePastEventAgainstChart(chart, ev.date, ev.category, ev.description),
      })),
    [chart, savedEvents]
  );

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evDate) return;
    setSavedEvents((prev) => [
      {
        id: `ev-${Date.now()}`,
        date: evDate,
        category: evCategory,
        description: evDesc.trim() || `${evCategory} milestone`,
      },
      ...prev,
    ]);
    setEvDesc('');
  };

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
    ) as Record<PlanetId, number>;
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

  const runningChain = useMemo(() => {
    const md = mdList.find((m) => targetMs >= m.startDate.getTime() && targetMs < m.endDate.getTime());
    const ad = md?.children?.find((a) => targetMs >= a.startDate.getTime() && msIn(a, targetMs));
    const pd = ad?.children?.find((p) => msIn(p, targetMs));
    const sd = pd ? computeSookshmaDashas(pd, new Date(targetMs)).find((s) => msIn(s, targetMs)) : undefined;
    return { md, ad, pd, sd };
  }, [mdList, targetMs]);

  function msIn(n: DashaNode, ms: number) {
    return ms >= n.startDate.getTime() && ms < n.endDate.getTime();
  }

  const isTargetNode = (n: DashaNode) =>
    targetMs >= n.startDate.getTime() && targetMs < n.endDate.getTime();

  const selectedPair =
    activeMD && activeAD
      ? getMDADPairReading(activeMD.planet, activeAD.planet)
      : getMDADPairReading(activeMD.planet, activeMD.planet);
  const selMdPos = chart.planets[activeMD.planet];
  const selAdPos = activeAD ? chart.planets[activeAD.planet] : selMdPos;

  const describeSignPeriod = (signIndex: number) => {
    const houseFromLagna = ((signIndex - chart.ascendant.signIndex + 12) % 12) + 1;
    const themes = lang === 'en'
      ? BHAVA_METADATA[houseFromLagna].themes.slice(0, 2).join(' and ').toLowerCase()
      : tHouse(houseFromLagna);
    const occ = chart.planetList.filter((p) => p.signIndex === signIndex).map((p) => tPlanet(p.id));
    if (lang !== 'en') {
      return `${tTerm('house')} ${houseFromLagna} (${themes})${occ.length > 0 ? ` · ${occ.join(', ')}` : ''}`;
    }
    return `Activates House ${houseFromLagna} (${themes})${occ.length > 0 ? `, directly energizing ${occ.join(' & ')}` : ''}.`;
  };

  return (
    <div className="space-y-5">
      {/* Visual 10-Year Life Predictor Curve (VedAstro-inspired Heatmap) */}
      <div className="jyotish-card p-5 space-y-4 border-l-4 border-l-[var(--accent-peacock)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h3 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[var(--accent-peacock)]" />
              10-Year Life Ups &amp; Downs Predictor
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Combines running life chapters, planetary strengths, and slow-planet transits — click any year to inspect why
            </p>
          </div>
          <div className="flex flex-wrap gap-1 text-xs">
            {(
              [
                ['overall', 'Overall'],
                ['career', 'Career'],
                ['money', 'Money'],
                ['love', 'Love'],
                ['health', 'Health'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setCurveMetric(m)}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  curveMetric === m
                    ? 'bg-[var(--accent-peacock)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--border-hairline)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* 10-Bar Interactive Curve */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 items-end pt-2">
          {lifeCurve.map((yr) => {
            const val = yr[curveMetric];
            const isSel = yr.year === focusedYearObj?.year;
            const barColor =
              val >= 72
                ? 'var(--accent-peacock)'
                : val >= 58
                  ? 'var(--accent-brass)'
                  : 'var(--accent-sindoor)';
            return (
              <button
                key={yr.year}
                type="button"
                onClick={() => setFocusedYear(yr.year)}
                className={`flex flex-col items-center gap-1 rounded-lg p-1.5 cursor-pointer transition-all ${
                  isSel ? 'bg-[var(--bg-subtle)] ring-1 ring-[var(--accent-sindoor)]' : 'hover:bg-[var(--bg-subtle)]/50'
                }`}
                title={`${yr.year}: ${val}/100 (${yr.band})`}
              >
                <span className="font-mono-tech text-[11px] font-bold text-[var(--ink-primary)]">
                  {val}
                </span>
                <div className="w-full h-20 rounded-md bg-[var(--bg-chart)] border border-[var(--border-hairline)] flex items-end overflow-hidden p-0.5">
                  <div
                    className="w-full rounded-sm transition-all"
                    style={{
                      height: `${Math.max(18, val)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
                <span className="font-mono-tech text-[11px] font-semibold text-[var(--ink-secondary)]">
                  {yr.year}
                </span>
              </button>
            );
          })}
        </div>

        {focusedYearObj && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3.5 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-serif-display text-lg font-bold text-[var(--ink-primary)]">
                {focusedYearObj.year} Outlook · {focusedYearObj.plainTheme}
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  focusedYearObj.band === 'Peak Period' || focusedYearObj.band === 'Supportive'
                    ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                    : focusedYearObj.band === 'Balanced'
                      ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                      : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                }`}
              >
                {focusedYearObj[curveMetric]}/100 · {focusedYearObj.band}
              </span>
            </div>
            <p className="text-[var(--ink-primary)] leading-relaxed">{focusedYearObj.plainExplanation}</p>
            <div className="flex flex-wrap gap-2 text-[11px] font-mono-tech text-[var(--ink-muted)]">
              <span>Career: {focusedYearObj.career}</span>
              <span>· Money: {focusedYearObj.money}</span>
              <span>· Love: {focusedYearObj.love}</span>
              <span>· Health: {focusedYearObj.health}</span>
              {isScholar && <span>· {focusedYearObj.scholarNote}</span>}
            </div>
          </div>
        )}
      </div>

      {/* Match Against My Past (Life Events Proof Journal) */}
      <div className="jyotish-card p-5 space-y-3.5">
        <div>
          <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)] flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[var(--accent-brass)]" />
            Match Against My Past (Verify Your Chart on Real Life Milestones)
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">
            Log a real milestone from your past (first job, marriage, relocation, windfall) to verify how your chart predicted that exact date.
          </p>
        </div>

        <form onSubmit={handleAddEvent} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
          <input
            type="date"
            value={evDate}
            onChange={(e) => setEvDate(e.target.value)}
            required
            aria-label="Past event date"
            className="sm:col-span-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1.5 font-mono-tech"
          />
          <select
            value={evCategory}
            onChange={(e) => setEvCategory(e.target.value as LifeEventCategory)}
            aria-label="Event category"
            className="sm:col-span-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1.5"
          >
            <option value="career">Career / Job Change</option>
            <option value="marriage">Marriage / Relationship</option>
            <option value="wealth">Money / Property</option>
            <option value="relocation">Relocation / Travel</option>
            <option value="education">Education / Exam</option>
            <option value="health">Health Turning Point</option>
          </select>
          <input
            type="text"
            value={evDesc}
            onChange={(e) => setEvDesc(e.target.value)}
            placeholder="What happened? (e.g. Promoted / Married / Moved cities)"
            className="sm:col-span-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1.5"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--accent-brass)] px-3 py-1.5 font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Check Match
          </button>
        </form>

        {evaluatedEvents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
            {evaluatedEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-peacock)]" />
                      {ev.description}
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      {formatDateDMY(ev.date)} · {ev.category}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] font-mono-tech text-[10px] font-bold">
                      {ev.alignmentScore}% Match
                    </span>
                    <button
                      type="button"
                      onClick={() => setSavedEvents((prev) => prev.filter((x) => x.id !== ev.id))}
                      className="text-[var(--ink-muted)] hover:text-[var(--accent-sindoor)] cursor-pointer"
                      aria-label="Delete event"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">{ev.plainExplanation}</p>
                {isScholar && (
                  <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">{ev.scholarBasis}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="jyotish-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {isScholar ? (
            (
              [
                ['vimshottari', tTerm('vimshottari')],
                ['yogini', tTerm('yogini')],
                ['chara', tTerm('chara')],
                ['ashtottari', tTerm('ashtottari')],
                ['kalachakra', tTerm('kalachakra')],
                ['narayana', tTerm('narayana')],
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
            ))
          ) : (
            <div className="text-sm font-serif-display font-bold text-[var(--ink-primary)]">
              Life Chapter Timeline — Past, Present &amp; Future Seasons
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => {
                setReaderMode('everyday');
                setSystem('vimshottari');
              }}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                !isScholar ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs' : 'text-[var(--ink-muted)]'
              }`}
            >
              Simple Language
            </button>
            <button
              type="button"
              onClick={() => setReaderMode('scholar')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                isScholar ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs' : 'text-[var(--ink-muted)]'
              }`}
            >
              Astrologer Details
            </button>
          </div>
          <label className="text-[var(--ink-muted)] font-medium">Check Date:</label>
          <input
            type="date"
            value={lookupDate}
            onChange={(e) => jumpToDate(e.target.value)}
            className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-1 font-mono-tech text-xs text-[var(--ink-primary)]"
          />
        </div>
      </div>

      {system === 'vimshottari' && (
        <>
          {runningChain.md && (
            <div className="jyotish-plate p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                  {isScholar ? tTerm('runningChapter') : 'Active Life Season'} · {formatDateDMY(lookupDate)}
                </div>
                <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                  {isScholar ? (
                    <>
                      {tPlanet(runningChain.md.planet)}
                      {runningChain.ad ? ` → ${tPlanet(runningChain.ad.planet)}` : ''}
                      {runningChain.pd ? ` → ${tPlanet(runningChain.pd.planet)}` : ''}
                      {runningChain.sd ? ` → ${tPlanet(runningChain.sd.planet)}` : ''}
                    </>
                  ) : (
                    <>
                      {PLAIN_CHAPTER_TITLE[runningChain.md.planet]}
                      {runningChain.ad ? ` · ${PLAIN_CHAPTER_TITLE[runningChain.ad.planet].replace(' Era', ' Phase')}` : ''}
                    </>
                  )}
                </div>
              </div>
              {runningChain.sd && (
                <div className="font-mono-tech text-xs text-[var(--accent-peacock)] font-semibold">
                  Current Micro-Window: {fmtDate(runningChain.sd.startDate)} → {fmtDate(runningChain.sd.endDate)}
                </div>
              )}
            </div>
          )}

          {/* Visual Proportional Mahadasha Timeline Bar */}
          <div className="jyotish-card p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--ink-primary)]">
                120-Year Vimshottari Life Strip (Click any chapter to inspect)
              </span>
              {runningChain.md && (() => {
                const sandhi = computeDashaSandhiStatus(runningChain.md, new Date(targetMs));
                return (
                  <span
                    className={`px-2 py-0.5 rounded font-mono-tech text-[11px] font-semibold ${
                      sandhi.inSandhi
                        ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                        : 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                    }`}
                    title={sandhi.note}
                  >
                    {sandhi.edge} · {sandhi.progressPct}%
                  </span>
                );
              })()}
            </div>
            <div className="flex h-7 w-full rounded-lg overflow-hidden border border-[var(--border-hairline)]">
              {mdList.map((md, idx) => {
                const widthPct = Math.max(4, (md.years / 120) * 100);
                const isSel = idx === selectedMDIndex;
                const isCur = isTargetNode(md);
                return (
                  <button
                    key={`strip-${md.planet}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedMDIndex(idx);
                      setSelectedADIndex(0);
                      setSelectedPDIndex(0);
                    }}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: isSel
                        ? PLANET_META[md.planet].color
                        : `color-mix(in srgb, ${PLANET_META[md.planet].color} ${isCur ? '28%' : '14%'}, transparent)`,
                    }}
                    title={`${md.planet} Mahadasha (${fmtDate(md.startDate)} → ${fmtDate(md.endDate)})`}
                    className={`h-full text-[10px] font-mono-tech font-bold border-r border-[var(--bg-surface)]/70 last:border-r-0 truncate px-1 cursor-pointer transition-opacity ${
                      isSel ? 'text-white' : 'text-[var(--ink-primary)] hover:opacity-85'
                    }`}
                  >
                    {md.planet.slice(0, 2)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Plain-English Interpretation + Harmony & Calibration */}
          {(() => {
            const pSigns = Object.fromEntries(
              chart.planetList.map((p) => [p.id, p.signIndex])
            ) as Record<PlanetId, number>;
            const harmony = scoreDashaHarmony(
              pSigns,
              activeMD.planet,
              activeAD?.planet || activeMD.planet
            );
            const profileKey = chart.input.id || chart.input.name;
            const periodKey = `dasha:${activeMD.planet}-${activeAD?.planet || activeMD.planet}`;
            const savedCal = calibrations[`${profileKey}::${periodKey}`];

            return (
              <div className="jyotish-card p-4 border-l-4 border-l-[var(--accent-brass)] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                    {isScholar
                      ? `${tPlanet(activeMD.planet)} → ${tPlanet(activeAD?.planet || activeMD.planet)}`
                      : `${PLAIN_CHAPTER_TITLE[activeMD.planet]} (${PLAIN_CHAPTER_TITLE[activeAD?.planet || activeMD.planet].replace(' Era', ' Phase')})`}{' '}
                    ({fmtDate(activeAD?.startDate || activeMD.startDate)} → {fmtDate(activeAD?.endDate || activeMD.endDate)})
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isScholar && (
                      <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-mono-tech text-[11px]">
                        MD–AD {harmony.relationHouse}/12 · {harmony.tone} ({harmony.score}/100)
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)] text-xs font-semibold">
                      {tVerdict(selectedPair.tone)}
                    </span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                  {localizeDashaChapterSummary(chart, selectedPair.narrative, lang)}
                </p>
                {isScholar && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[var(--ink-secondary)] pt-1">
                    <div className="rounded bg-[var(--bg-subtle)]/50 p-2.5">
                      <strong>{tPlanet(activeMD.planet)} (H{selMdPos.houseWholeSign} · {tSign(selMdPos.signIndex)}):</strong>{' '}
                      {localizePlanetConsiderationNarrative(chart, activeMD.planet, getPlanetInHouseReading(activeMD.planet, selMdPos.houseWholeSign), lang)}
                    </div>
                    {activeAD && (
                      <div className="rounded bg-[var(--bg-subtle)]/50 p-2.5">
                        <strong>{tPlanet(activeAD.planet)} (H{selAdPos.houseWholeSign} · {tSign(selAdPos.signIndex)}):</strong>{' '}
                        {localizePlanetConsiderationNarrative(chart, activeAD.planet, getPlanetInHouseReading(activeAD.planet, selAdPos.houseWholeSign), lang)}
                      </div>
                    )}
                  </div>
                )}

                {/* Prediction Calibration Journal */}
                <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--ink-muted)] font-medium">
                    Verify this period against real life:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['spot_on', 'Spot On'],
                        ['early', 'Happened Earlier'],
                        ['late', 'Happened Later'],
                        ['missed', 'Did Not Match'],
                      ] as Array<[CalibrationStatus, string]>
                    ).map(([status, label]) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() =>
                          setCalibration(profileKey, {
                            key: periodKey,
                            label: `${activeMD.planet}/${activeAD?.planet || activeMD.planet} (${fmtDate(activeAD?.startDate || activeMD.startDate)})`,
                            status,
                          })
                        }
                        className={`px-2 py-0.5 rounded border cursor-pointer transition-colors ${
                          savedCal?.status === status
                            ? 'border-[var(--accent-peacock)] bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)] font-semibold'
                            : 'border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Column 1: Mahadasha */}
            <div className="jyotish-card p-3.5 space-y-2">
              <h4 className="font-serif-display text-lg font-bold border-b border-[var(--border-hairline)] pb-1.5">
                1. Major Chapter (Mahadasha)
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
                          {PLANET_META[md.planet].symbol} {tPlanet(md.planet)}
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
                2. Sub-Chapter ({activeMD?.planet})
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
                3. Short Phase ({activeAD?.planet})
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
                4. Micro Window ({activePD?.planet})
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
                        <span>{sd.planet} Micro</span>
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
        </>
      )}

      {system === 'yogini' && (
        <div className="jyotish-card p-4 space-y-3">
          <div>
            <h3 className="font-serif-display text-xl font-bold">
              Yogini Dasha (36-Year Alternative Timing Cycle)
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Traditional 8-phase cycle used alongside Vimshottari to cross-check emotional, career, and spiritual shifts.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {chart.yoginiDashas.slice(0, 16).map((y, idx) => {
              const active = targetMs >= y.startDate.getTime() && targetMs < y.endDate.getTime();
              return (
                <div
                  key={`${y.yogini}-${idx}`}
                  className={`rounded-lg p-3 border text-xs space-y-1 ${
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
                  <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                    {fmtDate(y.startDate)} → {fmtDate(y.endDate)}
                  </div>
                  <p className="text-[11px] text-[var(--ink-secondary)]">
                    {YOGINI_MEANINGS[y.yogini] || ''}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {system === 'chara' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 jyotish-card p-4 space-y-3">
            <div>
              <h3 className="font-serif-display text-xl font-bold">
                Jaimini Chara Dasha (Sign-by-Sign Life Chapters)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Each sign period activates the life area it holds in your chart and the soul drivers placed inside or aspecting it.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {chart.charaDashas.map((c, idx) => {
                const active = targetMs >= c.startDate.getTime() && targetMs < c.endDate.getTime();
                return (
                  <div
                    key={`${c.signName}-${idx}`}
                    className={`rounded-lg p-3 border text-xs space-y-1 ${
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
                    <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      {fmtDate(c.startDate)} → {fmtDate(c.endDate)}
                    </div>
                    <p className="text-[11px] text-[var(--ink-secondary)]">
                      {describeSignPeriod(c.signIndex)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 jyotish-card p-4 space-y-3">
            <div>
              <h3 className="font-serif-display text-xl font-bold">
                Jaimini Soul Significators (Chara Karakas)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Planets ranked by their degree in sign to reveal which planet carries each major life role for you.
              </p>
            </div>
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
        <div className="jyotish-card p-4 space-y-3">
          <div>
            <h3 className="font-serif-display text-xl font-bold">
              Ashtottari Dasha (108-Year Cycle)
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              A classic 8-planet system (without Ketu) often consulted for Rahu-prominent charts to cross-verify timing shifts.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ashtottariList.map((a, idx) => {
              const pPos = chart.planets[a.planet];
              return (
                <div
                  key={`${a.planet}-${idx}`}
                  className={`rounded-lg p-3 border text-xs space-y-1 ${
                    a.isCurrent
                      ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                      : 'border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{a.planet}</span>
                    <span className="font-mono-tech">{a.years.toFixed(1)}y</span>
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                    {fmtDate(a.startDate)} → {fmtDate(a.endDate)}
                  </div>
                  <p className="text-[11px] text-[var(--ink-secondary)]">
                    {getPlanetInHouseReading(a.planet, pPos.houseWholeSign)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {system === 'kalachakra' && (
        <div className="jyotish-card p-4 space-y-3">
          <div>
            <h3 className="font-serif-display text-xl font-bold">
              Kalachakra Dasha ({kalachakraList[0]?.group} Sequence)
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Known as the “Wheel of Time” Dasha, driven by your Moon’s exact Navamsha quarter to highlight shifting sign themes and vitality.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {kalachakraList.map((k, idx) => (
              <div
                key={`${k.signName}-${idx}`}
                className={`rounded-lg p-3 border text-xs space-y-1 ${
                  k.isCurrent
                    ? 'border-[var(--accent-sindoor)] bg-[var(--badge-mixed-bg)]/50'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>{k.signName} ({SIGNS[k.signIndex].sanskrit})</span>
                  <span className="font-mono-tech">{k.years.toFixed(1)}y</span>
                </div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {fmtDate(k.startDate)} → {fmtDate(k.endDate)}
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)]">
                  {describeSignPeriod(k.signIndex)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {system === 'narayana' && (
        <div className="jyotish-card p-4 space-y-3">
          <div>
            <h3 className="font-serif-display text-xl font-bold">
              Narayana Dasha (Jaimini Progression)
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Steps through the 12 signs to spotlight which real-world life areas and environments take center stage in each multi-year phase.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {narayanaList.map((n, idx) => (
              <div
                key={`${n.signName}-${idx}`}
                className={`rounded-lg p-3 border text-xs space-y-1 ${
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
                <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {fmtDate(n.startDate)} → {fmtDate(n.endDate)}
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)]">
                  {describeSignPeriod(n.signIndex)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
