import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Command, Compass, Search, Sparkles, User, X } from 'lucide-react';
import type { BirthInput } from '../engine/types';
import type { TabKey } from '../i18n/translations';
import { formatDateDMY } from '../utils/dateFormat';

interface CommandAction {
  id: string;
  group: 'Modules' | 'Profiles' | 'Actions';
  title: string;
  subtitle: string;
  onRun: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  tabs: Array<{ id: TabKey; label: string }>;
  profiles: BirthInput[];
  onSelectTab: (tab: TabKey) => void;
  onSelectProfile: (profile: BirthInput) => void;
  onRunAction: (action: 'prashna' | 'compare' | 'pdf' | 'theme' | 'reader' | 'new') => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  tabs,
  profiles,
  onSelectTab,
  onSelectProfile,
  onRunAction,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const actions = useMemo<CommandAction[]>(() => {
    const items: CommandAction[] = [
      ...tabs.map((t) => ({
        id: `tab-${t.id}`,
        group: 'Modules' as const,
        title: t.label,
        subtitle: `Switch to ${t.label} workspace`,
        onRun: () => {
          onSelectTab(t.id);
          onClose();
        },
      })),
      ...profiles.map((p) => ({
        id: `prof-${p.id || p.name}`,
        group: 'Profiles' as const,
        title: p.name,
        subtitle: `${formatDateDMY(p.date)} · ${p.placeName}`,
        onRun: () => {
          onSelectProfile(p);
          onClose();
        },
      })),
      {
        id: 'act-new',
        group: 'Actions',
        title: 'Cast New Birth Chart',
        subtitle: 'Open Janma Kundali birth profile creator',
        onRun: () => {
          onRunAction('new');
          onClose();
        },
      },
      {
        id: 'act-compare',
        group: 'Actions',
        title: 'Side-by-Side Chart Comparison',
        subtitle: 'Compare D-1 vs D-9, D-10, or Current Live Transit',
        onRun: () => {
          onRunAction('compare');
          onClose();
        },
      },
      {
        id: 'act-prashna',
        group: 'Actions',
        title: 'Cast Live Prashna (Current Sky)',
        subtitle: 'Set chart to the exact current moment',
        onRun: () => {
          onRunAction('prashna');
          onClose();
        },
      },
      {
        id: 'act-reader',
        group: 'Actions',
        title: 'Toggle Everyday vs. Scholar Reader Mode',
        subtitle: 'Switch between plain-English guidance and deep Jyotish tables',
        onRun: () => {
          onRunAction('reader');
          onClose();
        },
      },
      {
        id: 'act-pdf',
        group: 'Actions',
        title: 'Export / Print PDF Report',
        subtitle: 'Open PDF report customizer',
        onRun: () => {
          onRunAction('pdf');
          onClose();
        },
      },
      {
        id: 'act-theme',
        group: 'Actions',
        title: 'Toggle Almanac / Observatory Night Theme',
        subtitle: 'Switch light or dark observatory color scheme',
        onRun: () => {
          onRunAction('theme');
          onClose();
        },
      },
    ];

    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
    );
  }, [tabs, profiles, query, onSelectTab, onSelectProfile, onRunAction, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] p-4"
      onClick={onClose}
    >
      <div
        className="jyotish-card w-full max-w-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-hairline)]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && actions[0]) actions[0].onRun();
            }}
            placeholder="Jump to module, chart profile, or action…"
            className="flex-1 bg-transparent text-sm text-[var(--ink-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)] cursor-pointer"
            aria-label="Close quick jump"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[var(--border-hairline)]/60">
          {actions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onRun}
              className="w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-subtle)]/70 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.group === 'Modules' ? (
                  <Compass className="w-4 h-4 text-[var(--accent-sindoor)] shrink-0" />
                ) : item.group === 'Profiles' ? (
                  <User className="w-4 h-4 text-[var(--accent-peacock)] shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[var(--accent-brass)] shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] truncate">
                    {item.subtitle}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-muted)] shrink-0">
                {item.group}
              </span>
            </button>
          ))}
          {actions.length === 0 && (
            <div className="p-6 text-center text-xs text-[var(--ink-muted)]">
              No matching modules or profiles found.
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 flex items-center justify-between text-[10px] text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1">
            <Command className="w-3 h-3" /> Press Enter to select first match
          </span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
