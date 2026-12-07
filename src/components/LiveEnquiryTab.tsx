import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Send, Sparkles, Trash2 } from 'lucide-react';
import type { KundaliChart } from '../engine/types';
import { answerLiveEnquiry, type EnquiryResponse } from '../engine/enquiry';

interface LiveEnquiryTabProps {
  chart: KundaliChart;
}

const SUGGESTED_QUESTIONS = [
  'How does my career growth look, and when is my next big breakthrough?',
  'What does my chart say about marriage, love, and partner compatibility?',
  'What is my outlook for money, savings, and buying property?',
  'Is foreign travel, visa approval, or living abroad supported for me?',
  'What health habits and energy strengths should I keep in mind?',
  'What is my main life purpose and what brings me peace of mind?',
  'Is this a good time to start a new business or make a big decision?',
];

const ENQUIRY_STORAGE_PREFIX = 'jyotish_enquiry_history_v1_';

export const LiveEnquiryTab: React.FC<LiveEnquiryTabProps> = ({ chart }) => {
  const profileKey = `${ENQUIRY_STORAGE_PREFIX}${chart.input.id || chart.input.name}`;

  const [history, setHistory] = useState<EnquiryResponse[]>(() => {
    try {
      const raw = localStorage.getItem(profileKey);
      return raw ? (JSON.parse(raw) as EnquiryResponse[]) : [];
    } catch {
      return [];
    }
  });

  const [questionInput, setQuestionInput] = useState('');
  const [useHoraryNum, setUseHoraryNum] = useState(false);
  const [horaryNum, setHoraryNum] = useState(108);
  const [expandedEvidence, setExpandedEvidence] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(profileKey);
      setHistory(raw ? (JSON.parse(raw) as EnquiryResponse[]) : []);
    } catch {
      setHistory([]);
    }
  }, [profileKey]);

  useEffect(() => {
    try {
      localStorage.setItem(profileKey, JSON.stringify(history));
    } catch {
      // ignore storage errors
    }
  }, [profileKey, history]);

  const activeMD = useMemo(
    () => chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0],
    [chart]
  );
  const activeAD = useMemo(
    () => activeMD?.children?.find((d) => d.isCurrent) ?? activeMD?.children?.[0],
    [activeMD]
  );

  const submitQuestion = (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    const resp = answerLiveEnquiry(chart, trimmed, {
      horaryNumber: useHoraryNum ? horaryNum : undefined,
      priorTopic: history[0]?.topic,
    });
    setHistory((prev) => [resp, ...prev]);
    setExpandedEvidence((prev) => ({ ...prev, [resp.id]: true }));
    setQuestionInput('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(questionInput);
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(profileKey);
    } catch {
      // ignore
    }
  };

  const verdictBadge = (verdict: EnquiryResponse['verdict']) => {
    if (verdict === 'Strong Positive Outlook') {
      return 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]';
    }
    if (verdict === 'Positive with Steady Effort') {
      return 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]';
    }
    if (verdict === 'Mixed & Evolving') {
      return 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]';
    }
    return 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]';
  };

  return (
    <div className="space-y-5">
      {/* Enquiry Prompt Box */}
      <div className="jyotish-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="font-serif-display text-2xl font-bold text-[var(--ink-primary)] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--accent-sindoor)]" />
              Ask About Your Horoscope
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Ask any question in plain English and get a personalized reading based on {chart.input.name}’s birth chart, timing cycles, and today’s sky.
            </p>
          </div>
          <div className="text-right text-xs text-[var(--ink-secondary)]">
            <div>
              {chart.ascendant.signName} Rising · {chart.planets.Moon.signName} Moon
            </div>
            <div className="text-[var(--accent-peacock)] font-semibold">
              Current Chapter: {activeMD?.planet} / {activeAD?.planet}
            </div>
          </div>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder={`Ask about ${chart.input.name}'s career, marriage, finances, health, travel, or timing...`}
              className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-chart)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-sindoor)]"
            />
            <button
              type="submit"
              disabled={!questionInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-sindoor)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Get Reading
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={useHoraryNum}
                  onChange={(e) => setUseHoraryNum(e.target.checked)}
                  className="accent-[var(--accent-sindoor)]"
                />
                Add a lucky / question number (1–249)
              </label>
              {useHoraryNum && (
                <input
                  type="number"
                  min={1}
                  max={249}
                  value={horaryNum}
                  onChange={(e) =>
                    setHoraryNum(Math.max(1, Math.min(249, Number(e.target.value) || 1)))
                  }
                  className="w-20 rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 font-mono-tech text-xs"
                  aria-label="Question Number"
                />
              )}
            </div>

            {history.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--accent-sindoor)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear History ({history.length})
              </button>
            )}
          </div>
        </form>

        {/* Quick Suggested Questions */}
        <div className="pt-1 space-y-1.5">
          <div className="text-[11px] font-medium text-[var(--ink-muted)]">
            Popular Questions (Click to Ask):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitQuestion(q)}
                className="text-left rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-3 py-1 text-xs text-[var(--ink-secondary)] hover:border-[var(--accent-brass)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Responses Feed */}
      {history.length === 0 ? (
        <div className="jyotish-plate p-8 text-center space-y-2">
          <MessageSquare className="w-7 h-7 mx-auto text-[var(--accent-brass)]" />
          <div className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
            Ask a Question About {chart.input.name}
          </div>
          <p className="text-xs text-[var(--ink-muted)] max-w-lg mx-auto">
            Type any question above or tap one of the quick questions to receive a clear, plain-English answer along with your best upcoming dates and practical advice.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => {
            const showDetails = expandedEvidence[item.id] ?? true;
            return (
              <div key={item.id} className="jyotish-card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                      <span className="text-[var(--accent-brass)] font-semibold">{item.topicLabel}</span>
                      <span>·</span>
                      <span>{new Date(item.askedAtISO).toLocaleString()}</span>
                      {item.horaryNumberUsed && (
                        <>
                          <span>·</span>
                          <span>Question #{item.horaryNumberUsed}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif-display text-xl font-bold text-[var(--ink-primary)]">
                      “{item.question}”
                    </h3>
                  </div>

                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${verdictBadge(
                      item.verdict
                    )}`}
                  >
                    {item.verdict}
                  </span>
                </div>

                {/* Clear Direct Answer */}
                <p className="text-sm text-[var(--ink-primary)] leading-relaxed">
                  {item.directAnswer}
                </p>

                {/* Upcoming Timing Windows */}
                {item.timingWindows.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--ink-secondary)]">
                      Best Upcoming Dates & Windows:
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {item.timingWindows.map((win, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span className="text-[var(--accent-sindoor)]">{win.label}</span>
                            <span className="font-mono-tech text-[11px] text-[var(--accent-peacock)]">
                              {win.score}% match
                            </span>
                          </div>
                          <div className="font-mono-tech text-[11px] text-[var(--ink-primary)]">
                            {win.startDate} → {win.endDate}
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)]">{win.reason}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Guidance & Remedies */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
                    <div className="font-semibold text-[var(--accent-peacock)] mb-1">
                      What You Can Do Next
                    </div>
                    <p className="text-[var(--ink-secondary)]">{item.actionableGuidance}</p>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
                    <div className="font-semibold text-[var(--accent-brass)] mb-1">
                      Helpful Daily Practice
                    </div>
                    <p className="text-[var(--ink-secondary)]">{item.upayaTip}</p>
                  </div>
                </div>

                {/* 5-System Evidence Toggle */}
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEvidence((prev) => ({ ...prev, [item.id]: !showDetails }))
                    }
                    className="text-xs font-semibold text-[var(--accent-indigo)] hover:underline cursor-pointer"
                  >
                    {showDetails
                      ? 'Hide Chart Details Behind This Answer ▲'
                      : 'See Chart Details Behind This Answer ▼'}
                  </button>

                  {showDetails && (
                    <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                      {item.evidence.map((ev) => (
                        <div
                          key={ev.system}
                          className="rounded-lg border border-[var(--border-hairline)] p-2.5 space-y-1"
                        >
                          <div className="font-semibold text-[var(--accent-sindoor)]">
                            {ev.system}
                          </div>
                          <p className="text-[var(--ink-secondary)] leading-relaxed">{ev.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
