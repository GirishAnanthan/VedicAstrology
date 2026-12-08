import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarRange,
  Check,
  Clock,
  Compass,
  Edit3,
  Eye,
  FileDown,
  Globe2,
  HeartHandshake,
  Layers,
  MessageSquare,
  Moon,
  Plus,
  Share2,
  Sparkles,
  Sun,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import type { AyanamshaType, BirthInput } from './engine/types';
import { buildKundaliChart } from './engine/chartBuilder';
import { createRightNowPrashna, SAMPLE_PROFILES } from './data/sampleCharts';
import { type ChartStyle } from './components/KundaliChartSVG';
import { BirthProfileModal } from './components/BirthProfileModal';
import { OverviewTab } from './components/OverviewTab';
import { LanguageProvider } from './i18n/LanguageContext';

const PredictionsTab = React.lazy(() =>
  import('./components/PredictionsTab').then((m) => ({ default: m.PredictionsTab }))
);
const YearlyPredictionsTab = React.lazy(() =>
  import('./components/YearlyPredictionsTab').then((m) => ({ default: m.YearlyPredictionsTab }))
);
const DashasTab = React.lazy(() =>
  import('./components/DashasTab').then((m) => ({ default: m.DashasTab }))
);
const StrengthsVargasTab = React.lazy(() =>
  import('./components/StrengthsVargasTab').then((m) => ({ default: m.StrengthsVargasTab }))
);
const YogasTab = React.lazy(() =>
  import('./components/YogasTab').then((m) => ({ default: m.YogasTab }))
);
const GocharPanchangTab = React.lazy(() =>
  import('./components/GocharPanchangTab').then((m) => ({ default: m.GocharPanchangTab }))
);
const KundaliMilanTab = React.lazy(() =>
  import('./components/KundaliMilanTab').then((m) => ({ default: m.KundaliMilanTab }))
);
const KPAndJaiminiTab = React.lazy(() =>
  import('./components/KPAndJaiminiTab').then((m) => ({ default: m.KPAndJaiminiTab }))
);
const NadiAndPrashnaTab = React.lazy(() =>
  import('./components/NadiAndPrashnaTab').then((m) => ({ default: m.NadiAndPrashnaTab }))
);
const LiveEnquiryTab = React.lazy(() =>
  import('./components/LiveEnquiryTab').then((m) => ({ default: m.LiveEnquiryTab }))
);
const VarshaphalaTab = React.lazy(() =>
  import('./components/VarshaphalaTab').then((m) => ({ default: m.VarshaphalaTab }))
);
const VastuAndGeoTab = React.lazy(() =>
  import('./components/VastuAndGeoTab').then((m) => ({ default: m.VastuAndGeoTab }))
);
const ToolsAndReportsTab = React.lazy(() =>
  import('./components/ToolsAndReportsTab').then((m) => ({ default: m.ToolsAndReportsTab }))
);
const PDFExportModal = React.lazy(() =>
  import('./components/PDFExportModal').then((m) => ({ default: m.PDFExportModal }))
);

function shiftTimeByMinutes(timeStr: string, deltaMinutes: number): string {
  if (!deltaMinutes) return timeStr;
  const parts = timeStr.split(':').map((n) => Number(n) || 0);
  const baseSec = parts[0] * 3600 + parts[1] * 60 + (parts[2] || 0);
  const shifted = ((baseSec + deltaMinutes * 60) % 86400 + 86400) % 86400;
  const hh = String(Math.floor(shifted / 3600)).padStart(2, '0');
  const mm = String(Math.floor((shifted % 3600) / 60)).padStart(2, '0');
  const ss = String(shifted % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}
import {
  BRAND_TITLES,
  LANGUAGES,
  SIGN_NAMES_I18N,
  TAB_TRANSLATIONS,
  UI_STRINGS,
  type LangCode,
  type TabKey,
} from './i18n/translations';

const STORAGE_KEY = 'jyotish_custom_profiles_v1';

function decodeSharedChart(): BirthInput | null {
  try {
    const hash = window.location.hash;
    if (!hash.startsWith('#chart=')) return null;
    const raw = decodeURIComponent(hash.slice('#chart='.length));
    const json = decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(json) as BirthInput;
    if (parsed && parsed.date && parsed.time && typeof parsed.latitude === 'number') {
      return { ...parsed, id: parsed.id || `shared-${Date.now()}` };
    }
  } catch {
    return null;
  }
  return null;
}

export default function App() {
  const [customProfiles, setCustomProfiles] = useState<BirthInput[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as BirthInput[]) : [];
    } catch {
      return [];
    }
  });

  const sharedOnLoad = useMemo(() => decodeSharedChart(), []);

  const allProfiles = useMemo(() => {
    const base = [...customProfiles, ...SAMPLE_PROFILES];
    if (sharedOnLoad && !base.some((p) => p.id === sharedOnLoad.id)) {
      return [sharedOnLoad, ...base];
    }
    return base;
  }, [customProfiles, sharedOnLoad]);

  const [activeInput, setActiveInput] = useState<BirthInput>(() =>
    sharedOnLoad ? sharedOnLoad : customProfiles[0] ? customProfiles[0] : SAMPLE_PROFILES[0]
  );
  const [ayanamsha, setAyanamsha] = useState<AyanamshaType>('lahiri');
  const [useTrueNode, setUseTrueNode] = useState<boolean>(true);
  const [dashaYearDays, setDashaYearDays] = useState<365.2425 | 360>(365.2425);
  const [chartStyle, setChartStyle] = useState<ChartStyle>('north');
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [theme, setTheme] = useState<'almanac' | 'observatory'>('almanac');
  const [lang, setLang] = useState<LangCode>(() => {
    try {
      const saved = localStorage.getItem('jyotish_lang_v1') as LangCode | null;
      return saved && LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [copiedShare, setCopiedShare] = useState(false);
  const [modalMode, setModalMode] = useState<'closed' | 'new' | 'edit'>('closed');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [timeNudgeMinutes, setTimeNudgeMinutes] = useState<number>(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme === 'observatory' ? 'observatory' : '');
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('jyotish_lang_v1', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customProfiles));
    } catch {
      // ignore storage errors
    }
  }, [customProfiles]);

  const effectiveTime = useMemo(
    () => shiftTimeByMinutes(activeInput.time, timeNudgeMinutes),
    [activeInput.time, timeNudgeMinutes]
  );

  const chart = useMemo(() => {
    return buildKundaliChart({
      ...activeInput,
      time: effectiveTime,
      ayanamsha,
      useTrueNode,
      dashaYearDays,
    });
  }, [activeInput, effectiveTime, ayanamsha, useTrueNode, dashaYearDays]);

  const handleSaveProfile = (saved: BirthInput) => {
    setCustomProfiles((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      if (exists) return prev.map((p) => (p.id === saved.id ? saved : p));
      return [saved, ...prev];
    });
    setActiveInput(saved);
    setTimeNudgeMinutes(0);
    setModalMode('closed');
  };

  const handleImportProfiles = (imported: BirthInput[]) => {
    setCustomProfiles((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const merged = [...prev];
      for (const p of imported) {
        const id = p.id || `vault-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        if (!existingIds.has(id)) {
          merged.push({ ...p, id });
          existingIds.add(id);
        }
      }
      return merged;
    });
  };

  const handleDeleteProfile = (id: string) => {
    setCustomProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activeInput.id === id) {
        setActiveInput(next[0] || SAMPLE_PROFILES[0]);
      }
      return next;
    });
  };

  const handlePrashnaNow = () => {
    const prashna = createRightNowPrashna(
      activeInput.latitude,
      activeInput.longitude,
      activeInput.timezoneOffsetMinutes,
      activeInput.placeName
    );
    setActiveInput(prashna);
  };

  const handleShareChart = async () => {
    try {
      const payload = btoa(unescape(encodeURIComponent(JSON.stringify(activeInput))));
      const url = `${window.location.origin}${window.location.pathname}#chart=${encodeURIComponent(payload)}`;
      window.history.replaceState(null, '', `#chart=${encodeURIComponent(payload)}`);
      await navigator.clipboard?.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const tabs: Array<{ id: TabKey; icon: React.ReactNode }> = [
    { id: 'overview', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'predictions', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'yearly', icon: <CalendarRange className="w-3.5 h-3.5" /> },
    { id: 'enquiry', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'dashas', icon: <Clock className="w-3.5 h-3.5" /> },
    { id: 'varshaphala', icon: <CalendarRange className="w-3.5 h-3.5" /> },
    { id: 'strengths', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'yogas', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'kp_jaimini', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'nadi_prashna', icon: <Eye className="w-3.5 h-3.5" /> },
    { id: 'gochar', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'milan', icon: <HeartHandshake className="w-3.5 h-3.5" /> },
    { id: 'vastu_geo', icon: <Globe2 className="w-3.5 h-3.5" /> },
    { id: 'tools', icon: <Wrench className="w-3.5 h-3.5" /> },
  ];

  const ui = UI_STRINGS[lang];
  const localizedLagna = SIGN_NAMES_I18N[lang][chart.ascendant.signIndex];
  const localizedMoon = SIGN_NAMES_I18N[lang][chart.planets.Moon.signIndex];

  return (
    <LanguageProvider lang={lang}>
    <div className="min-h-screen flex flex-col">
      {/* Observatory Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand */}
            <div className="flex items-baseline gap-3">
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
                {BRAND_TITLES[lang]}
              </h1>
              <span className="text-xs text-[var(--accent-sindoor)] font-medium hidden lg:inline">
                Parashari · Jaimini · KP · Nadi · Varshaphala · Keraleeya Prashna
              </span>
            </div>

            {/* Profile & Action Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={activeInput.id || 'custom'}
                onChange={(e) => {
                  const found = allProfiles.find((p) => p.id === e.target.value);
                  if (found) setActiveInput(found);
                }}
                aria-label="Select Birth Chart Profile"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-chart)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] max-w-[185px]"
              >
                {activeInput.id === 'prashna-now' && (
                  <option value="prashna-now">Prashna (Current Sky)</option>
                )}
                {customProfiles.length > 0 && (
                  <optgroup label="Family Vault (Saved)">
                    {customProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.date})
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Reference Historical Charts">
                  {SAMPLE_PROFILES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.date})
                    </option>
                  ))}
                </optgroup>
              </select>

              <button
                type="button"
                onClick={() => setModalMode('new')}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-sindoor)] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {ui.newChart}
              </button>

              <button
                type="button"
                onClick={() => setModalMode('edit')}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-2 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Edit current birth details"
              >
                <Edit3 className="w-3.5 h-3.5" />
                {ui.edit}
              </button>

              <button
                type="button"
                onClick={handlePrashnaNow}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Cast live Prashna chart for the current moment"
              >
                <Clock className="w-3.5 h-3.5 text-[var(--accent-peacock)]" />
                {ui.now}
              </button>

              <button
                type="button"
                onClick={handleShareChart}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Copy shareable link for this chart"
              >
                {copiedShare ? (
                  <Check className="w-3.5 h-3.5 text-[var(--accent-peacock)]" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}
                {copiedShare ? 'Copied' : ui.share}
              </button>

              <button
                type="button"
                onClick={() => setShowPdfModal(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Download / Print PDF for current tab or all 14 options"
              >
                <FileDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                {ui.pdf}
              </button>

              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as LangCode)}
                aria-label="Language Edition"
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1.5 text-[11px] font-semibold text-[var(--ink-primary)]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'almanac' ? 'observatory' : 'almanac'))}
                className="p-1.5 rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Toggle Almanac / Observatory Night theme"
                aria-label="Toggle theme"
              >
                {theme === 'almanac' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Native Metadata & Astronomical Settings Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-[var(--border-hairline)] pt-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--ink-secondary)]">
              <span className="font-semibold text-[var(--ink-primary)]">{activeInput.name}</span>
              <span className="font-mono-tech">
                {activeInput.date} · {effectiveTime}
                {timeNudgeMinutes !== 0 ? ` (${timeNudgeMinutes > 0 ? '+' : ''}${timeNudgeMinutes}m)` : ''}
              </span>
              <span>{activeInput.placeName}</span>
              <span className="text-[var(--accent-sindoor)] font-medium">
                {ui.lagnaLabel}: {localizedLagna} · {ui.moonLabel}: {localizedMoon}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={ayanamsha}
                onChange={(e) => setAyanamsha(e.target.value as AyanamshaType)}
                aria-label="Ayanamsha System"
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 text-[11px] font-medium text-[var(--ink-primary)]"
              >
                <option value="lahiri">Lahiri (Chitrapaksha)</option>
                <option value="kp">KP (Krishnamurti)</option>
                <option value="raman">B.V. Raman</option>
                <option value="yukteshwar">Sri Yukteshwar</option>
                <option value="true_citra">True Citra (Spica=180°)</option>
              </select>

              <select
                value={chartStyle}
                onChange={(e) => setChartStyle(e.target.value as ChartStyle)}
                aria-label="Kundali Chart Style"
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 text-[11px] font-medium text-[var(--ink-primary)]"
              >
                <option value="north">North Indian (Diamond)</option>
                <option value="south">South Indian (Square)</option>
                <option value="east">East Indian (Maithili)</option>
                <option value="wheel">Celestial Ecliptic Wheel</option>
              </select>

              <button
                type="button"
                onClick={() => setUseTrueNode((v) => !v)}
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-2 py-1 text-[11px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Toggle True vs Mean Lunar Node (Rahu/Ketu)"
              >
                {useTrueNode ? 'True Rahu' : 'Mean Rahu'}
              </button>

              <button
                type="button"
                onClick={() => setDashaYearDays((d) => (d === 365.2425 ? 360 : 365.2425))}
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-2 py-1 text-[11px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Switch Vimshottari/Yogini/Chara Dasha Year Length: 365.2425 Solar vs 360 Savana days"
              >
                {dashaYearDays === 360 ? '360d Savana' : '365.24d Solar'}
              </button>

              <div className="inline-flex items-center gap-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-1.5 py-0.5 text-[10px] font-mono-tech" title="Birth Time Sensitivity Nudge (±15 min for borderline Lagna / D-9 checks)">
                <button
                  type="button"
                  onClick={() => setTimeNudgeMinutes((m) => Math.max(-15, m - 1))}
                  className="px-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  -1m
                </button>
                <button
                  type="button"
                  onClick={() => setTimeNudgeMinutes(0)}
                  className={`px-1 font-semibold cursor-pointer ${timeNudgeMinutes !== 0 ? 'text-[var(--accent-sindoor)]' : 'text-[var(--ink-muted)]'}`}
                >
                  {timeNudgeMinutes === 0 ? '±0m' : `${timeNudgeMinutes > 0 ? '+' : ''}${timeNudgeMinutes}m`}
                </button>
                <button
                  type="button"
                  onClick={() => setTimeNudgeMinutes((m) => Math.min(15, m + 1))}
                  className="px-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  +1m
                </button>
              </div>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5" aria-label="Jyotish Sections">
            {tabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {t.icon}
                  {TAB_TRANSLATIONS[t.id][lang]}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <Suspense fallback={<div className="jyotish-card p-8 text-center text-xs text-[var(--ink-muted)]">Loading chart module...</div>}>
        {activeTab === 'overview' && <OverviewTab chart={chart} chartStyle={chartStyle} />}
        {activeTab === 'predictions' && <PredictionsTab chart={chart} />}
        {activeTab === 'yearly' && <YearlyPredictionsTab chart={chart} />}
        {activeTab === 'enquiry' && <LiveEnquiryTab chart={chart} />}
        {activeTab === 'dashas' && <DashasTab chart={chart} />}
        {activeTab === 'varshaphala' && <VarshaphalaTab chart={chart} chartStyle={chartStyle} />}
        {activeTab === 'strengths' && <StrengthsVargasTab chart={chart} chartStyle={chartStyle} />}
        {activeTab === 'yogas' && <YogasTab chart={chart} />}
        {activeTab === 'kp_jaimini' && <KPAndJaiminiTab chart={chart} />}
        {activeTab === 'nadi_prashna' && <NadiAndPrashnaTab chart={chart} />}
        {activeTab === 'gochar' && (
          <GocharPanchangTab natalChart={chart} chartStyle={chartStyle} />
        )}
        {activeTab === 'milan' && (
          <KundaliMilanTab profiles={allProfiles} activeChart={chart} />
        )}
        {activeTab === 'vastu_geo' && <VastuAndGeoTab chart={chart} />}
        {activeTab === 'tools' && (
          <ToolsAndReportsTab
            chart={chart}
            savedProfiles={customProfiles}
            onImportProfiles={handleImportProfiles}
            onDeleteProfile={handleDeleteProfile}
            onSelectProfile={(p) => {
              setActiveInput(p);
              setTimeNudgeMinutes(0);
              setActiveTab('overview');
            }}
            onApplyRectifiedTime={(newTime) =>
              handleSaveProfile({
                ...activeInput,
                time: newTime,
                id: activeInput.id || `rect-${Date.now()}`,
              })
            }
          />
        )}
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-hairline)] py-4 px-4 text-center text-xs text-[var(--ink-muted)]">
        {BRAND_TITLES[lang]} · Parashari · Jaimini · KP · Nadi · Tajika Varshaphala · Keraleeya Prashna · Vastu & Astro-Cartography
      </footer>

      {modalMode !== 'closed' && (
        <BirthProfileModal
          initial={modalMode === 'edit' ? activeInput : undefined}
          onSave={handleSaveProfile}
          onClose={() => setModalMode('closed')}
        />
      )}

      {showPdfModal && (
        <Suspense fallback={null}>
          <PDFExportModal
            chart={chart}
            currentTab={activeTab}
            allProfiles={allProfiles}
            chartStyle={chartStyle}
            lang={lang}
            onClose={() => setShowPdfModal(false)}
          />
        </Suspense>
      )}
    </div>
    </LanguageProvider>
  );
}
