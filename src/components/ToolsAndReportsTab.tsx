import React, { useMemo, useRef, useState } from 'react';
import { Bell, Download, FileDown, Sparkles, Trash2, Upload } from 'lucide-react';
import type { BirthInput, KundaliChart } from '../engine/types';
import {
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

interface ToolsAndReportsTabProps {
  chart: KundaliChart;
  savedProfiles: BirthInput[];
  onImportProfiles: (profiles: BirthInput[]) => void;
  onDeleteProfile: (id: string) => void;
  onSelectProfile: (profile: BirthInput) => void;
  onApplyRectifiedTime?: (newTime: string) => void;
}

export const ToolsAndReportsTab: React.FC<ToolsAndReportsTabProps> = ({
  chart,
  savedProfiles,
  onImportProfiles,
  onDeleteProfile,
  onSelectProfile,
  onApplyRectifiedTime,
}) => {
  const [section, setSection] = useState<'vault' | 'numerology' | 'lalkitab' | 'btr'>('vault');
  const [alertStatus, setAlertStatus] = useState<string | null>(null);
  const [vaultStatus, setVaultStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [ev1Date, setEv1Date] = useState('2018-06-15');
  const [ev1Cat, setEv1Cat] = useState<'career' | 'marriage' | 'relocation' | 'education'>('career');
  const [ev2Date, setEv2Date] = useState('');
  const [ev2Cat, setEv2Cat] = useState<'career' | 'marriage' | 'relocation' | 'education'>('marriage');
  const [btrResults, setBtrResults] = useState<BTRCandidate[] | null>(null);

  const numerology = useMemo(
    () => computeVedicNumerology(chart.input.name, chart.input.date),
    [chart.input.name, chart.input.date]
  );
  const lalKitab = useMemo(() => computeLalKitab(chart), [chart]);

  const runBTR = () => {
    const events: Array<{ date: string; category: 'career' | 'marriage' | 'relocation' | 'education' }> = [];
    if (ev1Date) events.push({ date: ev1Date, category: ev1Cat });
    if (ev2Date) events.push({ date: ev2Date, category: ev2Cat });
    if (events.length === 0) return;
    setBtrResults(rectifyBirthTime(chart.input, events));
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation + PDF Export */}
      <div className="jyotish-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['vault', 'Family Vault & Alerts'],
              ['numerology', 'Vedic Numerology & Lo Shu Grid'],
              ['lalkitab', 'Lal Kitab & Karmic Debts (Rins)'],
              ['btr', 'Birth Time Rectification (BTR)'],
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

        <button
          type="button"
          onClick={() => exportPrintableKundaliReport(chart)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-peacock)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
        >
          <FileDown className="w-4 h-4" />
          Download / Print PDF Kundali Booklet
        </button>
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
                  Export or import your saved family & client charts as JSON to back up or move across devices.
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
                No custom family charts saved yet. Click “+ New Chart” in the header to add yourself or family members.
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
                        {p.date} · {p.time} · {p.placeName}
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
              Daily Alignment & PWA Alerts
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Send a live browser notification with today’s alignment score, Tara Bala, Abhijit power window, and current life chapter — and install Jyotish Siddhanta as an offline app from your browser’s “Install App” menu.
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 jyotish-card p-5 space-y-4">
            <h3 className="font-serif-display text-2xl font-bold">
              Anka Jyotish — Vedic & Chaldean Numerology
            </h3>
            <p className="text-sm text-[var(--ink-primary)] leading-relaxed">
              {numerology.harmonySummary}
            </p>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
                <div className="text-[var(--ink-muted)]">Mulank (Birth No.)</div>
                <div className="font-mono-tech text-2xl font-bold text-[var(--accent-sindoor)]">
                  {numerology.mulank}
                </div>
                <div className="font-semibold">{numerology.mulankPlanet}</div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
                <div className="text-[var(--ink-muted)]">Bhagyank (Destiny No.)</div>
                <div className="font-mono-tech text-2xl font-bold text-[var(--accent-peacock)]">
                  {numerology.bhagyank}
                </div>
                <div className="font-semibold">{numerology.bhagyankPlanet}</div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
                <div className="text-[var(--ink-muted)]">Chaldean Name No.</div>
                <div className="font-mono-tech text-2xl font-bold text-[var(--accent-brass)]">
                  {numerology.nameNumber}
                </div>
                <div className="font-semibold">{numerology.namePlanet}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 jyotish-card p-5 space-y-3">
            <h4 className="font-serif-display text-xl font-bold">Lo Shu Numerology Grid</h4>
            <div className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto text-center">
              {[
                [4, 9, 2],
                [3, 5, 7],
                [8, 1, 6],
              ].flat().map((digit) => {
                const count = numerology.loShuCounts[digit] || 0;
                return (
                  <div
                    key={digit}
                    className={`rounded-lg border p-3 ${
                      count > 0
                        ? 'border-[var(--accent-brass)] bg-[var(--bg-chart)]'
                        : 'border-[var(--border-hairline)] opacity-45'
                    }`}
                  >
                    <div className="font-mono-tech text-lg font-bold text-[var(--ink-primary)]">
                      {count > 0 ? String(digit).repeat(count) : '—'}
                    </div>
                    <div className="text-[10px] text-[var(--ink-muted)]">Slot {digit}</div>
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
            <h3 className="font-serif-display text-2xl font-bold">
              Lal Kitab — Pakka Ghar & Karmic Debts (Rins)
            </h3>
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
                    <strong>Practical Upaya:</strong> {r.remedy}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="jyotish-card p-4 space-y-2 text-xs">
              <h4 className="font-serif-display text-lg font-bold">Pakka Ghar Strongholds</h4>
              {lalKitab.pakkaGharMatches.length > 0 ? (
                lalKitab.pakkaGharMatches.map((m) => (
                  <p key={m.planet} className="text-[var(--ink-secondary)]">
                    • {m.note}
                  </p>
                ))
              ) : (
                <p className="text-[var(--ink-muted)]">No planets sit in their own Pakka Ghar.</p>
              )}
            </div>

            <div className="jyotish-card p-4 space-y-2 text-xs">
              <h4 className="font-serif-display text-lg font-bold">Daily Lal Kitab Practices</h4>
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
              Enter 1 or 2 major dated life milestones to scan ±24 minutes around {chart.input.time} using Dasha timing and KP Sub-Lords.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-[var(--bg-subtle)]/50 p-3 space-y-2">
              <div className="font-semibold">Life Event 1</div>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={ev1Date}
                  onChange={(e) => setEv1Date(e.target.value)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono-tech"
                />
                <select
                  value={ev1Cat}
                  onChange={(e) => setEv1Cat(e.target.value as typeof ev1Cat)}
                  className="flex-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1"
                >
                  <option value="career">Career Breakthrough / Job Change</option>
                  <option value="marriage">Marriage / Engagement</option>
                  <option value="relocation">Foreign Travel / Relocation</option>
                  <option value="education">Major Exam / Degree</option>
                </select>
              </div>
            </div>

            <div className="rounded-lg bg-[var(--bg-subtle)]/50 p-3 space-y-2">
              <div className="font-semibold">Life Event 2 (Optional)</div>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={ev2Date}
                  onChange={(e) => setEv2Date(e.target.value)}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-mono-tech"
                />
                <select
                  value={ev2Cat}
                  onChange={(e) => setEv2Cat(e.target.value as typeof ev2Cat)}
                  className="flex-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1"
                >
                  <option value="marriage">Marriage / Engagement</option>
                  <option value="career">Career Breakthrough / Job Change</option>
                  <option value="relocation">Foreign Travel / Relocation</option>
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
            Scan ±24 Minutes for Best Birth Time
          </button>

          {btrResults && (
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-semibold text-[var(--ink-secondary)]">
                Top Rectified Candidate Times:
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
                        Lagna: <strong>{c.lagnaSign}</strong> · Navamsha: <strong>{c.navamshaSign}</strong>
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
                          Apply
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
