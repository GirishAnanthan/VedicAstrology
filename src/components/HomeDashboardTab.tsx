import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  HeartHandshake,
  MessageSquare,
  Send,
  Sparkles,
  Sun,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type { KundaliChart } from '../engine/types';
import { compute7DayForecast } from '../engine/dailyCosmic';
import { computeFullYearPredictions } from '../engine/yearlyPredictions';
import { useReaderMode } from '../context/ReaderModeContext';
import type { TabKey } from '../i18n/translations';
import { formatDateDMY } from '../utils/dateFormat';

interface HomeDashboardTabProps {
  chart: KundaliChart;
  onAskQuestion: (question: string) => void;
  onNavigateTab: (tab: TabKey) => void;
}

const QUICK_PROMPTS = [
  'How does my career growth look right now?',
  'Is this a good time to switch jobs or ask for a raise?',
  'What does my chart say about marriage & love?',
  'Should I buy property or make a major investment?',
];

export const HomeDashboardTab: React.FC<HomeDashboardTabProps> = ({
  chart,
  onAskQuestion,
  onNavigateTab,
}) => {
  const { readerMode, setReaderMode } = useReaderMode();
  const isScholar = readerMode === 'scholar';
  const [selectedOffset, setSelectedOffset] = useState<number>(0);
  const [quickQuestion, setQuickQuestion] = useState('');

  const sevenDay = useMemo(() => compute7DayForecast(chart), [chart]);
  const activeDay =
    sevenDay.find((d) => d.dayOffset === selectedOffset) ??
    sevenDay.find((d) => d.dayOffset === 0) ??
    sevenDay[0];

  const currentYear = new Date().getFullYear();
  const yrSummary = useMemo(
    () => computeFullYearPredictions(chart, currentYear),
    [chart, currentYear]
  );

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const scoreTone = (score: number) =>
    score >= 72
      ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
      : score >= 52
        ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
        : 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]';

  const barColor = (score: number) =>
    score >= 72
      ? 'var(--accent-peacock)'
      : score >= 52
        ? 'var(--accent-brass)'
        : 'var(--accent-sindoor)';

  const handleSubmitAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuestion.trim();
    if (!q) return;
    setQuickQuestion('');
    onAskQuestion(q);
  };

  const meters = activeDay.domainScores
    ? [
        { label: 'Mood & Calm', score: activeDay.domainScores.mood },
        { label: 'Work & Visibility', score: activeDay.domainScores.career },
        { label: 'Money & Deals', score: activeDay.domainScores.money },
        { label: 'Love & Bonds', score: activeDay.domainScores.love },
        { label: 'Energy', score: activeDay.domainScores.energy },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Hero Greeting + Reader Depth Switch */}
      <div className="jyotish-card p-5 sm:p-6 space-y-5 border-l-4 border-l-[var(--accent-peacock)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[var(--accent-peacock)] flex items-center gap-1.5">
              <Sun className="w-4 h-4" />
              {activeDay.shortWeekday} · {formatDateDMY(activeDay.dateLabel)}
              {isScholar && ` · ${activeDay.todayMoonSign} (${activeDay.todayNakshatra})`}
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
              {greeting}, {chart.input.name}
            </h2>
            <p className="text-sm sm:text-base font-medium text-[var(--ink-secondary)]">
              {activeDay.plainHeadline || activeDay.taraBala.meaning}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setReaderMode('everyday')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    !isScholar
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Simple Language
                </button>
                <button
                  type="button"
                  onClick={() => setReaderMode('scholar')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    isScholar
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Astrologer Details
                </button>
              </div>
              <span
                className={`px-3 py-1 rounded-full font-mono-tech text-xs font-bold ${scoreTone(
                  activeDay.score
                )}`}
              >
                {activeDay.score}/100
              </span>
            </div>
            <div className="flex flex-wrap justify-end gap-1.5 text-[11px]">
              {activeDay.luckyColor && (
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                  Color: <strong>{activeDay.luckyColor}</strong>
                </span>
              )}
              {activeDay.luckyNumber !== undefined && (
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                  Number: <strong>{activeDay.luckyNumber}</strong>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 7-Day Interactive Strip */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-[var(--ink-muted)] uppercase tracking-wider">
            7-Day Personal Flow (Click any day to preview)
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {sevenDay.map((d) => {
              const offset = d.dayOffset ?? 0;
              const isSelected = offset === selectedOffset;
              return (
                <button
                  key={d.dateLabel}
                  type="button"
                  onClick={() => setSelectedOffset(offset)}
                  className={`rounded-xl border p-2 text-center cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[var(--accent-sindoor)] bg-[var(--accent-sindoor)]/10 shadow-xs'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-chart)] hover:bg-[var(--bg-subtle)]/70'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-[var(--ink-muted)] truncate">
                    {d.shortWeekday}
                  </div>
                  <div className="text-[11px] font-bold text-[var(--ink-primary)] mt-0.5">
                    {d.shortDate}
                  </div>
                  <div
                    className={`mt-1 inline-block px-1.5 py-0.5 rounded font-mono-tech text-[10px] font-bold ${scoreTone(
                      d.score
                    )}`}
                  >
                    {d.score}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Today's 5 Domain Micro-Meters */}
        {meters.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
            {meters.map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                    {m.label}
                  </span>
                  <span className="font-mono-tech text-[11px] font-bold text-[var(--ink-primary)]">
                    {m.score}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${m.score}%`,
                      backgroundColor: barColor(m.score),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Best Timing Windows & Do / Don't */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
          <div className="rounded-xl bg-[var(--badge-benefic-bg)]/40 border border-[var(--accent-peacock)]/20 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--badge-benefic-ink)] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Best Moves for {activeDay.shortWeekday}
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--badge-benefic-ink)] flex items-center gap-1">
                <Clock className="w-3 h-3" /> {activeDay.powerWindow}
              </span>
            </div>
            <ul className="space-y-1 text-[var(--ink-primary)]">
              {activeDay.dos.map((d, i) => (
                <li key={i}>• {d}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[var(--badge-mixed-bg)]/45 border border-[var(--accent-brass)]/25 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--badge-mixed-ink)] flex items-center gap-1.5">
                <XCircle className="w-4 h-4" />
                Things to Avoid
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--badge-mixed-ink)]">
                Caution: {activeDay.cautionWindow}
              </span>
            </div>
            <ul className="space-y-1 text-[var(--ink-primary)]">
              {activeDay.donts.map((d, i) => (
                <li key={i}>• {d}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-lg bg-[var(--bg-subtle)]/60 px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
          <strong className="text-[var(--ink-primary)]">Simple Focus:</strong>{' '}
          {isScholar
            ? `${activeDay.taraBala.meaning} ${activeDay.dailyRitual}`
            : `${activeDay.chandrabala.meaning} ${activeDay.dailyRitual}`}
        </div>
      </div>

      {/* Inline Ask Bar ("Vaani-style" Conversational Entry Point) */}
      <div className="jyotish-card p-5 space-y-3.5 border-l-4 border-l-[var(--accent-sindoor)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)] flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[var(--accent-sindoor)]" />
              Ask About Your Chart &amp; Upcoming Decisions
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Get an instant, chart-accurate plain-English answer with exact timing windows — completely offline and private.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('enquiry')}
            className="text-xs font-semibold text-[var(--accent-sindoor)] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Open Full Q&amp;A Thread <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmitAsk} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={quickQuestion}
            onChange={(e) => setQuickQuestion(e.target.value)}
            placeholder="Ask anything — e.g. When should I switch jobs? Is 2027 good for buying home?"
            className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-chart)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-sindoor)]"
          />
          <button
            type="submit"
            disabled={!quickQuestion.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-sindoor)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Ask Chart
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onAskQuestion(q)}
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-3 py-1 text-xs text-[var(--ink-secondary)] hover:border-[var(--accent-brass)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* What's Happening Right Now + Fast Entry Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 jyotish-card p-5 space-y-3">
          <div className="text-xs font-semibold text-[var(--accent-brass)] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            What’s Happening in Your Life Right Now
          </div>
          <p className="text-sm text-[var(--ink-primary)] leading-relaxed">
            {activeDay.activeNowStory || yrSummary.executiveSummary}
          </p>
          <div className="pt-2 border-t border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)] space-y-1">
            <div>
              <strong>{currentYear} Verdict:</strong> {yrSummary.overallVerdict} ({yrSummary.overallScore}/100)
            </div>
            <div>
              <strong>Best Action Months:</strong> {yrSummary.peakMonths.join(', ')}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('yearly')}
            className="jyotish-card p-4 text-left hover:border-[var(--accent-peacock)] transition-colors cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between text-[var(--accent-peacock)]">
              <span className="font-serif-display text-lg font-bold">
                {currentYear} Full Year Guide
              </span>
              <CalendarDays className="w-4 h-4" />
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Clear Go/Wait verdicts for job, property, marriage, travel & month-by-month calendar.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('milan')}
            className="jyotish-card p-4 text-left hover:border-[var(--accent-sindoor)] transition-colors cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between text-[var(--accent-sindoor)]">
              <span className="font-serif-display text-lg font-bold">
                Relationship &amp; Matchmaking
              </span>
              <HeartHandshake className="w-4 h-4" />
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Emotional bond, communication rhythm, stability & shared future years with a partner.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('dashas')}
            className="jyotish-card p-4 text-left hover:border-[var(--accent-brass)] transition-colors cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between text-[var(--accent-brass)]">
              <span className="font-serif-display text-lg font-bold">
                Life Chapter Timeline
              </span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              See your major multi-year seasons and which dates bring your next big shift.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('overview')}
            className="jyotish-card p-4 text-left hover:border-[var(--ink-primary)] transition-colors cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between text-[var(--ink-primary)]">
              <span className="font-serif-display text-lg font-bold">
                Your Birth Chart (Kundali)
              </span>
              <Compass className="w-4 h-4" />
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Interactive chart wheel, house-by-house meaning, and deeper astrological placement view.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
