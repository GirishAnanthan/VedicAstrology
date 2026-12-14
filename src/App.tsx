import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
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
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings2,
  Share2,
  Sparkles,
  Sun,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import type { AyanamshaType, BirthInput, HouseSystemType } from './engine/types';
import { buildKundaliChart } from './engine/chartBuilder';
import { createRightNowPrashna, SAMPLE_PROFILES } from './data/sampleCharts';
import { type ChartStyle } from './components/KundaliChartSVG';
import { BirthProfileModal } from './components/BirthProfileModal';
import { OverviewTab } from './components/OverviewTab';
const HomeDashboardTab = React.lazy(() =>
  import('./components/HomeDashboardTab').then((m) => ({ default: m.HomeDashboardTab }))
);
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { ChartCompareModal } from './components/ChartCompareModal';
import { LanguageProvider } from './i18n/LanguageContext';
import { ReaderModeProvider, type ReaderMode } from './context/ReaderModeContext';
import { formatDateDMY } from './utils/dateFormat';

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
const PREFS_KEY = 'jyotish_prefs_v1';

interface SavedPrefs {
  ayanamsha?: AyanamshaType;
  useTrueNode?: boolean;
  useTopocentricMoon?: boolean;
  houseSystem?: HouseSystemType;
  dashaYearDays?: 365.2425 | 360;
  chartStyle?: ChartStyle;
  activeTab?: TabKey;
  theme?: 'almanac' | 'observatory';
  readerMode?: ReaderMode;
  sidebarCollapsed?: boolean;
}

function loadSavedPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? (JSON.parse(raw) as SavedPrefs) : {};
  } catch {
    return {};
  }
}

type HubId = 'today' | 'chart' | 'forecast' | 'live' | 'space' | 'tools';
const HUB_DEFINITIONS: Array<{ id: HubId; label: string; tabs: TabKey[] }> = [
  { id: 'today', label: 'Today', tabs: ['home', 'predictions'] },
  { id: 'forecast', label: 'Forecast', tabs: ['yearly', 'dashas', 'varshaphala'] },
  { id: 'live', label: 'Ask & Live', tabs: ['enquiry', 'gochar', 'kp_jaimini', 'nadi_prashna'] },
  { id: 'chart', label: 'Birth Chart', tabs: ['overview', 'strengths', 'yogas'] },
  { id: 'space', label: 'Relationships', tabs: ['milan', 'vastu_geo'] },
  { id: 'tools', label: 'Vault & PDF', tabs: ['tools'] },
];

const EVERYDAY_HUB_DEFINITIONS: Array<{ id: HubId; label: string; tabs: TabKey[] }> = [
  { id: 'today', label: 'Today', tabs: ['home', 'predictions'] },
  { id: 'live', label: 'Ask Chart', tabs: ['enquiry', 'gochar'] },
  { id: 'forecast', label: 'Year & Chapters', tabs: ['yearly', 'dashas'] },
  { id: 'space', label: 'Relationships', tabs: ['milan', 'vastu_geo'] },
  { id: 'chart', label: 'Birth Chart', tabs: ['overview', 'tools'] },
];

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

  const initialPrefs = useMemo(() => loadSavedPrefs(), []);
  const [activeInput, setActiveInput] = useState<BirthInput>(() =>
    sharedOnLoad ? sharedOnLoad : customProfiles[0] ? customProfiles[0] : SAMPLE_PROFILES[0]
  );
  const [ayanamsha, setAyanamsha] = useState<AyanamshaType>(initialPrefs.ayanamsha ?? 'lahiri');
  const [useTrueNode, setUseTrueNode] = useState<boolean>(initialPrefs.useTrueNode ?? true);
  const [useTopocentricMoon, setUseTopocentricMoon] = useState<boolean>(initialPrefs.useTopocentricMoon ?? false);
  const [houseSystem, setHouseSystem] = useState<HouseSystemType>(initialPrefs.houseSystem ?? 'whole_sign');
  const [dashaYearDays, setDashaYearDays] = useState<365.2425 | 360>(initialPrefs.dashaYearDays ?? 365.2425);
  const [chartStyle, setChartStyle] = useState<ChartStyle>(initialPrefs.chartStyle ?? 'north');
  const [activeTab, setActiveTab] = useState<TabKey>(
    initialPrefs.activeTab ?? ((initialPrefs.readerMode ?? 'everyday') === 'everyday' ? 'home' : 'overview')
  );
  const [theme, setTheme] = useState<'almanac' | 'observatory'>(initialPrefs.theme ?? 'almanac');
  const [readerMode, setReaderMode] = useState<ReaderMode>(initialPrefs.readerMode ?? 'everyday');
  const [pendingEnquiryQuestion, setPendingEnquiryQuestion] = useState<string | null>(null);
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
  const [showSettings, setShowSettings] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showCmdPalette, setShowCmdPalette] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(initialPrefs.sidebarCollapsed ?? false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [timeNudgeMinutes, setTimeNudgeMinutes] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          ayanamsha,
          useTrueNode,
          useTopocentricMoon,
          houseSystem,
          dashaYearDays,
          chartStyle,
          activeTab,
          theme,
          readerMode,
          sidebarCollapsed,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [ayanamsha, useTrueNode, useTopocentricMoon, houseSystem, dashaYearDays, chartStyle, activeTab, theme, readerMode, sidebarCollapsed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCmdPalette((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
      useTopocentricMoon,
      houseSystem,
      dashaYearDays,
    });
  }, [activeInput, effectiveTime, ayanamsha, useTrueNode, useTopocentricMoon, houseSystem, dashaYearDays]);

  const handleSaveProfile = (saved: BirthInput) => {
    setCustomProfiles((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      if (exists) return prev.map((p) => (p.id === saved.id ? saved : p));
      return [saved, ...prev];
    });
    setActiveInput(saved);
    setTimeNudgeMinutes(0);
    if (modalMode === 'new' && readerMode === 'everyday') {
      setActiveTab('home');
    }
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
    { id: 'home', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'overview', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'predictions', icon: <Sun className="w-3.5 h-3.5" /> },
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
  const hubPool = readerMode === 'scholar' ? HUB_DEFINITIONS : EVERYDAY_HUB_DEFINITIONS;
  const activeHub = hubPool.find((h) => h.tabs.includes(activeTab)) ?? hubPool[0];
  const quickProfiles = allProfiles.slice(0, 5);
  const activeInitials = activeInput.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const handleSelectTab = (tabId: TabKey) => {
    setActiveTab(tabId);
    setMobileSidebarOpen(false);
  };

  return (
    <LanguageProvider lang={lang}>
    <ReaderModeProvider readerMode={readerMode} setReaderMode={setReaderMode}>
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Collapsible Left Navigation Sidebar */}
      <aside
        aria-label="Jyotish Sidebar Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-all duration-200 ease-out lg:sticky lg:top-0 lg:h-screen shrink-0 ${
          mobileSidebarOpen ? 'translate-x-0 w-72 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[260px]'}`}
      >
        {/* Sidebar Brand + Collapse Toggle */}
        <div className={`h-14 px-3 border-b border-[var(--border-hairline)] flex items-center shrink-0 ${sidebarCollapsed ? 'lg:justify-center' : 'justify-between'}`}>
          {(!sidebarCollapsed || mobileSidebarOpen) && (
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[var(--accent-sindoor)]/12 text-[var(--accent-sindoor)] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <span className="font-serif-display text-lg font-bold tracking-tight text-[var(--ink-primary)] truncate">
                {BRAND_TITLES[lang]}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Birth Chart Card / Switcher */}
        <div className="p-2.5 border-b border-[var(--border-hairline)] shrink-0">
          {sidebarCollapsed && !mobileSidebarOpen ? (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                title={`${activeInput.name} (${formatDateDMY(activeInput.date)}) — Click to expand`}
                className="w-9 h-9 rounded-full bg-[var(--accent-sindoor)] text-white text-xs font-bold flex items-center justify-center shadow-xs cursor-pointer hover:opacity-90"
              >
                {activeInitials || 'JC'}
              </button>
              <button
                type="button"
                onClick={() => setModalMode('new')}
                title={ui.newChart}
                aria-label={ui.newChart}
                className="w-9 h-8 rounded-lg border border-[var(--border-hairline)] text-[var(--accent-sindoor)] hover:bg-[var(--bg-subtle)] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--ink-primary)] truncate">
                    {activeInput.name}
                  </div>
                  <div className="font-mono-tech text-[10px] text-[var(--ink-muted)] truncate">
                    {formatDateDMY(activeInput.date)} · {effectiveTime}
                    {timeNudgeMinutes !== 0 ? ` (${timeNudgeMinutes > 0 ? '+' : ''}${timeNudgeMinutes}m)` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setModalMode('edit')}
                    title="Edit current birth details"
                    aria-label="Edit current birth details"
                    className="p-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('new')}
                    title={ui.newChart}
                    aria-label={ui.newChart}
                    className="p-1 rounded bg-[var(--accent-sindoor)] text-white hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="text-[10px] font-medium text-[var(--accent-sindoor)] truncate">
                {ui.lagnaLabel}: {localizedLagna} · {ui.moonLabel}: {localizedMoon}
              </div>

              <select
                value={activeInput.id || 'custom'}
                onChange={(e) => {
                  const found = allProfiles.find((p) => p.id === e.target.value);
                  if (found) {
                    setActiveInput(found);
                    setTimeNudgeMinutes(0);
                  }
                }}
                aria-label="Select Birth Chart Profile"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ink-primary)]"
              >
                {activeInput.id === 'prashna-now' && (
                  <option value="prashna-now">Prashna (Current Sky)</option>
                )}
                {customProfiles.length > 0 && (
                  <optgroup label="Family Vault (Saved)">
                    {customProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatDateDMY(p.date)})
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Reference Historical Charts">
                  {SAMPLE_PROFILES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatDateDMY(p.date)})
                    </option>
                  ))}
                </optgroup>
              </select>

              {quickProfiles.length > 1 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {quickProfiles.map((p) => {
                    const isActiveP = (p.id || p.name) === (activeInput.id || activeInput.name);
                    return (
                      <button
                        key={p.id || p.name}
                        type="button"
                        onClick={() => {
                          setActiveInput(p);
                          setTimeNudgeMinutes(0);
                        }}
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium truncate max-w-[92px] cursor-pointer transition-colors ${
                          isActiveP
                            ? 'bg-[var(--accent-sindoor)]/12 text-[var(--accent-sindoor)] font-semibold'
                            : 'bg-[var(--bg-subtle)]/70 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {p.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Scrollable Categorized Navigation Modules */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4" aria-label="Jyotish Modules">
          {hubPool.map((hub) => (
            <div key={hub.id} className="space-y-1">
              {sidebarCollapsed && !mobileSidebarOpen ? (
                <div className="mx-2 my-1.5 h-px bg-[var(--border-hairline)]" />
              ) : (
                <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  {hub.label}
                </div>
              )}
              <div className="space-y-0.5">
                {hub.tabs.map((tabId) => {
                  const t = tabs.find((x) => x.id === tabId);
                  if (!t) return null;
                  const active = activeTab === tabId;
                  const label = TAB_TRANSLATIONS[tabId][lang];
                  return (
                    <button
                      key={tabId}
                      type="button"
                      onClick={() => handleSelectTab(tabId)}
                      title={label}
                      className={`w-full flex items-center rounded-lg py-2 text-xs font-semibold cursor-pointer transition-colors ${
                        sidebarCollapsed && !mobileSidebarOpen ? 'justify-center px-1' : 'gap-2.5 px-2.5'
                      } ${
                        active
                          ? 'bg-[var(--accent-sindoor)]/12 text-[var(--accent-sindoor)] border border-[var(--accent-sindoor)]/25'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]/75 hover:text-[var(--ink-primary)] border border-transparent'
                      }`}
                    >
                      <span className="shrink-0">{t.icon}</span>
                      {(!sidebarCollapsed || mobileSidebarOpen) && (
                        <span className="truncate">{label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer: Reader Depth Toggle */}
        <div className="p-2.5 border-t border-[var(--border-hairline)] shrink-0">
          {sidebarCollapsed && !mobileSidebarOpen ? (
            <button
              type="button"
              onClick={() => setReaderMode(readerMode === 'everyday' ? 'scholar' : 'everyday')}
              title={`Mode: ${readerMode === 'everyday' ? 'Everyday Guidance' : 'Jyotish Scholar'} (click to switch)`}
              className="w-full py-1.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--ink-primary)] text-[10px] font-mono-tech font-bold cursor-pointer hover:opacity-85"
            >
              {readerMode === 'everyday' ? 'EZ' : 'PRO'}
            </button>
          ) : (
            <div className="grid grid-cols-2 rounded-lg bg-[var(--bg-subtle)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setReaderMode('everyday')}
                className={`py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                  readerMode === 'everyday'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                Everyday
              </button>
              <button
                type="button"
                onClick={() => setReaderMode('scholar')}
                className={`py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                  readerMode === 'scholar'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                Scholar
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Slim Single-Row Context & Action Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
          <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden p-1.5 rounded-lg border border-[var(--border-hairline)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 text-xs min-w-0">
                <span className="hidden sm:inline text-[var(--ink-muted)] font-medium">
                  {activeHub.label}
                </span>
                <span className="hidden sm:inline text-[var(--border-strong)]">/</span>
                <h1 className="font-serif-display text-lg sm:text-xl font-bold text-[var(--ink-primary)] truncate">
                  {TAB_TRANSLATIONS[activeTab][lang]}
                </h1>
              </div>
              <span className="hidden md:inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] shrink-0">
                <span>{activeInput.name.split(' ')[0]}</span>
                <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                  · {formatDateDMY(activeInput.date)}
                </span>
              </span>
            </div>

            {/* Action Controls */}
            <div className="flex items-center gap-1.5 relative shrink-0">
              <button
                type="button"
                onClick={() => setModalMode('new')}
                className="lg:hidden inline-flex items-center gap-1 rounded-lg bg-[var(--accent-sindoor)] px-2 py-1.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                title={ui.newChart}
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{ui.newChart}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Compare D-1 vs D-9, D-10, or Current Sky"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--accent-peacock)]" />
                <span className="hidden md:inline">Compare</span>
              </button>

              <button
                type="button"
                onClick={handlePrashnaNow}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Cast live Prashna chart for the current moment"
              >
                <Clock className="w-3.5 h-3.5 text-[var(--accent-peacock)]" />
                <span className="hidden md:inline">{ui.now}</span>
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
              </button>

              <button
                type="button"
                onClick={() => setShowPdfModal(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Download / Print PDF for current tab or all 14 options"
              >
                <FileDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                <span className="hidden sm:inline">{ui.pdf}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCmdPalette(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Quick Jump (Ctrl/Cmd + K)"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden lg:inline font-mono-tech text-[10px]">⌘K</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSettings((s) => !s)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium cursor-pointer ${
                  showSettings
                    ? 'border-[var(--accent-sindoor)] bg-[var(--accent-sindoor)]/10 text-[var(--accent-sindoor)]'
                    : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
                title="Astronomical & Reader Preferences"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Settings</span>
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

              {/* Settings Popover */}
              {showSettings && (
                <div className="absolute right-0 top-full mt-2 w-80 jyotish-card p-4 shadow-xl z-40 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      Astronomical &amp; Reader Settings
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSettings(false)}
                      className="text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                      Done
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-medium text-[var(--ink-muted)]">
                      Reader Depth Mode
                    </label>
                    <div className="grid grid-cols-2 rounded-lg bg-[var(--bg-subtle)] p-0.5">
                      <button
                        type="button"
                        onClick={() => setReaderMode('everyday')}
                        className={`py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                          readerMode === 'everyday'
                            ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        Everyday Guidance
                      </button>
                      <button
                        type="button"
                        onClick={() => setReaderMode('scholar')}
                        className={`py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                          readerMode === 'scholar'
                            ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        Jyotish Scholar
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-[var(--ink-muted)] mb-1">Ayanamsha</label>
                      <select
                        value={ayanamsha}
                        onChange={(e) => setAyanamsha(e.target.value as AyanamshaType)}
                        className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 text-[11px]"
                      >
                        <option value="lahiri">Lahiri (Chitrapaksha)</option>
                        <option value="kp">KP (Krishnamurti)</option>
                        <option value="raman">B.V. Raman</option>
                        <option value="yukteshwar">Sri Yukteshwar</option>
                        <option value="true_citra">True Citra (Spica 180°)</option>
                        <option value="pushya_paksha">Pushya Paksha (δ Cancri)</option>
                        <option value="surya_siddhanta">Surya Siddhanta</option>
                        <option value="fagan_bradley">Fagan-Bradley (SVP)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[var(--ink-muted)] mb-1">Chart Style</label>
                      <select
                        value={chartStyle}
                        onChange={(e) => setChartStyle(e.target.value as ChartStyle)}
                        className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-2 py-1 text-[11px]"
                      >
                        <option value="north">North Indian</option>
                        <option value="south">South Indian</option>
                        <option value="east">East Indian</option>
                        <option value="wheel">Celestial Wheel</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setUseTrueNode((v) => !v)}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-2 py-1.5 text-[11px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      {useTrueNode ? 'True Rahu' : 'Mean Rahu'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseTopocentricMoon((v) => !v)}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-2 py-1.5 text-[11px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                      title="Apply topocentric parallax correction for Moon"
                    >
                      {useTopocentricMoon ? 'Topo Moon' : 'Geo Moon'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHouseSystem((h) => (h === 'whole_sign' ? 'sripati' : 'whole_sign'))}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-2 py-1.5 text-[11px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      {houseSystem === 'sripati' ? 'Sripati Bhava' : 'Whole Sign'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDashaYearDays((d) => (d === 365.2425 ? 360 : 365.2425))}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-2 py-1.5 text-[11px] font-mono-tech text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      {dashaYearDays === 360 ? '360d Savana' : '365.24d Solar'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[var(--border-hairline)]">
                    <span className="text-[11px] text-[var(--ink-muted)]">Birth Time Nudge</span>
                    <div className="inline-flex items-center gap-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-1.5 py-0.5 text-[11px] font-mono-tech">
                      <button
                        type="button"
                        onClick={() => setTimeNudgeMinutes((m) => Math.max(-15, m - 1))}
                        className="px-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                      >
                        -1m
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimeNudgeMinutes(0)}
                        className={`px-1.5 font-semibold cursor-pointer ${timeNudgeMinutes !== 0 ? 'text-[var(--accent-sindoor)]' : 'text-[var(--ink-muted)]'}`}
                      >
                        {timeNudgeMinutes === 0 ? '±0m' : `${timeNudgeMinutes > 0 ? '+' : ''}${timeNudgeMinutes}m`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimeNudgeMinutes((m) => Math.min(15, m + 1))}
                        className="px-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                      >
                        +1m
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        <Suspense fallback={<div className="jyotish-card p-8 text-center text-xs text-[var(--ink-muted)]">Loading chart module...</div>}>
        {activeTab === 'home' && (
          <HomeDashboardTab
            chart={chart}
            onAskQuestion={(q) => {
              setPendingEnquiryQuestion(q);
              setActiveTab('enquiry');
            }}
            onNavigateTab={(t) => setActiveTab(t)}
          />
        )}
        {activeTab === 'overview' && <OverviewTab chart={chart} chartStyle={chartStyle} />}
        {activeTab === 'predictions' && <PredictionsTab chart={chart} />}
        {activeTab === 'yearly' && <YearlyPredictionsTab chart={chart} />}
        {activeTab === 'enquiry' && (
          <LiveEnquiryTab
            chart={chart}
            profiles={allProfiles}
            pendingQuestion={pendingEnquiryQuestion}
            onConsumePendingQuestion={() => setPendingEnquiryQuestion(null)}
          />
        )}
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
      </div>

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

      <ChartCompareModal
        open={showCompareModal}
        chart={chart}
        chartStyle={chartStyle}
        onClose={() => setShowCompareModal(false)}
      />

      <CommandPaletteModal
        open={showCmdPalette}
        onClose={() => setShowCmdPalette(false)}
        tabs={tabs.map((t) => ({ id: t.id, label: TAB_TRANSLATIONS[t.id][lang] }))}
        profiles={allProfiles}
        onSelectTab={(tab) => setActiveTab(tab)}
        onSelectProfile={(p) => {
          setActiveInput(p);
          setTimeNudgeMinutes(0);
        }}
        onRunAction={(act) => {
          if (act === 'new') setModalMode('new');
          if (act === 'compare') setShowCompareModal(true);
          if (act === 'prashna') handlePrashnaNow();
          if (act === 'pdf') setShowPdfModal(true);
          if (act === 'theme') setTheme((t) => (t === 'almanac' ? 'observatory' : 'almanac'));
          if (act === 'reader') setReaderMode((m) => (m === 'everyday' ? 'scholar' : 'everyday'));
        }}
      />
    </div>
    </ReaderModeProvider>
    </LanguageProvider>
  );
}
