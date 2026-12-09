import React from 'react';
import type { KundaliChart, PlanetId, VargaId } from '../engine/types';
import { ALL_PLANETS, NAKSHATRAS, PLANET_META, SIGNS } from '../engine/constants';
import { norm360 } from '../engine/ephemeris';
import { useLang } from '../i18n/LanguageContext';

export type ChartStyle = 'north' | 'south' | 'east' | 'wheel';

interface KundaliChartSVGProps {
  chart: KundaliChart;
  varga?: VargaId;
  style?: ChartStyle;
  selectedHouse?: number | null;
  onSelectHouse?: (house: number) => void;
  highlightedPlanet?: PlanetId | null;
  transitChart?: KundaliChart | null;
  title?: string;
  compact?: boolean;
}

interface ChartToken {
  id: PlanetId;
  abbr: string;
  color: string;
  degLabel: string;
  markers: string;
  isTransit?: boolean;
}

function getTokensBySign(
  chart: KundaliChart,
  varga: VargaId,
  tPlanetAbbr: (p: PlanetId) => string,
  transitChart?: KundaliChart | null
): Map<number, ChartToken[]> {
  const map = new Map<number, ChartToken[]>();
  for (let i = 0; i < 12; i++) map.set(i, []);

  const vChart = chart.vargas[varga];
  for (const pid of ALL_PLANETS) {
    const signIdx = vChart.planetSigns[pid];
    const p = chart.planets[pid];
    const markers: string[] = [];
    if (p.isRetrograde && pid !== 'Rahu' && pid !== 'Ketu') markers.push('R');
    if (p.isCombust) markers.push('^');
    if (varga === 'D1') {
      if (p.dignity === 'Exalted') markers.push('↑');
      else if (p.dignity === 'Debilitated') markers.push('↓');
    }
    if (p.isVargottama) markers.push('◈');

    const degVal = varga === 'D1' ? Math.floor(p.degreeInSign) : Math.floor((norm360(p.siderealLongitude) * Number(varga.slice(1))) % 30);
    const localAbbr = tPlanetAbbr(pid);
    map.get(signIdx)!.push({
      id: pid,
      abbr: localAbbr,
      color: PLANET_META[pid].color,
      degLabel: `${String(degVal).padStart(2, '0')}°`,
      markers: markers.join(''),
    });
  }

  if (transitChart && varga === 'D1') {
    for (const pid of ALL_PLANETS) {
      const tp = transitChart.planets[pid];
      map.get(tp.signIndex)!.push({
        id: pid,
        abbr: `T·${tPlanetAbbr(pid)}`,
        color: 'var(--accent-peacock)',
        degLabel: `${String(Math.floor(tp.degreeInSign)).padStart(2, '0')}°`,
        markers: tp.isRetrograde && pid !== 'Rahu' && pid !== 'Ketu' ? 'R' : '',
        isTransit: true,
      });
    }
  }

  return map;
}

// House center points (x, y in 400x400 viewBox) and sign-number anchor points for North Indian Diamond
const NORTH_HOUSES: Array<{
  house: number;
  cx: number;
  cy: number;
  sx: number;
  sy: number;
  poly: string;
}> = [
  { house: 1, cx: 200, cy: 105, sx: 200, sy: 180, poly: '200,12 294,106 200,200 106,106' },
  { house: 2, cx: 106, cy: 52, sx: 106, sy: 88, poly: '12,12 200,12 106,106' },
  { house: 3, cx: 52, cy: 106, sx: 88, sy: 106, poly: '12,12 106,106 12,200' },
  { house: 4, cx: 105, cy: 200, sx: 180, sy: 200, poly: '12,200 106,106 200,200 106,294' },
  { house: 5, cx: 52, cy: 294, sx: 88, sy: 294, poly: '12,200 106,294 12,388' },
  { house: 6, cx: 106, cy: 348, sx: 106, sy: 314, poly: '12,388 106,294 200,388' },
  { house: 7, cx: 200, cy: 295, sx: 200, sy: 222, poly: '200,200 294,294 200,388 106,294' },
  { house: 8, cx: 294, cy: 348, sx: 294, sy: 314, poly: '200,388 294,294 388,388' },
  { house: 9, cx: 348, cy: 294, sx: 314, sy: 294, poly: '294,294 388,200 388,388' },
  { house: 10, cx: 295, cy: 200, sx: 222, sy: 200, poly: '200,200 294,106 388,200 294,294' },
  { house: 11, cx: 348, cy: 106, sx: 314, sy: 106, poly: '294,106 388,12 388,200' },
  { house: 12, cx: 294, cy: 52, sx: 294, sy: 88, poly: '200,12 388,12 294,106' },
];

// South Indian 4x4 grid mapping signIndex (0..11) -> [col, row]
const SOUTH_SIGN_CELLS: Record<number, [number, number]> = {
  11: [0, 0], // Pisces
  0: [1, 0],  // Aries
  1: [2, 0],  // Taurus
  2: [3, 0],  // Gemini
  3: [3, 1],  // Cancer
  4: [3, 2],  // Leo
  5: [3, 3],  // Virgo
  6: [2, 3],  // Libra
  7: [1, 3],  // Scorpio
  8: [0, 3],  // Sagittarius
  9: [0, 2],  // Capricorn
  10: [0, 1], // Aquarius
};

export const KundaliChartSVG: React.FC<KundaliChartSVGProps> = ({
  chart,
  varga = 'D1',
  style = 'north',
  selectedHouse = null,
  onSelectHouse,
  highlightedPlanet = null,
  transitChart = null,
  title,
  compact = false,
}) => {
  const { tPlanetAbbr, tSign } = useLang();
  const vChart = chart.vargas[varga];
  const ascSign = vChart.ascendantSignIndex;
  const tokensBySign = getTokensBySign(chart, varga, tPlanetAbbr, transitChart);

  const renderTokenLines = (
    tokens: ChartToken[],
    cx: number,
    cy: number,
    maxPerRow = 2,
    fontSize = compact ? 10 : 11
  ) => {
    if (tokens.length === 0) return null;
    const rows: ChartToken[][] = [];
    for (let i = 0; i < tokens.length; i += maxPerRow) {
      rows.push(tokens.slice(i, i + maxPerRow));
    }
    const lineHeight = fontSize + 4;
    const startY = cy - ((rows.length - 1) * lineHeight) / 2;

    return rows.map((row, rIdx) => {
      const y = startY + rIdx * lineHeight;
      const spacing = compact ? 36 : 42;
      const startX = cx - ((row.length - 1) * spacing) / 2;
      return row.map((tok, cIdx) => (
        <text
          key={`${tok.id}-${tok.isTransit ? 't' : 'n'}`}
          x={row.length === 1 ? cx : startX + cIdx * spacing}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontWeight={tok.isTransit ? 500 : 700}
          fill={tok.color}
          className="font-mono-tech select-none"
        >
          {tok.abbr}
          {!compact && (
            <tspan fontSize={fontSize - 2} fontWeight={500} opacity={0.85}>
              {` ${tok.degLabel}${tok.markers}`}
            </tspan>
          )}
          {compact && tok.markers ? (
            <tspan fontSize={fontSize - 2}>{tok.markers}</tspan>
          ) : null}
        </text>
      ));
    });
  };

  if (style === 'north') {
    const hlPos = highlightedPlanet && varga === 'D1' ? chart.planets[highlightedPlanet] : null;
    const hlOrigin = hlPos ? NORTH_HOUSES.find((nh) => nh.house === hlPos.houseWholeSign) : null;
    const hlAspectSet = new Set(hlPos ? hlPos.aspectsHouses : []);

    return (
      <svg
        viewBox="0 0 400 400"
        className="w-full h-auto max-w-[440px] mx-auto jyotish-plate"
        role="img"
        aria-label={`${title || vChart.name} North Indian Kundali`}
      >
        {/* Interactive House Polygons */}
        {NORTH_HOUSES.map((h) => {
          const isSelected = selectedHouse === h.house;
          const isAspected = hlAspectSet.has(h.house);
          return (
            <polygon
              key={h.house}
              points={h.poly}
              fill={
                isSelected
                  ? 'color-mix(in srgb, var(--accent-brass) 16%, transparent)'
                  : isAspected
                    ? 'color-mix(in srgb, var(--accent-peacock) 11%, transparent)'
                    : h.house === 1
                      ? 'color-mix(in srgb, var(--accent-sindoor) 5%, transparent)'
                      : 'transparent'
              }
              stroke="var(--border-strong)"
              strokeWidth="1.25"
              className={onSelectHouse ? 'cursor-pointer transition-colors hover:fill-[rgba(154,111,35,0.09)]' : ''}
              onClick={() => onSelectHouse?.(h.house)}
            />
          );
        })}

        {/* Graha Drishti Aspect Rays when a planet is highlighted */}
        {hlPos && hlOrigin && (
          <g className="pointer-events-none" opacity={0.72}>
            {hlPos.aspectsHouses.map((targetH) => {
              const target = NORTH_HOUSES.find((nh) => nh.house === targetH);
              if (!target) return null;
              return (
                <line
                  key={`ray-${hlPos.id}-${targetH}`}
                  x1={hlOrigin.cx}
                  y1={hlOrigin.cy}
                  x2={target.cx}
                  y2={target.cy}
                  stroke={PLANET_META[hlPos.id].color}
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              );
            })}
          </g>
        )}

        {/* Outer double border */}
        <rect
          x="12"
          y="12"
          width="376"
          height="376"
          fill="none"
          stroke="var(--accent-brass)"
          strokeWidth="1.6"
        />
        <rect
          x="7"
          y="7"
          width="386"
          height="386"
          fill="none"
          stroke="var(--border-hairline)"
          strokeWidth="0.9"
        />

        {/* Sign numbers & Planet tokens */}
        {NORTH_HOUSES.map((h) => {
          const signIdx = (ascSign + h.house - 1) % 12;
          const tokens = tokensBySign.get(signIdx) || [];
          const isTriangle = [2, 3, 5, 6, 8, 9, 11, 12].includes(h.house);
          return (
            <g key={`lbl-${h.house}`} className="pointer-events-none">
              <text
                x={h.sx}
                y={h.sy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={compact ? 10 : 11}
                fontWeight="600"
                fill={h.house === 1 ? 'var(--accent-sindoor)' : 'var(--ink-muted)'}
                className="font-mono-tech"
              >
                {signIdx + 1}
              </text>
              {h.house === 1 && (
                <text
                  x={200}
                  y={38}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="var(--accent-sindoor)"
                  className="font-serif-display"
                >
                  {title || vChart.id} · Asc {SIGNS[ascSign].sanskrit}
                </text>
              )}
              {renderTokenLines(
                tokens,
                h.cx,
                h.cy + (h.house === 1 ? 8 : 0),
                isTriangle ? 1 : 2,
                compact ? 9.5 : 10.5
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  if (style === 'south') {
    const pad = 12;
    const cell = (400 - pad * 2) / 4; // 94
    return (
      <svg
        viewBox="0 0 400 400"
        className="w-full h-auto max-w-[440px] mx-auto jyotish-plate"
        role="img"
        aria-label={`${title || vChart.name} South Indian Kundali`}
      >
        <rect
          x="7"
          y="7"
          width="386"
          height="386"
          fill="none"
          stroke="var(--border-hairline)"
          strokeWidth="0.9"
        />
        <rect
          x={pad}
          y={pad}
          width={cell * 4}
          height={cell * 4}
          fill="none"
          stroke="var(--accent-brass)"
          strokeWidth="1.6"
        />

        {Object.entries(SOUTH_SIGN_CELLS).map(([sIdxStr, [col, row]]) => {
          const signIdx = Number(sIdxStr);
          const house = ((signIdx - ascSign + 12) % 12) + 1;
          const x = pad + col * cell;
          const y = pad + row * cell;
          const tokens = tokensBySign.get(signIdx) || [];
          const isAsc = signIdx === ascSign;
          const isSelected = selectedHouse === house;

          return (
            <g
              key={signIdx}
              onClick={() => onSelectHouse?.(house)}
              className={onSelectHouse ? 'cursor-pointer' : ''}
            >
              <rect
                x={x}
                y={y}
                width={cell}
                height={cell}
                fill={
                  isSelected
                    ? 'color-mix(in srgb, var(--accent-brass) 16%, transparent)'
                    : isAsc
                      ? 'color-mix(in srgb, var(--accent-sindoor) 6%, transparent)'
                      : 'transparent'
                }
                stroke="var(--border-strong)"
                strokeWidth="1.15"
              />
              {isAsc && (
                <line
                  x1={x}
                  y1={y + 22}
                  x2={x + 22}
                  y2={y}
                  stroke="var(--accent-sindoor)"
                  strokeWidth="1.4"
                />
              )}
              <text
                x={x + 6}
                y={y + 13}
                fontSize="9.5"
                fontWeight="600"
                fill={isAsc ? 'var(--accent-sindoor)' : 'var(--ink-muted)'}
                className="font-mono-tech pointer-events-none"
              >
                {tSign(signIdx).slice(0, 4)} · H{house}
              </text>
              {renderTokenLines(tokens, x + cell / 2, y + cell / 2 + 8, 1, compact ? 9.5 : 10.5)}
            </g>
          );
        })}

        {/* Center Info Box */}
        <rect
          x={pad + cell}
          y={pad + cell}
          width={cell * 2}
          height={cell * 2}
          fill="var(--bg-subtle)"
          fillOpacity="0.4"
          stroke="var(--border-strong)"
          strokeWidth="1.15"
        />
        <text
          x={200}
          y={172}
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill="var(--ink-primary)"
          className="font-serif-display"
        >
          {title || vChart.name}
        </text>
        <text
          x={200}
          y={194}
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="600"
          fill="var(--accent-sindoor)"
        >
          {tSign(ascSign)} ({SIGNS[ascSign].sanskrit})
        </text>
        <text
          x={200}
          y={214}
          textAnchor="middle"
          fontSize="10.5"
          fill="var(--ink-muted)"
          className="font-mono-tech"
        >
          {varga === 'D1'
            ? `Moon: ${chart.planets.Moon.nakshatraName} P${chart.planets.Moon.nakshatraPada}`
            : vChart.sanskritName}
        </text>
        <text
          x={200}
          y={233}
          textAnchor="middle"
          fontSize="9.5"
          fill="var(--ink-muted)"
        >
          {chart.ayanamshaName.split(' ')[0]} {chart.ayanamshaValue.toFixed(2)}°
        </text>
      </svg>
    );
  }

  if (style === 'east') {
    // East Indian (Maithili/Bengali) 3x3 fixed Rashi layout
    // Top row: (2,1,0/11) -> Middle: 3, Center, 10 -> Bottom: 4, 5/6, 7/8?
    // Standard East Indian fixed sign map (counter-clockwise from top-center Aries):
    const pad = 12;
    const w = (400 - pad * 2) / 3; // 125.33
    const boxes: Array<{ signIdx: number; poly: string; cx: number; cy: number; lx: number; ly: number }> = [
      { signIdx: 0, poly: `${pad + w},${pad} ${pad + 2 * w},${pad} ${pad + 2 * w},${pad + w} ${pad + w},${pad + w}`, cx: 200, cy: pad + w / 2 + 5, lx: 200, ly: pad + 14 },
      { signIdx: 1, poly: `${pad},${pad} ${pad + w},${pad} ${pad + w},${pad + w}`, cx: pad + w * 0.65, cy: pad + w * 0.38, lx: pad + w - 18, ly: pad + 14 },
      { signIdx: 2, poly: `${pad},${pad} ${pad + w},${pad + w} ${pad},${pad + w}`, cx: pad + w * 0.35, cy: pad + w * 0.72, lx: pad + 20, ly: pad + w - 12 },
      { signIdx: 3, poly: `${pad},${pad + w} ${pad + w},${pad + w} ${pad + w},${pad + 2 * w} ${pad},${pad + 2 * w}`, cx: pad + w / 2, cy: 200 + 6, lx: pad + 24, ly: pad + w + 14 },
      { signIdx: 4, poly: `${pad},${pad + 2 * w} ${pad + w},${pad + 2 * w} ${pad},${pad + 3 * w}`, cx: pad + w * 0.35, cy: pad + 2 * w + w * 0.34, lx: pad + 22, ly: pad + 2 * w + 14 },
      { signIdx: 5, poly: `${pad + w},${pad + 2 * w} ${pad + w},${pad + 3 * w} ${pad},${pad + 3 * w}`, cx: pad + w * 0.65, cy: pad + 2 * w + w * 0.72, lx: pad + w - 18, ly: pad + 3 * w - 12 },
      { signIdx: 6, poly: `${pad + w},${pad + 2 * w} ${pad + 2 * w},${pad + 2 * w} ${pad + 2 * w},${pad + 3 * w} ${pad + w},${pad + 3 * w}`, cx: 200, cy: pad + 2.5 * w + 5, lx: 200, ly: pad + 2 * w + 14 },
      { signIdx: 7, poly: `${pad + 2 * w},${pad + 2 * w} ${pad + 3 * w},${pad + 3 * w} ${pad + 2 * w},${pad + 3 * w}`, cx: pad + 2 * w + w * 0.35, cy: pad + 2 * w + w * 0.72, lx: pad + 2 * w + 18, ly: pad + 3 * w - 12 },
      { signIdx: 8, poly: `${pad + 2 * w},${pad + 2 * w} ${pad + 3 * w},${pad + 2 * w} ${pad + 3 * w},${pad + 3 * w}`, cx: pad + 2 * w + w * 0.65, cy: pad + 2 * w + w * 0.34, lx: pad + 3 * w - 22, ly: pad + 2 * w + 14 },
      { signIdx: 9, poly: `${pad + 2 * w},${pad + w} ${pad + 3 * w},${pad + w} ${pad + 3 * w},${pad + 2 * w} ${pad + 2 * w},${pad + 2 * w}`, cx: pad + 2.5 * w, cy: 200 + 6, lx: pad + 3 * w - 24, ly: pad + w + 14 },
      { signIdx: 10, poly: `${pad + 2 * w},${pad + w} ${pad + 3 * w},${pad} ${pad + 3 * w},${pad + w}`, cx: pad + 2 * w + w * 0.65, cy: pad + w * 0.72, lx: pad + 3 * w - 20, ly: pad + w - 12 },
      { signIdx: 11, poly: `${pad + 2 * w},${pad} ${pad + 3 * w},${pad} ${pad + 2 * w},${pad + w}`, cx: pad + 2 * w + w * 0.35, cy: pad + w * 0.38, lx: pad + 2 * w + 18, ly: pad + 14 },
    ];
    return (
      <svg
        viewBox="0 0 400 400"
        className="w-full h-auto max-w-[440px] mx-auto jyotish-plate"
        role="img"
        aria-label={`${title || vChart.name} East Indian Kundali`}
      >
        <rect x={pad} y={pad} width={3 * w} height={3 * w} fill="none" stroke="var(--accent-brass)" strokeWidth="1.6" />
        {boxes.map((b) => {
          const house = ((b.signIdx - ascSign + 12) % 12) + 1;
          const isAsc = b.signIdx === ascSign;
          const isSelected = selectedHouse === house;
          const tokens = tokensBySign.get(b.signIdx) || [];
          return (
            <g
              key={b.signIdx}
              onClick={() => onSelectHouse?.(house)}
              className={onSelectHouse ? 'cursor-pointer' : ''}
            >
              <polygon
                points={b.poly}
                fill={
                  isSelected
                    ? 'color-mix(in srgb, var(--accent-brass) 16%, transparent)'
                    : isAsc
                      ? 'color-mix(in srgb, var(--accent-sindoor) 7%, transparent)'
                      : 'transparent'
                }
                stroke="var(--border-strong)"
                strokeWidth="1.15"
              />
              <text
                x={b.lx}
                y={b.ly}
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fill={isAsc ? 'var(--accent-sindoor)' : 'var(--ink-muted)'}
                className="font-mono-tech pointer-events-none"
              >
                {tSign(b.signIdx).slice(0, 4)}
              </text>
              {renderTokenLines(tokens, b.cx, b.cy, 1, 9.5)}
            </g>
          );
        })}
        <rect x={pad + w} y={pad + w} width={w} height={w} fill="var(--bg-subtle)" fillOpacity="0.45" stroke="var(--border-strong)" strokeWidth="1.15" />
        <text x={200} y={190} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink-primary)" className="font-serif-display">
          {vChart.id}
        </text>
        <text x={200} y={209} textAnchor="middle" fontSize="10.5" fill="var(--accent-sindoor)" fontWeight="600">
          {tSign(ascSign)}
        </text>
      </svg>
    );
  }

  // Circular Celestial Wheel (Actual Sidereal Ecliptic Longitudes)
  const cx = 200;
  const cy = 200;
  const rOuter = 186;
  const rNak = 166;
  const rSign = 140;
  const rPlanet = 110;
  const rInner = 64;

  // Rotate so Ascendant is on the Left (9 o'clock = 180 deg SVG angle)
  const ascLon = varga === 'D1' ? chart.ascendant.siderealLongitude : ascSign * 30;
  const lonToAngleRad = (lon: number) => {
    // Ascendant at 180 deg (left), zodiac proceeds counter-clockwise (increasing screen angle? Wait: in astro wheels, houses go counter-clockwise: H1 left, H4 bottom, H7 right, H10 top)
    // Wait: screen Y is down! So angle 180° = left, 90° = bottom, 0° = right, 270° = top!
    // Decreasing angle goes counter-clockwise: 180 -> 150 -> 120 -> 90 (bottom)!
    const degFromAsc = norm360(lon - ascLon);
    const screenDeg = 180 - degFromAsc;
    return (screenDeg * Math.PI) / 180;
  };

  // Collision-spread planet display angles
  const planetPoints = ALL_PLANETS.map((pid) => ({
    id: pid,
    lon: chart.planets[pid].siderealLongitude,
    displayLon: chart.planets[pid].siderealLongitude,
  })).sort((a, b) => a.lon - b.lon);

  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < planetPoints.length; i++) {
      const next = planetPoints[(i + 1) % planetPoints.length];
      const cur = planetPoints[i];
      let diff = norm360(next.displayLon - cur.displayLon);
      if (diff < 11) {
        const push = (11 - diff) / 2;
        cur.displayLon = norm360(cur.displayLon - push);
        next.displayLon = norm360(next.displayLon + push);
      }
    }
  }

  return (
    <svg
      viewBox="0 0 400 400"
      className="w-full h-auto max-w-[440px] mx-auto jyotish-plate"
      role="img"
      aria-label="Sidereal Celestial Wheel"
    >
      <circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="var(--accent-brass)" strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r={rNak} fill="none" stroke="var(--border-hairline)" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={rSign} fill="none" stroke="var(--border-strong)" strokeWidth="1.2" />
      <circle cx={cx} cy={cy} r={rInner} fill="var(--bg-subtle)" fillOpacity="0.45" stroke="var(--border-strong)" strokeWidth="1.1" />

      {/* 27 Nakshatra Spokes */}
      {NAKSHATRAS.map((n, idx) => {
        const startLon = idx * (360 / 27);
        const midLon = startLon + 180 / 27;
        const a = lonToAngleRad(startLon);
        const am = lonToAngleRad(midLon);
        return (
          <g key={n.name}>
            <line
              x1={cx + rNak * Math.cos(a)}
              y1={cy + rNak * Math.sin(a)}
              x2={cx + rOuter * Math.cos(a)}
              y2={cy + rOuter * Math.sin(a)}
              stroke="var(--border-hairline)"
              strokeWidth="0.8"
            />
            <text
              x={cx + ((rOuter + rNak) / 2) * Math.cos(am)}
              y={cy + ((rOuter + rNak) / 2) * Math.sin(am)}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="6.5"
              fill="var(--ink-muted)"
              className="font-mono-tech"
            >
              {n.name.slice(0, 3)}
            </text>
          </g>
        );
      })}

      {/* 12 Sign Sectors */}
      {SIGNS.map((s, idx) => {
        const startLon = idx * 30;
        const midLon = startLon + 15;
        const a = lonToAngleRad(startLon);
        const am = lonToAngleRad(midLon);
        const house = ((idx - ascSign + 12) % 12) + 1;
        return (
          <g
            key={s.name}
            onClick={() => onSelectHouse?.(house)}
            className={onSelectHouse ? 'cursor-pointer' : ''}
          >
            <line
              x1={cx + rInner * Math.cos(a)}
              y1={cy + rInner * Math.sin(a)}
              x2={cx + rNak * Math.cos(a)}
              y2={cy + rNak * Math.sin(a)}
              stroke="var(--border-strong)"
              strokeWidth="1"
              strokeDasharray={idx === ascSign ? undefined : '2 2'}
            />
            <text
              x={cx + ((rNak + rSign) / 2) * Math.cos(am)}
              y={cy + ((rNak + rSign) / 2) * Math.sin(am)}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="11"
              fontWeight="600"
              fill={idx === ascSign ? 'var(--accent-sindoor)' : 'var(--ink-primary)'}
            >
              {s.symbol}
            </text>
          </g>
        );
      })}

      {/* Horizon Asc-Desc Axis */}
      <line
        x1={cx - rNak}
        y1={cy}
        x2={cx - rInner}
        y2={cy}
        stroke="var(--accent-sindoor)"
        strokeWidth="2"
      />
      <line
        x1={cx + rInner}
        y1={cy}
        x2={cx + rNak}
        y2={cy}
        stroke="var(--accent-sindoor)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Planets */}
      {planetPoints.map((pt) => {
        const trueA = lonToAngleRad(pt.lon);
        const dispA = lonToAngleRad(pt.displayLon);
        const p = chart.planets[pt.id];
        return (
          <g key={pt.id}>
            <line
              x1={cx + rSign * Math.cos(trueA)}
              y1={cy + rSign * Math.sin(trueA)}
              x2={cx + (rPlanet + 14) * Math.cos(dispA)}
              y2={cy + (rPlanet + 14) * Math.sin(dispA)}
              stroke={PLANET_META[pt.id].color}
              strokeWidth="0.9"
              opacity={0.7}
            />
            <circle
              cx={cx + rSign * Math.cos(trueA)}
              cy={cy + rSign * Math.sin(trueA)}
              r="2.4"
              fill={PLANET_META[pt.id].color}
            />
            <text
              x={cx + rPlanet * Math.cos(dispA)}
              y={cy + rPlanet * Math.sin(dispA)}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="10.5"
              fontWeight="700"
              fill={PLANET_META[pt.id].color}
              className="font-mono-tech"
            >
              {tPlanetAbbr(pt.id)}
              {p.isRetrograde && pt.id !== 'Rahu' && pt.id !== 'Ketu' ? 'R' : ''}
            </text>
          </g>
        );
      })}

      {/* Center Info */}
      <text x={cx} y={cy - 10} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink-primary)" className="font-serif-display">
        {tSign(ascSign)}
      </text>
      <text x={cx} y={cy + 6} textAnchor="middle" fontSize="9.5" fill="var(--accent-sindoor)" className="font-mono-tech">
        Asc {Math.floor(chart.ascendant.degreeInSign)}°{String(Math.floor((chart.ascendant.degreeInSign % 1) * 60)).padStart(2, '0')}&apos;
      </text>
      <text x={cx} y={cy + 21} textAnchor="middle" fontSize="8.5" fill="var(--ink-muted)">
        Sidereal Ecliptic
      </text>
    </svg>
  );
};
