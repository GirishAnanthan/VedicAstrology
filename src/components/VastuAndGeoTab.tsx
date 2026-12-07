import React, { useMemo, useState } from 'react';
import { Compass, Globe2 } from 'lucide-react';
import type { KundaliChart } from '../engine/types';
import { computeAstroCartography, computeVastuReport } from '../engine/vastuAndGeo';
import { useLang } from '../i18n/LanguageContext';

interface VastuAndGeoTabProps {
  chart: KundaliChart;
}

export const VastuAndGeoTab: React.FC<VastuAndGeoTabProps> = ({ chart }) => {
  const { tTerm, tSign, tPlanet, tPlanetAbbr } = useLang();
  const [section, setSection] = useState<'vastu' | 'cartography'>('vastu');
  const vastu = useMemo(() => computeVastuReport(chart), [chart]);
  const cities = useMemo(() => computeAstroCartography(chart), [chart]);

  const dirAngles: Record<string, number> = {
    N: -90,
    NE: -45,
    E: 0,
    SE: 45,
    S: 90,
    SW: 135,
    W: 180,
    NW: -135,
  };

  return (
    <div className="space-y-5">
      <div className="jyotish-card p-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection('vastu')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'vastu'
              ? 'bg-[var(--accent-sindoor)] text-white'
              : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          {tTerm('vastuTitle')}
        </button>
        <button
          type="button"
          onClick={() => setSection('cartography')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            section === 'cartography'
              ? 'bg-[var(--accent-sindoor)] text-white'
              : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5" />
          {tTerm('astroGeoTitle')}
        </button>
      </div>

      {section === 'vastu' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 jyotish-card p-4">
              <svg viewBox="0 0 320 320" className="w-full max-w-[320px] mx-auto jyotish-plate">
                <circle cx="160" cy="160" r="132" fill="none" stroke="var(--accent-brass)" strokeWidth="1.5" />
                <circle cx="160" cy="160" r="76" fill="none" stroke="var(--border-hairline)" strokeWidth="1" />
                <rect x="118" y="118" width="84" height="84" fill="var(--bg-subtle)" fillOpacity="0.45" stroke="var(--border-strong)" strokeWidth="1.1" />
                {vastu.directions.map((d) => {
                  const rad = (dirAngles[d.short] * Math.PI) / 180;
                  const x = 160 + 104 * Math.cos(rad);
                  const y = 160 + 104 * Math.sin(rad);
                  const color =
                    d.personalAffinity === 'Highly Auspicious'
                      ? 'var(--accent-peacock)'
                      : d.personalAffinity === 'Keep Light & Clutter-Free'
                        ? 'var(--accent-sindoor)'
                        : 'var(--ink-primary)';
                  return (
                    <g key={d.short}>
                      <line x1="160" y1="160" x2={160 + 132 * Math.cos(rad)} y2={160 + 132 * Math.sin(rad)} stroke="var(--border-hairline)" strokeWidth="0.8" strokeDasharray="2 2" />
                      <circle cx={x} cy={y} r="18" fill="var(--bg-surface)" stroke={color} strokeWidth="1.6" />
                      <text x={x} y={y - 3} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={color}>
                        {d.short}
                      </text>
                      <text x={x} y={y + 8} textAnchor="middle" fontSize="7" fill="var(--ink-muted)">
                        {tPlanetAbbr(d.ruler)}
                      </text>
                    </g>
                  );
                })}
                <text x="160" y="156" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink-primary)" className="font-serif-display">
                  Vastu Purusha
                </text>
                <text x="160" y="170" textAnchor="middle" fontSize="8.5" fill="var(--ink-muted)">
                  {tSign(chart.ascendant.signIndex)}
                </text>
              </svg>
            </div>

            <div className="lg:col-span-7 jyotish-card p-5 space-y-3">
              <div>
                  <h3 className="font-serif-display text-2xl font-bold">
                  {tTerm('vastuTitle')}
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Matches the 8 traditional Vastu zones of your home or workspace to the strength of each direction’s ruling planet in your personal birth chart.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
                  <div className="text-[var(--ink-muted)]">{tTerm('bestFacing')}</div>
                  <div className="font-semibold text-sm text-[var(--accent-peacock)] mt-0.5">
                    {vastu.bestFacingDirection}
                  </div>
                </div>
                <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
                  <div className="text-[var(--ink-muted)]">{tTerm('bestDesk')}</div>
                  <div className="font-semibold text-sm text-[var(--accent-brass)] mt-0.5">
                    {vastu.bestWorkDeskFacing}
                  </div>
                </div>
                <div className="rounded-lg bg-[var(--bg-subtle)]/55 p-3">
                  <div className="text-[var(--ink-muted)]">{tTerm('bestSleep')}</div>
                  <div className="font-semibold text-sm mt-0.5">
                    {vastu.bestSleepingHeadDirection}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                {vastu.directions.map((d) => (
                  <div key={d.direction} className="rounded-lg border border-[var(--border-hairline)] p-2.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{d.direction} ({tPlanet(d.ruler)})</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          d.personalAffinity === 'Highly Auspicious'
                            ? 'bg-[var(--badge-benefic-bg)] text-[var(--badge-benefic-ink)]'
                            : d.personalAffinity === 'Keep Light & Clutter-Free'
                              ? 'bg-[var(--badge-malefic-bg)] text-[var(--badge-malefic-ink)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {d.personalAffinity}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">Ideal for: {d.idealRoomUse}</div>
                    <p className="text-[11px] text-[var(--ink-secondary)]">{d.personalTip}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'cartography' && (
        <div className="space-y-5">
          {/* Equirectangular World Relocation Map */}
          <div className="jyotish-card p-5 space-y-3">
            <div>
              <h3 className="font-serif-display text-2xl font-bold">
                {tTerm('astroGeoTitle')}
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Casts your birth moment’s horizon and midheaven across 20 major cities to highlight supportive locations for career, wealth, and peace.
              </p>
            </div>

            <svg viewBox="0 0 720 340" className="w-full h-auto jyotish-plate">
              {/* Latitude/Longitude Grid */}
              {[-60, -30, 0, 30, 60].map((lat) => {
                const y = ((90 - lat) / 180) * 340;
                return (
                  <line
                    key={`lat-${lat}`}
                    x1="0"
                    y1={y}
                    x2="720"
                    y2={y}
                    stroke="var(--border-hairline)"
                    strokeWidth={lat === 0 ? '1.2' : '0.6'}
                    strokeDasharray={lat === 0 ? undefined : '3 3'}
                  />
                );
              })}
              {[-120, -60, 0, 60, 120].map((lon) => {
                const x = ((lon + 180) / 360) * 720;
                return (
                  <line
                    key={`lon-${lon}`}
                    x1={x}
                    y1="0"
                    x2={x}
                    y2="340"
                    stroke="var(--border-hairline)"
                    strokeWidth={lon === 0 ? '1.1' : '0.6'}
                    strokeDasharray="3 3"
                  />
                );
              })}

              {/* City Relocation Pins */}
              {cities.map((c) => {
                const x = ((c.longitude + 180) / 360) * 720;
                const y = ((90 - c.latitude) / 180) * 340;
                const fill =
                  c.overallScore >= 68
                    ? 'var(--accent-peacock)'
                    : c.overallScore >= 56
                      ? 'var(--accent-brass)'
                      : 'var(--accent-sindoor)';
                return (
                  <g key={c.city}>
                    <circle cx={x} cy={y} r="5.5" fill={fill} stroke="#fff" strokeWidth="1.2" />
                    <text
                      x={x}
                      y={y - 8}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="600"
                      fill="var(--ink-primary)"
                    >
                      {c.city} ({c.overallScore})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="jyotish-card p-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[var(--ink-muted)]">
                  <th className="py-2 pr-3">City</th>
                  <th className="py-2 pr-3">Relocated Lagna</th>
                  <th className="py-2 pr-3">Overall</th>
                  <th className="py-2 pr-3">Career / Wealth / Peace</th>
                  <th className="py-2">Insight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {cities.map((c) => (
                  <tr key={c.city} className="hover:bg-[var(--bg-subtle)]/35">
                    <td className="py-2.5 pr-3 font-semibold">
                      {c.city}, {c.country}
                    </td>
                    <td className="py-2.5 pr-3">{c.relocatedLagna}</td>
                    <td className="py-2.5 pr-3 font-mono-tech font-bold text-[var(--accent-peacock)]">
                      {c.overallScore}/100
                    </td>
                    <td className="py-2.5 pr-3 font-mono-tech text-[var(--ink-secondary)]">
                      {c.careerScore} / {c.wealthScore} / {c.harmonyScore}
                    </td>
                    <td className="py-2.5 text-[var(--ink-secondary)]">{c.verdict}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
