import React, { useMemo, useState } from 'react';
import { CheckSquare, Download, FileDown, Printer, Square, X } from 'lucide-react';
import type { BirthInput, KundaliChart } from '../engine/types';
import { buildKundaliChart } from '../engine/chartBuilder';
import {
  exportPrintableKundaliReport,
  PDF_SECTIONS,
  type PDFSectionId,
} from '../utils/pdfReport';
import type { ChartStyle } from './KundaliChartSVG';
import { TAB_TRANSLATIONS, type LangCode, type TabKey } from '../i18n/translations';
import { useLang } from '../i18n/LanguageContext';
import { formatDateDMY } from '../utils/dateFormat';

interface PDFExportModalProps {
  chart: KundaliChart;
  currentTab: TabKey;
  allProfiles: BirthInput[];
  chartStyle: ChartStyle;
  lang: LangCode;
  onClose: () => void;
}

export const PDFExportModal: React.FC<PDFExportModalProps> = ({
  chart,
  currentTab,
  allProfiles,
  chartStyle,
  lang,
  onClose,
}) => {
  const { tTerm } = useLang();
  const effectivePdfTab: PDFSectionId = currentTab === 'home' ? 'predictions' : currentTab;
  const [selected, setSelected] = useState<Set<PDFSectionId>>(
    () => new Set<PDFSectionId>([effectivePdfTab])
  );
  const [partnerId, setPartnerId] = useState<string>(() => {
    const other = allProfiles.find(
      (p) => (p.id || p.name) !== (chart.input.id || chart.input.name)
    );
    return other ? other.id || other.name : '';
  });
  const [varshaYear, setVarshaYear] = useState<number>(() => new Date().getFullYear());

  const partnerChart = useMemo(() => {
    if (!partnerId) return null;
    const found = allProfiles.find((p) => (p.id || p.name) === partnerId);
    if (!found) return null;
    return buildKundaliChart({
      ...found,
      ayanamsha: chart.input.ayanamsha ?? found.ayanamsha,
    });
  }, [allProfiles, partnerId, chart.input.ayanamsha]);

  const allSelected = selected.size === PDF_SECTIONS.length;

  const toggleSection = (id: PDFSectionId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRunExport = (
    sections: PDFSectionId[] | 'all',
    mode: 'download_pdf' | 'print_html' | 'download_html'
  ) => {
    const hasMilan = sections === 'all' || sections.includes('milan');
    exportPrintableKundaliReport(chart, {
      sections,
      chartStyle,
      lang,
      partnerChart: hasMilan ? partnerChart : null,
      varshaYear,
      yearlyYear: varshaYear,
      mode,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Export PDF Report"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--ink-primary)] flex items-center gap-2">
              <FileDown className="w-5 h-5 text-[var(--accent-brass)]" />
              {tTerm('pdfModalTitle')}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Choose a single option, custom sections, or the complete 13-chapter All-Options Master Dossier for{' '}
              <span className="font-semibold text-[var(--ink-primary)]">{chart.input.name}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Close PDF Export"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Quick 1-click actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleRunExport([effectivePdfTab], 'download_pdf')}
              className="flex flex-col items-start rounded-xl border border-[var(--accent-brass)]/50 bg-[var(--accent-brass)]/10 p-3.5 text-left hover:bg-[var(--accent-brass)]/15 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
                <FileDown className="w-4 h-4 text-[var(--accent-brass)]" />
                {tTerm('currentOptionPdf')}
              </span>
              <span className="text-xs text-[var(--ink-secondary)] mt-1">
                {TAB_TRANSLATIONS[effectivePdfTab][lang]} · Direct .pdf download
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleRunExport('all', 'download_pdf')}
              className="flex flex-col items-start rounded-xl border border-[var(--accent-peacock)]/50 bg-[var(--accent-peacock)]/10 p-3.5 text-left hover:bg-[var(--accent-peacock)]/15 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
                <FileDown className="w-4 h-4 text-[var(--accent-peacock)]" />
                {tTerm('allOptionsPdf')}
              </span>
              <span className="text-xs text-[var(--ink-secondary)] mt-1">
                All 13 options + vector D-1/D-9 charts in one clean .pdf file
              </span>
            </button>
          </div>

          {/* Section checkboxes */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                Custom Section Selection ({selected.size} / {PDF_SECTIONS.length} selected)
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setSelected(
                      allSelected ? new Set([effectivePdfTab]) : new Set(PDF_SECTIONS.map((s) => s.id))
                    )
                  }
                  className="text-[var(--accent-peacock)] hover:underline cursor-pointer"
                >
                  {allSelected ? 'Only Current Tab' : 'Select All 13 Options'}
                </button>
                <span className="text-[var(--border-hairline)]">|</span>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  className="text-[var(--ink-secondary)] hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PDF_SECTIONS.map((sec) => {
                const isChecked = selected.has(sec.id);
                const isCurrent = sec.id === currentTab;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      isChecked
                        ? 'border-[var(--accent-brass)] bg-[var(--accent-brass)]/5'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {isChecked ? (
                      <CheckSquare className="w-4 h-4 text-[var(--accent-brass)] shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-[var(--ink-secondary)] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
                        <span className="truncate">{TAB_TRANSLATIONS[sec.id][lang]}</span>
                        {isCurrent && (
                          <span className="rounded bg-[var(--accent-peacock)]/15 px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-peacock)]">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--ink-secondary)] line-clamp-2 mt-0.5">
                        {sec.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional parameters for Milan, Varshaphala & Yearly Predictions */}
          {(selected.has('milan') || selected.has('varshaphala') || selected.has('yearly')) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3">
              {(selected.has('varshaphala') || selected.has('yearly')) && (
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Prediction Target Year (Full Year / Varshaphala)
                  </label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={varshaYear}
                    onChange={(e) => setVarshaYear(Number(e.target.value) || new Date().getFullYear())}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
                  />
                </div>
              )}

              {selected.has('milan') && (
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                    Partner Profile for Kundali Milan
                  </label>
                  <select
                    value={partnerId}
                    onChange={(e) => setPartnerId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
                  >
                    <option value="">-- Select Partner Chart --</option>
                    {allProfiles.map((p) => {
                      const val = p.id || p.name;
                      return (
                        <option key={val} value={val}>
                          {p.name} ({formatDateDMY(p.date)})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Footer export actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <span className="text-[11px] text-[var(--ink-secondary)]">
              Downloads a compact, searchable <strong>.pdf</strong> directly (or use Print View for Indic scripts).
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={selected.size === 0}
                onClick={() => handleRunExport(Array.from(selected), 'download_html')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]/80 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {tTerm('downloadHtml')}
              </button>
              <button
                type="button"
                disabled={selected.size === 0}
                onClick={() => handleRunExport(Array.from(selected), 'print_html')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]/80 disabled:opacity-40 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print View
              </button>
              <button
                type="button"
                disabled={selected.size === 0}
                onClick={() => handleRunExport(Array.from(selected), 'download_pdf')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                {tTerm('exportSelectedPdf')} ({selected.size})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
