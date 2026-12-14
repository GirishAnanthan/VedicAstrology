import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bot, CheckCircle2, FileDown, HeartHandshake, MessageSquare, Send, Sparkles, Trash2 } from 'lucide-react';
import type { BirthInput, KundaliChart } from '../engine/types';
import { buildKundaliChart } from '../engine/chartBuilder';
import { answerLiveEnquiry, type EnquiryResponse } from '../engine/enquiry';
import { askAICopilot, type AIProvider } from '../engine/aiCopilot';
import { exportPrintableKundaliReport } from '../utils/pdfReport';
import { useLang } from '../i18n/LanguageContext';
import { useReaderMode, type CalibrationStatus } from '../context/ReaderModeContext';
import { localizeEnquiryAnswer } from '../i18n/localizedNarrative';
import { formatDateDMY, formatTimeDMY } from '../utils/dateFormat';

interface LiveEnquiryTabProps {
  chart: KundaliChart;
  profiles?: BirthInput[];
  pendingQuestion?: string | null;
  onConsumePendingQuestion?: () => void;
}

const SUGGESTED_QUESTIONS = [
  'How does my career growth look, and when is my next big breakthrough?',
  'What does my chart say about marriage, love, and partner compatibility?',
  'What is my outlook for money, savings, and buying property?',
  'Is foreign travel, visa approval, or living abroad supported for me?',
  'What health habits and energy strengths should I keep in mind?',
  'What is my main life purpose and what brings me peace of mind?',
  'Should I leave my job to start a business and relocate abroad?',
];

const ENQUIRY_STORAGE_PREFIX = 'jyotish_enquiry_history_v1_';
const AI_KEY_STORAGE = 'jyotish_optional_ai_config_v1';

interface ExtendedEnquiry extends EnquiryResponse {
  aiNarrative?: string;
}

export const LiveEnquiryTab: React.FC<LiveEnquiryTabProps> = ({
  chart,
  profiles = [],
  pendingQuestion,
  onConsumePendingQuestion,
}) => {
  const { lang, tTerm, tSign, tPlanet } = useLang();
  const { readerMode, setReaderMode, calibrations, setCalibration } = useReaderMode();
  const isScholar = readerMode === 'scholar';
  const profileKey = `${ENQUIRY_STORAGE_PREFIX}${chart.input.id || chart.input.name}`;

  const [history, setHistory] = useState<ExtendedEnquiry[]>(() => {
    try {
      const raw = localStorage.getItem(profileKey);
      return raw ? (JSON.parse(raw) as ExtendedEnquiry[]) : [];
    } catch {
      return [];
    }
  });

  const [questionInput, setQuestionInput] = useState('');
  const [partnerId, setPartnerId] = useState<string>('');
  const [useHoraryNum, setUseHoraryNum] = useState(false);
  const [horaryNum, setHoraryNum] = useState(108);
  const [expandedEvidence, setExpandedEvidence] = useState<Record<string, boolean>>({});

  // Optional AI Copilot state (completely optional — off by default!)
  const [showAISettings, setShowAISettings] = useState(false);
  const [useAICopilot, setUseAICopilot] = useState(false);
  const [aiProvider, setAiProvider] = useState<AIProvider>(() => {
    try {
      const raw = localStorage.getItem(AI_KEY_STORAGE);
      return raw ? (JSON.parse(raw).provider as AIProvider) || 'gemini' : 'gemini';
    } catch {
      return 'gemini';
    }
  });
  const [aiKey, setAiKey] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(AI_KEY_STORAGE);
      return raw ? String(JSON.parse(raw).apiKey || '') : '';
    } catch {
      return '';
    }
  });
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(profileKey);
      setHistory(raw ? (JSON.parse(raw) as ExtendedEnquiry[]) : []);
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

  useEffect(() => {
    try {
      localStorage.setItem(AI_KEY_STORAGE, JSON.stringify({ provider: aiProvider, apiKey: aiKey }));
    } catch {
      // ignore
    }
  }, [aiProvider, aiKey]);

  const activeMD = useMemo(
    () => chart.vimshottariDashas.find((d) => d.isCurrent) ?? chart.vimshottariDashas[0],
    [chart]
  );
  const activeAD = useMemo(
    () => activeMD?.children?.find((d) => d.isCurrent) ?? activeMD?.children?.[0],
    [activeMD]
  );

  const partnerChart = useMemo(() => {
    if (!partnerId) return undefined;
    const found = profiles.find((p) => p.id === partnerId);
    return found ? buildKundaliChart(found) : undefined;
  }, [partnerId, profiles]);

  const submitQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setAiError(null);

    // Always compute the instant, offline multi-system Vedic response
    const resp = answerLiveEnquiry(chart, trimmed, {
      horaryNumber: useHoraryNum ? horaryNum : undefined,
      priorEnquiry: history[0],
      partnerChart,
    });

    const entry: ExtendedEnquiry = { ...resp };

    // Optional AI Copilot enhancement only when user explicitly opts in & provides an API key
    if (useAICopilot && aiKey.trim()) {
      setAiLoading(true);
      try {
        const priorTurns = history.slice(0, 4).map((h) => ({
          question: h.question,
          answer: h.aiNarrative || h.directAnswer,
        }));
        const aiText = await askAICopilot(chart, trimmed, priorTurns, {
          provider: aiProvider,
          apiKey: aiKey,
          lang,
        });
        entry.aiNarrative = aiText;
      } catch (err) {
        setAiError(
          err instanceof Error
            ? `${err.message} (Showing built-in offline Vedic reading below.)`
            : 'AI Copilot request failed; showing built-in offline Vedic reading.'
        );
      } finally {
        setAiLoading(false);
      }
    }

    setHistory((prev) => [entry, ...prev]);
    setExpandedEvidence((prev) => ({ ...prev, [entry.id]: isScholar }));
    setQuestionInput('');
  };

  useEffect(() => {
    if (pendingQuestion && pendingQuestion.trim()) {
      const q = pendingQuestion;
      onConsumePendingQuestion?.();
      void submitQuestion(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuestion]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuestion(questionInput);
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
              {tTerm('enquiryTitle')}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Works 100% offline with zero API key needed — plus optional AI Copilot mode if you choose to connect your own Gemini or OpenAI key.
            </p>
          </div>
          <div className="text-right text-xs text-[var(--ink-secondary)] space-y-1.5">
            {isScholar ? (
              <>
                <div>
                  {tSign(chart.ascendant.signIndex)} · {tSign(chart.planets.Moon.signIndex)}
                </div>
                <div className="text-[var(--accent-peacock)] font-semibold">
                  {tTerm('runningChapter')}: {tPlanet(activeMD?.planet || 'Sun')} / {tPlanet(activeAD?.planet || 'Sun')}
                </div>
              </>
            ) : (
              <div className="text-[var(--accent-peacock)] font-semibold">
                Personalized Guidance for {chart.input.name}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5">
                <button
                  type="button"
                  onClick={() => setReaderMode('everyday')}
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
              <button
                type="button"
                onClick={() =>
                  exportPrintableKundaliReport(chart, {
                    sections: ['enquiry'],
                    enquiryHistory: history,
                    lang,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 font-semibold text-[var(--ink-primary)] hover:opacity-90 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                Export Q&amp;A PDF
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder={tTerm('askPlaceholder')}
              className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-chart)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-sindoor)]"
            />
            <button
              type="submit"
              disabled={!questionInput.trim() || aiLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-sindoor)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {aiLoading ? '...' : tTerm('getReading')}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={useHoraryNum}
                  onChange={(e) => setUseHoraryNum(e.target.checked)}
                  className="accent-[var(--accent-sindoor)]"
                />
                Add a lucky / question number (1–249)
              </label>
              {profiles.length > 1 && (
                <label className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                  <HeartHandshake className="w-3.5 h-3.5 text-[var(--accent-sindoor)]" />
                  <select
                    value={partnerId}
                    onChange={(e) => setPartnerId(e.target.value)}
                    aria-label="Optional partner profile"
                    className="rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 text-xs text-[var(--ink-primary)]"
                  >
                    <option value="">Just for {chart.input.name}</option>
                    {profiles
                      .filter((p) => p.id !== chart.input.id)
                      .map((p) => (
                        <option key={p.id || p.name} value={p.id || p.name}>
                          Include Partner: {p.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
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

              <button
                type="button"
                onClick={() => setShowAISettings((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-indigo)] hover:underline cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
                {useAICopilot && aiKey ? 'AI Copilot: On (Optional)' : 'Optional: AI Copilot Settings'}
              </button>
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

        {showAISettings && (
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={useAICopilot}
                  onChange={(e) => setUseAICopilot(e.target.checked)}
                  className="accent-[var(--accent-sindoor)]"
                />
                Enable AI Copilot (Optional — leaves built-in engine active without a key)
              </label>
              <span className="text-[11px] text-[var(--ink-muted)]">Stored locally in your browser only</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as AIProvider)}
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
              >
                <option value="gemini">Google Gemini (gemini-2.5-flash)</option>
                <option value="openai">OpenAI (gpt-4o-mini)</option>
              </select>
              <input
                type="password"
                value={aiKey}
                onChange={(e) => setAiKey(e.target.value)}
                placeholder="Optional: Paste your Gemini or OpenAI API key..."
                className="flex-1 min-w-[220px] rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-tech"
              />
            </div>
          </div>
        )}

        {aiError && (
          <div className="rounded-lg bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)] px-3 py-2 text-xs">
            {aiError}
          </div>
        )}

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
                onClick={() => void submitQuestion(q)}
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
            Type any simple or multi-part question above to receive a clear, plain-English reading with your best upcoming dates and practical advice.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {history.map((item, turnIdx) => {
            const showDetails = expandedEvidence[item.id] ?? isScholar;
            const locItem = localizeEnquiryAnswer(item, chart, lang);
            const chartProfileKey = chart.input.id || chart.input.name;
            const calKey = `enquiry:${item.id}`;
            const calVal = calibrations[`${chartProfileKey}::${calKey}`];
            return (
              <div key={item.id} className="space-y-2.5">
                {/* User Chat Bubble */}
                <div className="flex justify-end">
                  <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-[var(--accent-sindoor)] text-white px-4 py-2.5 shadow-xs space-y-1">
                    <div className="text-sm font-semibold">“{item.question}”</div>
                    <div className="flex flex-wrap items-center justify-end gap-2 text-[10px] opacity-85">
                      <span>{item.topicLabel}</span>
                      {item.partnerContextUsed && <span>· With {item.partnerContextUsed}</span>}
                      <span>· {formatTimeDMY(item.askedAtISO)}</span>
                      {item.horaryNumberUsed && <span>· #{item.horaryNumberUsed}</span>}
                    </div>
                  </div>
                </div>

                {/* Assistant Chat Bubble */}
                <div className="jyotish-card rounded-2xl rounded-tl-sm p-5 space-y-4 border-l-4 border-l-[var(--accent-peacock)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                    <span className="w-6 h-6 rounded-full bg-[var(--accent-peacock)]/15 text-[var(--accent-peacock)] flex items-center justify-center">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <span>{isScholar ? 'Jyotish Engine Synthesis' : 'Personal Chart Guide'}</span>
                    {lang === 'en' && item.decisionSummary && (
                      <span className="text-[11px] font-medium text-[var(--accent-sindoor)]">
                        · {item.decisionSummary}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.confidenceScore !== undefined && (
                      <span className="px-2 py-1 rounded-full text-xs font-mono-tech font-bold bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                        {item.confidenceScore}/100
                      </span>
                    )}
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${verdictBadge(
                        item.verdict
                      )}`}
                    >
                      {locItem.verdict}
                    </span>
                  </div>
                </div>

                {item.aiNarrative && (
                  <div className="rounded-lg border border-[var(--accent-peacock)]/40 bg-[var(--badge-benefic-bg)]/35 p-3.5 space-y-1.5">
                    <div className="text-xs font-semibold text-[var(--accent-peacock)] flex items-center gap-1">
                      <Bot className="w-3.5 h-3.5" /> AI Copilot
                    </div>
                    <p className="text-sm text-[var(--ink-primary)] leading-relaxed whitespace-pre-line">
                      {item.aiNarrative}
                    </p>
                  </div>
                )}

                {/* Clear Direct Answer */}
                <p className="text-sm text-[var(--ink-primary)] leading-relaxed">
                  {locItem.directAnswer}
                </p>

                {/* Why This Applies to Your Birth Chart */}
                {lang === 'en' && item.whyThisApplies && (
                  <div className="rounded-lg bg-[var(--bg-subtle)]/70 border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs text-[var(--ink-primary)] leading-relaxed">
                    <span className="font-semibold text-[var(--accent-peacock)]">
                      Why this applies to your birth chart:{' '}
                    </span>
                    {item.whyThisApplies}
                  </div>
                )}

                {/* Upcoming Timing Windows */}
                {item.timingWindows.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--ink-secondary)]">
                      Best Upcoming Dates &amp; Windows:
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {item.timingWindows.map((win, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-semibold gap-1">
                            <span className="text-[var(--accent-sindoor)]">
                              {isScholar && win.scholarLabel ? win.scholarLabel : win.label}
                            </span>
                            <span className="font-mono-tech text-[11px] text-[var(--accent-peacock)] shrink-0">
                              {win.score}% match
                            </span>
                          </div>
                          <div className="font-mono-tech text-[11px] text-[var(--ink-primary)]">
                            {formatDateDMY(win.startDate)} → {formatDateDMY(win.endDate)}
                          </div>
                          <div className="text-[11px] text-[var(--ink-secondary)]">{win.reason}</div>
                          {win.actionCue && (
                            <div className="text-[10px] text-[var(--accent-brass)] font-medium">
                              {win.actionCue}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Guidance & Remedies */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg bg-[var(--badge-benefic-bg)]/35 border border-[var(--accent-peacock)]/20 p-3 space-y-1">
                    <div className="font-semibold text-[var(--badge-benefic-ink)] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      What to Do Next
                    </div>
                    {lang === 'en' && item.whatToDo && item.whatToDo.length > 0 ? (
                      <ul className="space-y-1 text-[var(--ink-primary)]">
                        {item.whatToDo.map((d, idx) => (
                          <li key={idx}>• {d}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[var(--ink-secondary)]">{item.actionableGuidance}</p>
                    )}
                  </div>

                  <div className="rounded-lg bg-[var(--badge-mixed-bg)]/40 border border-[var(--accent-brass)]/20 p-3 space-y-1">
                    <div className="font-semibold text-[var(--badge-mixed-ink)] flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      What to Avoid
                    </div>
                    {lang === 'en' && item.whatToAvoid && item.whatToAvoid.length > 0 ? (
                      <ul className="space-y-1 text-[var(--ink-primary)]">
                        {item.whatToAvoid.map((a, idx) => (
                          <li key={idx}>• {a}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[var(--ink-secondary)]">Avoid rushing major decisions without double-checking details.</p>
                    )}
                  </div>

                  <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3 space-y-1">
                    <div className="font-semibold text-[var(--accent-brass)]">
                      Helpful Daily Practice
                    </div>
                    <p className="text-[var(--ink-secondary)]">{item.upayaTip}</p>
                  </div>
                </div>

                {/* Contextual Follow-Up Question Chips on Latest Reply */}
                {turnIdx === 0 && lang === 'en' && item.followUpSuggestions && item.followUpSuggestions.length > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                      Ask a Follow-Up:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.followUpSuggestions.map((fq) => (
                        <button
                          key={fq}
                          type="button"
                          onClick={() => void submitQuestion(fq)}
                          className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent-peacock)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
                        >
                          {fq}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Chart Breakdown Toggle + Feedback Calibration */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-hairline)]/60">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEvidence((prev) => ({ ...prev, [item.id]: !showDetails }))
                    }
                    className="text-xs font-semibold text-[var(--accent-indigo)] hover:underline cursor-pointer"
                  >
                    {showDetails
                      ? isScholar
                        ? 'Hide Multi-System Evidence ▲'
                        : 'Hide How Your Chart Supports This ▲'
                      : isScholar
                        ? 'Show Multi-System Evidence (Parashari, KP, Jaimini, Nadi, Prashna) ▼'
                        : 'See How Your Birth Chart Supports This ▼'}
                  </button>

                  <div className="flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                    <span>Resonates?</span>
                    {(
                      [
                        ['spot_on', 'Spot On'],
                        ['early', 'Partly'],
                        ['missed', 'Not Quite'],
                      ] as Array<[CalibrationStatus, string]>
                    ).map(([status, label]) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() =>
                          setCalibration(chartProfileKey, {
                            key: calKey,
                            label: item.question.slice(0, 60),
                            status,
                          })
                        }
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold cursor-pointer ${
                          calVal?.status === status
                            ? 'border-[var(--accent-peacock)] bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                            : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {showDetails && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    {item.evidence.map((ev) => (
                      <div
                        key={ev.system}
                        className="rounded-lg border border-[var(--border-hairline)] p-2.5 space-y-1"
                      >
                        <div className="font-semibold text-[var(--accent-sindoor)]">
                          {isScholar ? ev.system : ev.plainTitle || ev.system}
                        </div>
                        <p className="text-[var(--ink-secondary)] leading-relaxed">{ev.summary}</p>
                        {isScholar && ev.scholarNote && (
                          <p className="font-mono-tech text-[10px] text-[var(--ink-muted)] pt-1 border-t border-[var(--border-hairline)]/60">
                            {ev.scholarNote}
                          </p>
                        )}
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
