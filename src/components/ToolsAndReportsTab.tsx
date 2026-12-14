import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Download, FileDown, Sparkles, Trash2, Upload } from 'lucide-react';
import type { BirthInput, KundaliChart } from '../engine/types';
import {
  analyzeMobileOrVehicleNumber,
  analyzeNameHarmony,
  computeLalKitab,
  computeVedicNumerology,
  rectifyBirthTime,
  type BTRCandidate,
} from '../engine/extras';
import { exportPrintableKundaliReport } from '../utils/pdfReport';
import {
  exportFamilyVaultJSON,
  parseFamilyVaultJSON,
  triggerBrowserDailyAlert,
} from '../utils/familyVault';
import { useLang } from '../i18n/LanguageContext';
import { useReaderMode } from '../context/ReaderModeContext';
import { formatDateDMY } from '../utils/dateFormat';

interface ToolsAndReportsTabProps {
  chart: KundaliChart;
  savedProfiles: BirthInput[];
  onImportProfiles: (profiles: BirthInput[]) => void;
  onDeleteProfile: (id: string) => void;
  onSelectProfile: (profile: BirthInput) => void;
  onApplyRectifiedTime?: (newTime: string) => void;
}

const LO_SHU_MEANINGS: Record<number, { title: string; meaning: string; tip: string }> = {
  1: { title: 'Communication & Career', meaning: 'Governs self-expression, ambition, and career start.', tip: 'Practice clear speaking and keep a water bottle/fountain in the North.' },
  2: { title: 'Intuition & Relationships', meaning: 'Governs emotional sensitivity, marriage, and cooperation.', tip: 'Nurture calm bonds and keep Earth/warm tones in the South-West.' },
  3: { title: 'Wisdom, Family & Growth', meaning: 'Governs learning, creativity, family harmony, and planning.', tip: 'Keep reading, stay organized, and spend time near greenery.' },
  4: { title: 'Discipline & Practical Wealth', meaning: 'Governs order, patience, steady assets, and detail.', tip: 'Keep workspaces uncluttered and track finances systematically.' },
  5: { title: 'Balance, Willpower & Center', meaning: 'Governs adaptability, freedom, emotional balance, and health.', tip: 'Spend time outdoors and balance work with playful movement.' },
  6: { title: 'Home, Luxury & Helpers', meaning: 'Governs family responsibility, helpful mentors, and comfort.', tip: 'Show gratitude to mentors and keep home welcoming.' },
  7: { title: 'Spirituality, Research & Joy', meaning: 'Governs reflection, analytical depth, and resilience.', tip: 'Take quiet breaks for meditation and trust steady intuition.' },
  8: { title: 'Effort, Justice & Longevity', meaning: 'Governs endurance, organization, and earned authority.', tip: 'Stay patient with long-term goals and honor commitments.' },
  9: { title: 'Idealism, Fame & Service', meaning: 'Governs compassion, courage, energy, and humanitarian vision.', tip: 'Channel passion into purposeful work and generous service.' },
};

export const ToolsAndReportsTab: React.FC<ToolsAndReportsTabProps> = ({
  chart,
  savedProfiles,
  onImportProfiles,
  onDeleteProfile,
  onSelectProfile,
  onApplyRectifiedTime,
}) => {
  const { lang, tTerm, tPlanet } = useLang();
  const { calibrations, clearCalibration } = useReaderMode();
  const [section, setSection] = useState<'vault' | 'numerology' | 'lalkitab' | 'btr'>('vault');
  const [alertStatus, setAlertStatus] = useState<string | null>(null);
  const [vaultStatus, setVaultStatus] = useState<string | null>(null);
  const [ev1Date, setEv1Date] = useState('2018-06-15');
  const [ev1Cat, setEv1Cat] = useState<'career' | 'marriage' | 'relocation' | 'education'>('career');
  const [ev2Date, setEv2Date] = useState('');
  const [ev2Cat, setEv2Cat] = useState<'career' | 'marriage' | 'relocation' | 'education'>('marriage');
  const [ev3Date, setEv3Date] = useState('');
  const [ev3Cat, setEv3Cat] = useState<'career' | 'marriage' | 'relocation' | 'education'>('relocation');
  const [btrResults, setBtrResults] = useState<BTRCandidate[] | null>(null);
  const [candidateName, setCandidateName] = useState(chart.input.name);
  const [phoneOrPlate, setPhoneOrPlate] = useState('9845012345');
  useEffect(() => {
    setCandidateName(chart.input.name);
  }, [chart.input.id, chart.input.name]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const numerology = useMemo(
    () => computeVedicNumerology(chart.input.name, chart.input.date),
    [chart.input.name, chart.input.date]
  );
  const nameHarmony = useMemo(
    () => analyzeNameHarmony(candidateName, chart),
    [candidateName, chart]
  );
  const numberHarmony = useMemo(
    () => analyzeMobileOrVehicleNumber(phoneOrPlate, chart),
    [phoneOrPlate, chart]
  );
  const lalKitab = useMemo(() => computeLalKitab(chart), [chart]);

  const runBTR = () => {
    const events: Array<{ date: string; category: 'career' | 'marriage' | 'relocation' | 'education' }> = [];
    if (ev1Date) events.push({ date: ev1Date, category: ev1Cat });
    if (ev2Date) events.push({ date: ev2Date, category: ev2Cat });
    if (ev3Date) events.push({ date: ev3Date, category: ev3Cat });
    if (events.length === 0) return;
    setBtrResults(rectifyBirthTime(chart.input, events));
  };

  // Lo Shu Planes check
  const hasCount = (n: number) => (numerology.loShuCounts[n] || 0) > 0;
  const mentalPlane = [4, 9, 2].filter(hasCount).length;
  const emotionalPlane = [3, 5, 7].filter(hasCount).length;
  const practicalPlane = [8, 1, 6].filter(hasCount).length;

  return (
    <div className="space-y-5">
      {/* Sub-navigation + PDF Export */}
      <div className="jyotish-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['vault', tTerm('vaultTitle')],
              ['numerology', `${tTerm('numerologyTitle')} & ${tTerm('loShuTitle')}`],
              ['lalkitab', tTerm('lalKitabTitle')],
              ['btr', tTerm('btrTitle')],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                section === id
                  ? 'bg-[var(--accent-sindoor)] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportPrintableKundaliReport(chart, { sections: ['tools'], lang })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:opacity-90 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
            Numerology &amp; Lal Kitab PDF
          </button>
          <button
            type="button"
            onClick={() => exportPrintableKundaliReport(chart, { sections: 'all', lang })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-peacock)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            {tTerm('allOptionsPdf')}
          </button>
          <button
            type="button"
            onClick={() =>
              exportPrintableKundaliReport(chart, { sections: 'all', mode: 'download_html', lang })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            title="Download self-contained printable HTML file"
          >
            <Download className="w-3.5 h-3.5" />
            {tTerm('downloadHtml')}
          </button>
        </div>
      </div>

      {section === 'vault' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 jyotish-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
              <div>
                <h3 className="font-serif-display text-2xl font-bold">
                  Family Kundali Vault (Cross-Device Backup)
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Your saved charts stay private in your browser. Use Export Vault to download a backup file, or Import Vault on another phone/laptop to restore all charts in one click.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportFamilyVaultJSON(savedProfiles);
                    setVaultStatus(`Exported ${savedProfiles.length} saved chart(s).`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export Vault
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-sindoor)] text-white px-3 py-1.5 text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Import Vault
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const text = await file.text();
                      const imported = parseFamilyVaultJSON(text);
                      onImportProfiles(imported);
                      setVaultStatus(`Imported ${imported.length} chart(s) into your Family Vault.`);
                    } catch {
                      setVaultStatus('Could not read Family Vault JSON file.');
                    }
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {vaultStatus && (
              <div className="text-xs font-medium text-[var(--accent-peacock)]">{vaultStatus}</div>
            )}

            {savedProfiles.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] py-4">
                No custom family charts saved yet. Click “New Chart” at the top to save yourself, family members, or friends.
              </p>
            ) : (
              <div className="space-y-2">
                {savedProfiles.map((p) => (
                  <div
                    key={p.id || p.name}
                    className="rounded-lg border border-[var(--border-hairline)] p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProfile(p)}
                      className="text-left flex-1 cursor-pointer hover:text-[var(--accent-sindoor)]"
                    >
                      <div className="font-semibold text-sm">{p.name}</div>
                      <div className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                        {formatDateDMY(p.date)} · {p.time} · {p.placeName}
                      </div>
                    </button>
                    {p.id && (
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(p.id!)}
                        className="p-1.5 rounded text-[var(--ink-muted)] hover:text-[var(--accent-sindoor)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        title="Delete saved chart"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 jyotish-card p-5 space-y-3">
            <h3 className="font-serif-display text-xl font-bold flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--accent-brass)]" />
              Daily Alignment & Offline App Alerts
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Click below to send a browser notification with {chart.input.name}’s daily energy score, birth star cycle, midday power window, and active life chapter. You can also install this app to your home screen/desktop from your browser menu for offline access.
            </p>
            <button
              type="button"
              onClick={async () => {
                const msg = await triggerBrowserDailyAlert(chart);
                setAlertStatus(msg);
              }}
              className="w-full px-4 py-2 rounded-lg bg-[var(--accent-brass)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              Send Today’s Cosmic Briefing Notification
            </button>
            {alertStatus && (
              <div className="rounded bg-[var(--bg-subtle)]/60 p-2.5 text-xs text-[var(--ink-primary)]">
                {alertStatus}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'numerology' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 jyotish-card p-5 space-y-4">
              <div>
                <h3 className="font-serif-display text-2xl font-bold">
                  {tTerm('numerologyTitle')}
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Numbers reveal the daily personality you show (Mulank), your lifelong destiny path (Bhagyank), and the vibration carried by your name.
                </p>
              </div>
              <p className="text-sm text-[var(--ink-primary)] leading-relaxed">
                {numerology.harmonySummary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3 space-y-1">
                  <div className="text-[var(--ink-muted)]">Mulank (Day Number)</div>
                  <div className="font-mono-tech text-2xl font-bold text-[var(--accent-sindoor)]">
                    {numerology.mulank} · {tPlanet(numerology.mulankPlanet)}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {LO_SHU_MEANINGS[numerology.mulank].meaning}
                  </div>
                </div>
                <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3 space-y-1">
                  <div className="text-[var(--ink-muted)]">Bhagyank (Destiny No.)</div>
                  <div className="font-mono-tech text-2xl font-bold text-[var(--accent-peacock)]">
                    {numerology.bhagyank} · {tPlanet(numerology.bhagyankPlanet)}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {LO_SHU_MEANINGS[numerology.bhagyank].meaning}
                  </div>
                </div>
                <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3 space-y-1">
                  <div className="text-[var(--ink-muted)]">Name Vibration</div>
                  <div className="font-mono-tech text-2xl font-bold text-[var(--accent-brass)]">
                    {numerology.nameNumber} · {tPlanet(numerology.namePlanet)}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {LO_SHU_MEANINGS[numerology.nameNumber].meaning}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 jyotish-card p-5 space-y-3">
              <div>
                <h4 className="font-serif-display text-xl font-bold">{tTerm('loShuTitle')}</h4>
                <p className="text-xs text-[var(--ink-muted)]">
                  Top row = Mind/Thinking ({mentalPlane}/3) · Middle row = Heart/Intuition ({emotionalPlane}/3) · Bottom row = Action/Practical ({practicalPlane}/3).
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 max-w-[270px] mx-auto text-center">
                {[
                  [4, 9, 2],
                  [3, 5, 7],
                  [8, 1, 6],
                ].flat().map((digit) => {
                  const count = numerology.loShuCounts[digit] || 0;
                  return (
                    <div
                      key={digit}
                      className={`rounded-lg border p-2.5 ${
                        count > 0
                          ? 'border-[var(--accent-brass)] bg-[var(--bg-chart)]'
                          : 'border-[var(--border-hairline)] opacity-50'
                      }`}
                    >
                      <div className="font-mono-tech text-lg font-bold text-[var(--ink-primary)]">
                        {count > 0 ? String(digit).repeat(count) : '—'}
                      </div>
                      <div className="text-[10px] text-[var(--ink-muted)]">
                        #{digit} {LO_SHU_MEANINGS[digit].title.split(' ')[0]}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Baby Naming / Name Harmony + Mobile & Vehicle Number Luck */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="jyotish-card p-5 space-y-3 text-xs">
              <div>
                <h4 className="font-serif-display text-xl font-bold">
                  Baby Naming (Namakaran) &amp; Name Vibration Checker
                </h4>
                <p className="text-[var(--ink-muted)]">
                  Test any baby name, business name, or spelling variation against your Chaldean total, Mulank/Bhagyank, and Moon Nakshatra syllables ({nameHarmony.birthNakshatra} P{nameHarmony.birthPada}: <strong>{nameHarmony.exactPadaSyllable}</strong> · Group: {nameHarmony.allNakshatraSyllables.join(', ')}).
                </p>
              </div>
              <input
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="Type a name or baby name to test..."
                aria-label="Test name or baby name"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tech font-bold text-sm text-[var(--accent-sindoor)]">
                    Total {nameHarmony.compoundNumber} → #{nameHarmony.singleDigit} ({tPlanet(nameHarmony.planet)})
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      nameHarmony.harmonyScore >= 76
                        ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                        : 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                    }`}
                  >
                    {nameHarmony.harmonyScore}/100 · {nameHarmony.verdict}
                  </span>
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">{nameHarmony.summary}</p>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  <strong>Best Target Single Digits:</strong> {nameHarmony.recommendedDigits.join(', ')} ·{' '}
                  <strong>Compound:</strong> {nameHarmony.isAuspiciousCompound ? 'Auspicious Chaldean compound' : 'Standard — slight spelling tweak can boost to 5/6 or an auspicious total'}
                </div>
              </div>
            </div>

            <div className="jyotish-card p-5 space-y-3 text-xs">
              <div>
                <h4 className="font-serif-display text-xl font-bold">
                  Mobile, Vehicle &amp; House Number Luck Analyzer
                </h4>
                <p className="text-[var(--ink-muted)]">
                  Enter any phone number, car registration plate, or flat number to check compatibility and which missing Lo Shu energies it brings you.
                </p>
              </div>
              <input
                type="text"
                value={phoneOrPlate}
                onChange={(e) => setPhoneOrPlate(e.target.value)}
                placeholder="e.g. 9845012345 or KA01AB1234"
                aria-label="Test mobile or vehicle number"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] px-3 py-2 text-sm font-mono-tech text-[var(--ink-primary)]"
              />
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tech font-bold text-sm text-[var(--accent-peacock)]">
                    Sum {numberHarmony.compoundSum} → #{numberHarmony.singleDigit} ({tPlanet(numberHarmony.planet)})
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      numberHarmony.harmonyScore >= 76
                        ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                        : 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                    }`}
                  >
                    {numberHarmony.harmonyScore}/100 · {numberHarmony.verdict}
                  </span>
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed">{numberHarmony.summary}</p>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  <strong>Best Suited For:</strong> {numberHarmony.idealFor}
                </div>
              </div>
            </div>
          </div>

          {/* Present vs Missing Lo Shu Numbers Plain-English Guide */}
          <div className="jyotish-card p-5 space-y-3">
            <h4 className="font-serif-display text-lg font-bold">
              What Your Present, Repeated & Missing Numbers Mean
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).map((n) => {
                const cnt = numerology.loShuCounts[n] || 0;
                const info = LO_SHU_MEANINGS[n];
                return (
                  <div key={n} className="rounded-lg border border-[var(--border-hairline)] p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        #{n} — {info.title}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          cnt >= 2
                            ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                            : cnt === 1
                              ? 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                              : 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                        }`}
                      >
                        {cnt >= 2 ? `Strong (${cnt}×)` : cnt === 1 ? 'Present' : 'Missing (Develop)'}
                      </span>
                    </div>
                    <p className="text-[var(--ink-secondary)]">{info.meaning}</p>
                    {cnt === 0 && (
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        <strong>How to balance:</strong> {info.tip}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {section === 'lalkitab' && (
        <div className="space-y-5">
          <div className="jyotish-card p-5 space-y-3">
            <div>
              <h3 className="font-serif-display text-2xl font-bold">
                Lal Kitab — Permanent Homes & Karmic Debts (Rins)
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Lal Kitab focuses on practical, everyday actions to resolve recurring family or financial patterns (“Rins” or karmic debts) and awaken quiet planetary energies.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {lalKitab.rins.map((r) => (
                <div
                  key={r.name}
                  className="rounded-lg border border-[var(--border-hairline)] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--ink-primary)]">{r.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        r.triggered
                          ? 'bg-[var(--badge-mixed-bg)] text-[var(--badge-mixed-ink)]'
                          : 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                      }`}
                    >
                      {r.triggered ? 'Active Pattern' : 'Clear'}
                    </span>
                  </div>
                  <p className="text-[var(--ink-secondary)]">{r.reason}</p>
                  <p className="text-[var(--ink-muted)]">
                    <strong>Practical Action:</strong> {r.remedy}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="jyotish-card p-4 space-y-2 text-xs">
              <h4 className="font-serif-display text-lg font-bold">Planets in Their Natural Home (Pakka Ghar)</h4>
              <p className="text-[var(--ink-muted)]">
                In Lal Kitab, when a planet sits in its permanent home house, it delivers reliable lifelong protection in that theme.
              </p>
              {lalKitab.pakkaGharMatches.length > 0 ? (
                lalKitab.pakkaGharMatches.map((m) => (
                  <p key={m.planet} className="text-[var(--ink-secondary)]">
                    • {m.note}
                  </p>
                ))
              ) : (
                <p className="text-[var(--ink-muted)]">No planets sit in their own Pakka Ghar — your planets act through dynamic partnerships across houses.</p>
              )}
            </div>

            <div className="jyotish-card p-4 space-y-2 text-xs">
              <h4 className="font-serif-display text-lg font-bold">Simple Daily Lal Kitab Remedies</h4>
              {lalKitab.remedies.map((rem, i) => (
                <p key={i} className="text-[var(--ink-secondary)]">
                  • {rem}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'btr' && (
        <div className="jyotish-card p-5 space-y-4">
          <div>
            <h3 className="font-serif-display text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--accent-sindoor)]" />
              Birth Time Rectification (BTR Assistant)
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Not sure whether your birth time was off by 5–30 minutes? Enter up to 3 real dates when major events happened (job change, marriage, degree, or move). The engine scans every 2-minute step across ±30 minutes around {chart.input.time} using Vimshottari AD/PD, KP Sub-Lords &amp; Ruling Planets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-[var(--bg-subtle)]/50 p-3 space-y-2">
              <div className="font-semibold">Life Event 1 ({formatDateDMY(ev1Date)})</div>
              <div className="flex flex-col gap-2">
                <input
                  type="date"
                  value={ev1Date}
                  onChange={(e) => setEv1Date(e.target.value)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono-tech"
                />
                <select
                  value={ev1Cat}
                  onChange={(e) => setEv1Cat(e.target.value as typeof ev1Cat)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1"
                >
                  <option value="career">Career Breakthrough / Job Change</option>
                  <option value="marriage">Marriage / Engagement</option>
                  <option value="relocation">Foreign Travel / Relocation</option>
                  <option value="education">Major Exam / Degree</option>
                </select>
              </div>
            </div>

            <div className="rounded-lg bg-[var(--bg-subtle)]/50 p-3 space-y-2">
              <div className="font-semibold">Life Event 2 (Optional{ev2Date ? ` · ${formatDateDMY(ev2Date)}` : ''})</div>
              <div className="flex flex-col gap-2">
                <input
                  type="date"
                  value={ev2Date}
                  onChange={(e) => setEv2Date(e.target.value)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono-tech"
                />
                <select
                  value={ev2Cat}
                  onChange={(e) => setEv2Cat(e.target.value as typeof ev2Cat)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1"
                >
                  <option value="marriage">Marriage / Engagement</option>
                  <option value="career">Career Breakthrough / Job Change</option>
                  <option value="relocation">Foreign Travel / Relocation</option>
                  <option value="education">Major Exam / Degree</option>
                </select>
              </div>
            </div>

            <div className="rounded-lg bg-[var(--bg-subtle)]/50 p-3 space-y-2">
              <div className="font-semibold">Life Event 3 (Optional{ev3Date ? ` · ${formatDateDMY(ev3Date)}` : ''})</div>
              <div className="flex flex-col gap-2">
                <input
                  type="date"
                  value={ev3Date}
                  onChange={(e) => setEv3Date(e.target.value)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono-tech"
                />
                <select
                  value={ev3Cat}
                  onChange={(e) => setEv3Cat(e.target.value as typeof ev3Cat)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1"
                >
                  <option value="relocation">Foreign Travel / Relocation</option>
                  <option value="career">Career Breakthrough / Job Change</option>
                  <option value="marriage">Marriage / Engagement</option>
                  <option value="education">Major Exam / Degree</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={runBTR}
            className="px-4 py-2 rounded-lg bg-[var(--accent-sindoor)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            Scan ±30 Minutes (2m Resolution) for Best Birth Time
          </button>

          {/* Calibration Journal Summary */}
          {(() => {
            const pKey = chart.input.id || chart.input.name;
            const entries = Object.entries(calibrations).filter(([k]) => k.startsWith(`${pKey}::`));
            if (entries.length === 0) return null;
            return (
              <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                <div className="text-xs font-semibold text-[var(--ink-primary)]">
                  Logged Prediction Calibration Journal ({entries.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {entries.map(([fullKey, item]) => (
                    <span
                      key={fullKey}
                      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-chart)] text-[11px]"
                    >
                      <span className="font-medium">{item.label}:</span>
                      <span className="font-mono-tech font-semibold text-[var(--accent-peacock)]">
                        {item.status.replace('_', ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => clearCalibration(pKey, item.key)}
                        className="text-[var(--ink-muted)] hover:text-[var(--accent-sindoor)] cursor-pointer"
                        title="Remove entry"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            );
          })()}

          {btrResults && (
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-semibold text-[var(--ink-secondary)]">
                Top Candidate Birth Times (Higher Score = Stronger Match to Your Events):
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                {btrResults.map((c) => (
                  <div
                    key={c.rectifiedTime}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-chart)] p-3 flex items-start justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="font-mono-tech font-bold text-sm text-[var(--accent-sindoor)]">
                        {c.rectifiedTime}{' '}
                        <span className="text-[11px] font-normal text-[var(--ink-muted)]">
                          ({c.offsetMinutes >= 0 ? `+${c.offsetMinutes}` : c.offsetMinutes}m)
                        </span>
                      </div>
                      <div>
                        Rising Sign: <strong>{c.lagnaSign}</strong> · Inner D-9 Sign: <strong>{c.navamshaSign}</strong>
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{c.reasons.join(' · ')}</div>
                    </div>
                    <div className="text-right space-y-1.5 shrink-0">
                      <div className="font-mono-tech font-bold text-[var(--accent-peacock)]">
                        {c.score}/99
                      </div>
                      {onApplyRectifiedTime && (
                        <button
                          type="button"
                          onClick={() => onApplyRectifiedTime(c.rectifiedTime)}
                          className="px-2 py-1 rounded bg-[var(--bg-subtle)] text-[11px] font-medium hover:bg-[var(--border-hairline)] cursor-pointer"
                        >
                          Use This Time
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
