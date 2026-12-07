import type { BirthInput, KundaliChart } from '../engine/types';
import { computeDailyCosmicAlignment } from '../engine/dailyCosmic';

export interface FamilyVaultExport {
  version: 1;
  exportedAt: string;
  profiles: BirthInput[];
}

export function exportFamilyVaultJSON(profiles: BirthInput[]): void {
  const payload: FamilyVaultExport = {
    version: 1,
    exportedAt: new Date().toISOString(),
    profiles,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jyotish-family-vault-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseFamilyVaultJSON(raw: string): BirthInput[] {
  const parsed = JSON.parse(raw) as FamilyVaultExport | BirthInput[];
  const arr = Array.isArray(parsed) ? parsed : parsed.profiles;
  if (!Array.isArray(arr)) throw new Error('Invalid Family Vault file.');
  return arr.filter(
    (p) => p && typeof p.name === 'string' && typeof p.date === 'string' && typeof p.latitude === 'number'
  );
}

export async function triggerBrowserDailyAlert(chart: KundaliChart): Promise<string> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'Browser notifications are not supported in this browser.';
  }
  let perm = Notification.permission;
  if (perm === 'default') {
    perm = await Notification.requestPermission();
  }
  if (perm !== 'granted') {
    return 'Notification permission was denied. Enable notifications in your browser site settings.';
  }
  const daily = computeDailyCosmicAlignment(chart);
  const activeMD = chart.vimshottariDashas.find((d) => d.isCurrent);
  new Notification(`Jyotish Briefing — ${chart.input.name}`, {
    body: `${daily.dayRating} (${daily.score}/100) · ${daily.taraBala.name} · Power Window: ${daily.powerWindow} · Active Chapter: ${activeMD?.planet || '—'}`,
  });
  return `Sent daily cosmic notification (${daily.dayRating}, ${daily.score}/100).`;
}
