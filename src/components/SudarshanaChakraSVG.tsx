import React from 'react';
import type { KundaliChart } from '../engine/types';
import { ALL_PLANETS, PLANET_META } from '../engine/constants';
import { useLang } from '../i18n/LanguageContext';

interface SudarshanaChakraSVGProps {
  chart: KundaliChart;
}

export const SudarshanaChakraSVG: React.FC<SudarshanaChakraSVGProps> = ({ chart }) => {
  const { tPlanetAbbr, tSign } = useLang();
  const cx = 210;
  const cy = 210;
  const rInner = 46;
  const rLagna = 95;
  const rMoon = 144;
  const rSun = 194;

  const lagnaBase = chart.ascendant.signIndex;
  const moonBase = chart.planets.Moon.signIndex;
  const sunBase = chart.planets.Sun.signIndex;

  const planetsInSign = (signIdx: number) =>
    ALL_PLANETS.filter((p) => chart.planets[p].signIndex === signIdx)
      .map((p) => tPlanetAbbr(p))
      .join(' ');

  const renderRing = (
    baseSign: number,
    rIn: number,
    rOut: number,
    ringTag: string,
    accentColor: string
  ) => {
    const rMid = (rIn + rOut) / 2;
    return Array.from({ length: 12 }, (_, houseIdx) => {
      // House 1 at top (12 o'clock = -90 deg), proceeding counter-clockwise
      const startDeg = -90 - houseIdx * 30 - 15;
      const midDeg = startDeg + 15;
      const endDeg = startDeg + 30;
      const a1 = (startDeg * Math.PI) / 180;
      const a2 = (endDeg * Math.PI) / 180;
      const am = (midDeg * Math.PI) / 180;

      const signIdx = (baseSign + houseIdx) % 12;
      const occ = planetsInSign(signIdx);

      const x1 = cx + rIn * Math.cos(a1);
      const y1 = cy + rIn * Math.sin(a1);
      const x2 = cx + rOut * Math.cos(a1);
      const y2 = cy + rOut * Math.sin(a1);

      // Text coordinates
      const txSign = cx + (rMid - 9) * Math.cos(am);
      const tySign = cy + (rMid - 9) * Math.sin(am);
      const txPlan = cx + (rMid + 8) * Math.cos(am);
      const tyPlan = cy + (rMid + 8) * Math.sin(am);

      void x2;
      void y2;
      void a2;

      return (
        <g key={`${ringTag}-${houseIdx}`}>
          <line
            x1={x1}
            y1={y1}
            x2={cx + rOut * Math.cos(a1)}
            y2={cy + rOut * Math.sin(a1)}
            stroke="var(--border-strong)"
            strokeWidth="0.9"
          />
          <text
            x={txSign}
            y={tySign}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="7.5"
            fontWeight="700"
            fill={houseIdx === 0 ? accentColor : 'var(--ink-muted)'}
            className="font-mono-tech"
          >
            {houseIdx + 1}·{tSign(signIdx).slice(0, 4)}
          </text>
          {occ && (
            <text
              x={txPlan}
              y={tyPlan}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="7.5"
              fontWeight="700"
              fill="var(--ink-primary)"
              className="font-mono-tech"
            >
              {occ}
            </text>
          )}
        </g>
      );
    });
  };

  return (
    <svg
      viewBox="0 0 420 420"
      className="w-full h-auto max-w-[440px] mx-auto jyotish-plate"
      role="img"
      aria-label="Sudarshana Chakra (Lagna, Moon, Sun Rings)"
    >
      <circle cx={cx} cy={cy} r={rSun} fill="none" stroke="var(--accent-brass)" strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r={rMoon} fill="none" stroke="var(--border-strong)" strokeWidth="1.2" />
      <circle cx={cx} cy={cy} r={rLagna} fill="none" stroke="var(--border-strong)" strokeWidth="1.2" />
      <circle
        cx={cx}
        cy={cy}
        r={rInner}
        fill="var(--bg-subtle)"
        fillOpacity="0.55"
        stroke="var(--accent-sindoor)"
        strokeWidth="1.2"
      />

      {renderRing(lagnaBase, rInner, rLagna, 'lagna', 'var(--accent-sindoor)')}
      {renderRing(moonBase, rLagna, rMoon, 'moon', 'var(--accent-peacock)')}
      {renderRing(sunBase, rMoon, rSun, 'sun', PLANET_META.Sun.color)}

      <text x={cx} y={cy - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink-primary)" className="font-serif-display">
        Sudarshana
      </text>
      <text x={cx} y={cy + 3} textAnchor="middle" fontSize="7.5" fill="var(--ink-muted)">
        Inner: Lagna
      </text>
      <text x={cx} y={cy + 13} textAnchor="middle" fontSize="7.5" fill="var(--ink-muted)">
        Mid: Moon · Out: Sun
      </text>
    </svg>
  );
};
