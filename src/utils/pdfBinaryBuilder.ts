/**
 * Zero-dependency, spec-compliant PDF 1.4 binary writer for browser & Node.js.
 * Produces compact, searchable, single-file `.pdf` bytes with complete xref table,
 * trailer, startxref, and `%%EOF` — reliably readable by pypdf, pdfplumber,
 * pdftotext, Chrome, Preview, and Adobe Reader.
 */

export type PdfFontKey = 'F1' | 'F2' | 'F3';

const PAGE_W = 595.28; // A4 width in points
const PAGE_H = 841.89; // A4 height in points
const MARGIN_X = 38;
const MARGIN_TOP = 44;
const MARGIN_BOTTOM = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const SYMBOL_MAP: Record<string, string> = {
  '\u00b0': ' deg',
  '\u2014': '-',
  '\u2013': '-',
  '\u2212': '-',
  '\u2018': "'",
  '\u2019': "'",
  '\u201c': '"',
  '\u201d': '"',
  '\u00b7': '|',
  '\u2022': '*',
  '\u2192': '->',
  '\u2190': '<-',
  '\u2191': '^',
  '\u2193': 'v',
  '\u25c8': '*',
  '\u2605': '*',
  '\u2265': '>=',
  '\u2264': '<=',
  '\u00d7': 'x',
  '\u00a0': ' ',
  '\u2026': '...',
  '\u2609': 'Su',
  '\u263d': 'Mo',
  '\u2642': 'Ma',
  '\u263f': 'Me',
  '\u2643': 'Ju',
  '\u2640': 'Ve',
  '\u2644': 'Sa',
  '\u260a': 'Ra',
  '\u260b': 'Ke',
};

export function sanitizePdfText(input: unknown): string {
  const raw = String(input ?? '');
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (SYMBOL_MAP[ch] !== undefined) {
      out += SYMBOL_MAP[ch];
      continue;
    }
    const code = ch.charCodeAt(0);
    if (code === 10 || code === 13 || code === 9) {
      out += ' ';
    } else if (code >= 0x20 && code <= 0x7e) {
      out += ch;
    } else if (code >= 0x00c0 && code <= 0x00ff) {
      // Strip diacritics cleanly where possible
      const stripped = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
      out += /^[\x20-\x7e]+$/.test(stripped) ? stripped : ' ';
    }
    // Non-Latin scripts not representable in Type1 WinAnsi are skipped cleanly
  }
  return out.replace(/\s+/g, ' ').trim();
}

function escapePdfLiteral(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function encodePdfRunLength(raw: Uint8Array): Uint8Array {
  const out: number[] = [];
  let i = 0;
  while (i < raw.length) {
    // Check for run of identical bytes
    let runLen = 1;
    while (i + runLen < raw.length && runLen < 128 && raw[i + runLen] === raw[i]) {
      runLen++;
    }
    if (runLen >= 2) {
      out.push(257 - runLen);
      out.push(raw[i]);
      i += runLen;
    } else {
      const litStart = i;
      let litLen = 0;
      while (i < raw.length && litLen < 128) {
        if (i + 1 < raw.length && raw[i] === raw[i + 1]) break;
        i++;
        litLen++;
      }
      out.push(litLen - 1);
      for (let k = 0; k < litLen; k++) {
        out.push(raw[litStart + k]);
      }
    }
  }
  out.push(128); // EOD
  return new Uint8Array(out);
}

function containsNonLatin(text: string): boolean {
  return /[^\x00-\xff]/.test(text);
}

function uint8ToBinaryString(bytes: Uint8Array): string {
  const CHUNK = 0x8000;
  let result = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    result += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return result;
}

function rasterizeUnicodeStripMask(
  text: string,
  fontPt: number,
  bold: boolean,
  maxWidthPt: number
): { widthPx: number; heightPx: number; rleBytes: Uint8Array; drawWidthPt: number; drawHeightPt: number } | null {
  if (typeof document === 'undefined') return null;
  const trimmed = text.trim();
  if (!trimmed) return null;

  const scale = 2;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontWeight = bold ? '600' : '400';
  const pxFont = Math.round(fontPt * scale * 1.12);
  const family =
    '"Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Telugu", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Bengali", system-ui, sans-serif';
  ctx.font = `${fontWeight} ${pxFont}px ${family}`;

  const measuredW = Math.ceil(ctx.measureText(trimmed).width) + 4;
  const maxPxW = Math.max(24, Math.floor(maxWidthPt * scale));
  const widthPx = Math.min(maxPxW, Math.max(8, measuredW));
  const heightPx = Math.max(12, Math.ceil(pxFont * 1.45));

  canvas.width = widthPx;
  canvas.height = heightPx;

  const ctx2 = canvas.getContext('2d');
  if (!ctx2) return null;
  ctx2.clearRect(0, 0, widthPx, heightPx);
  ctx2.fillStyle = '#000000';
  ctx2.textBaseline = 'middle';
  const fitScale = measuredW > maxPxW ? maxPxW / measuredW : 1;
  ctx2.font = `${fontWeight} ${Math.max(10, Math.floor(pxFont * fitScale))}px ${family}`;
  ctx2.fillText(trimmed, 1, heightPx / 2 + 1);

  const img = ctx2.getImageData(0, 0, widthPx, heightPx).data;
  const rowBytes = Math.ceil(widthPx / 8);
  const packed = new Uint8Array(rowBytes * heightPx);
  let hasInk = false;

  for (let y = 0; y < heightPx; y++) {
    for (let x = 0; x < widthPx; x++) {
      const alpha = img[(y * widthPx + x) * 4 + 3];
      if (alpha > 72) {
        hasInk = true;
        packed[y * rowBytes + (x >> 3)] |= 1 << (7 - (x & 7));
      }
    }
  }
  if (!hasInk) return null;

  return {
    widthPx,
    heightPx,
    rleBytes: encodePdfRunLength(packed),
    drawWidthPt: widthPx / scale,
    drawHeightPt: heightPx / scale,
  };
}

function wrapText(text: string, fontSize: number, maxWidth: number, bold = false): string[] {
  const raw = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!raw) return [];
  if (containsNonLatin(raw)) {
    const approxCharW = fontSize * (bold ? 0.68 : 0.62);
    const maxChars = Math.max(8, Math.floor(maxWidth / approxCharW));
    const words = raw.split(' ');
    const out: string[] = [];
    let cur = '';
    for (const w of words) {
      if (!cur) cur = w;
      else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
      else {
        out.push(cur);
        cur = w;
      }
    }
    if (cur) out.push(cur);
    return out;
  }
  const clean = sanitizePdfText(raw);
  if (!clean) return [];
  const avgCharW = fontSize * (bold ? 0.56 : 0.51);
  const maxChars = Math.max(8, Math.floor(maxWidth / avgCharW));
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length <= maxChars) {
        current = word;
      } else {
        // Hard wrap overly long token
        for (let k = 0; k < word.length; k += maxChars) {
          lines.push(word.slice(k, k + maxChars));
        }
      }
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let k = 0; k < word.length; k += maxChars) {
          const slice = word.slice(k, k + maxChars);
          if (k + maxChars < word.length) lines.push(slice);
          else current = slice;
        }
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

export class PdfDocumentBuilder {
  private pages: string[][] = [[]];
  private imageMasks: Array<{
    name: string;
    widthPx: number;
    heightPx: number;
    rleBytes: Uint8Array;
  }> = [];
  private cursorY = PAGE_H - MARGIN_TOP;
  private docTitle: string;
  private footerLeft: string;

  constructor(title = 'Jyotish Siddhanta Horoscope Report', footerLeft = 'Jyotish Siddhanta') {
    this.docTitle = sanitizePdfText(title);
    this.footerLeft = sanitizePdfText(footerLeft);
  }

  private get stream(): string[] {
    return this.pages[this.pages.length - 1];
  }

  public addPage(): void {
    this.pages.push([]);
    this.cursorY = PAGE_H - MARGIN_TOP;
  }

  public ensureSpace(neededHeight: number): void {
    if (this.cursorY - neededHeight < MARGIN_BOTTOM) {
      this.addPage();
    }
  }

  public getCursorY(): number {
    return this.cursorY;
  }

  public setCursorY(y: number): void {
    this.cursorY = y;
  }

  public addGap(pts: number): void {
    this.cursorY -= pts;
    if (this.cursorY < MARGIN_BOTTOM) {
      this.addPage();
    }
  }

  public drawTextAt(
    x: number,
    y: number,
    text: string,
    opts: {
      font?: PdfFontKey;
      size?: number;
      colorRgb?: [number, number, number];
      align?: 'left' | 'center' | 'right';
      maxWidth?: number;
    } = {}
  ): void {
    const rawStr = String(text ?? '').replace(/\s+/g, ' ').trim();
    if (!rawStr) return;
    const font = opts.font ?? 'F1';
    const size = opts.size ?? 9.5;
    const [r, g, b] = opts.colorRgb ?? [0.12, 0.16, 0.23];

    if (containsNonLatin(rawStr)) {
      const strip = rasterizeUnicodeStripMask(rawStr, size, font === 'F2', opts.maxWidth ?? CONTENT_W);
      if (strip) {
        const imgName = `Im${this.imageMasks.length + 1}`;
        this.imageMasks.push({
          name: imgName,
          widthPx: strip.widthPx,
          heightPx: strip.heightPx,
          rleBytes: strip.rleBytes,
        });
        let drawX = x;
        if (opts.align === 'center') drawX = x - strip.drawWidthPt / 2;
        else if (opts.align === 'right') drawX = x - strip.drawWidthPt;
        const imgBottom = y - strip.drawHeightPt * 0.24;
        this.stream.push(
          `q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${strip.drawWidthPt.toFixed(2)} 0 0 ${strip.drawHeightPt.toFixed(2)} ${drawX.toFixed(2)} ${imgBottom.toFixed(2)} cm /${imgName} Do Q`
        );
        return;
      }
    }

    const clean = sanitizePdfText(rawStr);
    if (!clean) return;
    const approxW = clean.length * size * (font === 'F2' ? 0.55 : 0.50);
    let drawX = x;
    if (opts.align === 'center') drawX = x - approxW / 2;
    else if (opts.align === 'right') drawX = x - approxW;

    this.stream.push(
      `BT /${font} ${size.toFixed(2)} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${drawX.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfLiteral(clean)}) Tj ET`
    );
  }

  public drawRect(
    x: number,
    yTop: number,
    w: number,
    h: number,
    opts: {
      fillRgb?: [number, number, number];
      strokeRgb?: [number, number, number];
      lineWidth?: number;
    } = {}
  ): void {
    const yBottom = yTop - h;
    const ops: string[] = ['q'];
    if (opts.lineWidth) ops.push(`${opts.lineWidth.toFixed(2)} w`);
    if (opts.fillRgb) ops.push(`${opts.fillRgb.map((c) => c.toFixed(3)).join(' ')} rg`);
    if (opts.strokeRgb) ops.push(`${opts.strokeRgb.map((c) => c.toFixed(3)).join(' ')} RG`);
    ops.push(`${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (opts.fillRgb && opts.strokeRgb) ops.push('B');
    else if (opts.fillRgb) ops.push('f');
    else ops.push('S');
    ops.push('Q');
    this.stream.push(ops.join(' '));
  }

  public drawLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    rgb: [number, number, number] = [0.7, 0.45, 0.15],
    width = 0.8
  ): void {
    this.stream.push(
      `q ${width.toFixed(2)} w ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`
    );
  }

  public addDocumentHeader(title: string, subtitle: string, metaRows: Array<[string, string]>): void {
    const h = 44 + Math.ceil(metaRows.length / 2) * 15;
    this.ensureSpace(h + 10);
    this.drawRect(MARGIN_X, this.cursorY, CONTENT_W, h, {
      fillRgb: [0.98, 0.97, 0.94],
      strokeRgb: [0.71, 0.33, 0.04],
      lineWidth: 1.2,
    });
    this.drawTextAt(MARGIN_X + 12, this.cursorY - 17, subtitle.toUpperCase(), {
      font: 'F2',
      size: 7.5,
      colorRgb: [0.71, 0.33, 0.04],
    });
    this.drawTextAt(MARGIN_X + 12, this.cursorY - 34, title, {
      font: 'F2',
      size: 16,
      colorRgb: [0.06, 0.09, 0.16],
    });
    let rowY = this.cursorY - 50;
    const halfW = (CONTENT_W - 24) / 2;
    metaRows.forEach(([k, v], idx) => {
      const colX = MARGIN_X + 12 + (idx % 2) * halfW;
      this.drawTextAt(colX, rowY, `${k}: ${v}`, {
        font: 'F1',
        size: 8.5,
        colorRgb: [0.2, 0.25, 0.33],
      });
      if (idx % 2 === 1) rowY -= 14;
    });
    this.cursorY -= h + 12;
  }

  public addChapterHeading(text: string): void {
    this.ensureSpace(44);
    this.cursorY -= 6;
    this.drawTextAt(MARGIN_X, this.cursorY - 14, text, {
      font: 'F2',
      size: 13,
      colorRgb: [0.57, 0.25, 0.05],
    });
    this.drawLine(MARGIN_X, this.cursorY - 19, MARGIN_X + CONTENT_W, this.cursorY - 19, [0.8, 0.65, 0.45], 0.9);
    this.cursorY -= 28;
  }

  public addSubheading(text: string): void {
    this.ensureSpace(28);
    this.drawTextAt(MARGIN_X, this.cursorY - 12, text, {
      font: 'F2',
      size: 10.5,
      colorRgb: [0.08, 0.12, 0.2],
    });
    this.cursorY -= 19;
  }

  public addCallout(label: string, text: string): void {
    const full = `${label}: ${text}`;
    const lines = wrapText(full, 8.8, CONTENT_W - 20);
    if (lines.length === 0) return;
    const boxH = lines.length * 12 + 12;
    this.ensureSpace(boxH + 6);
    this.drawRect(MARGIN_X, this.cursorY, CONTENT_W, boxH, {
      fillRgb: [1.0, 0.98, 0.92],
      strokeRgb: [0.85, 0.47, 0.02],
      lineWidth: 0.7,
    });
    let y = this.cursorY - 15;
    for (const line of lines) {
      this.drawTextAt(MARGIN_X + 10, y, line, { font: 'F1', size: 8.8, colorRgb: [0.27, 0.1, 0.01] });
      y -= 12;
    }
    this.cursorY -= boxH + 8;
  }

  public addParagraph(text: string, opts: { boldPrefix?: string; size?: number } = {}): void {
    const size = opts.size ?? 9.2;
    const full = opts.boldPrefix ? `${opts.boldPrefix}: ${text}` : text;
    const lines = wrapText(full, size, CONTENT_W);
    if (lines.length === 0) return;
    const lineH = size + 3.5;
    for (const line of lines) {
      this.ensureSpace(lineH + 2);
      this.drawTextAt(MARGIN_X, this.cursorY - size, line, {
        font: 'F1',
        size,
        colorRgb: [0.15, 0.2, 0.28],
      });
      this.cursorY -= lineH;
    }
    this.cursorY -= 4;
  }

  public addTable(
    headers: string[],
    rows: Array<Array<string | number>>,
    colWidthsPct: number[]
  ): void {
    const colWidths = colWidthsPct.map((pct) => (pct / 100) * CONTENT_W);
    const fontSize = 8.0;
    const lineH = 10.5;
    const padX = 4;
    const padY = 4;

    const renderHeader = () => {
      const headerH = 18;
      this.ensureSpace(headerH + 16);
      this.drawRect(MARGIN_X, this.cursorY, CONTENT_W, headerH, {
        fillRgb: [0.94, 0.96, 0.98],
        strokeRgb: [0.75, 0.8, 0.86],
        lineWidth: 0.6,
      });
      let cx = MARGIN_X;
      headers.forEach((h, i) => {
        const lines = wrapText(h, fontSize, colWidths[i] - padX * 2, true);
        this.drawTextAt(cx + padX, this.cursorY - 12, lines[0] || h, {
          font: 'F2',
          size: fontSize,
          colorRgb: [0.06, 0.09, 0.16],
        });
        if (i > 0) {
          this.drawLine(cx, this.cursorY, cx, this.cursorY - headerH, [0.78, 0.82, 0.88], 0.5);
        }
        cx += colWidths[i];
      });
      this.cursorY -= headerH;
    };

    renderHeader();

    for (const row of rows) {
      const wrappedCells = row.map((cell, i) =>
        wrapText(String(cell ?? ''), fontSize, colWidths[i] - padX * 2)
      );
      const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length));
      const rowH = maxLines * lineH + padY * 2;
      if (this.cursorY - rowH < MARGIN_BOTTOM) {
        this.addPage();
        renderHeader();
      }
      this.drawRect(MARGIN_X, this.cursorY, CONTENT_W, rowH, {
        strokeRgb: [0.82, 0.85, 0.9],
        lineWidth: 0.5,
      });
      let cx = MARGIN_X;
      wrappedCells.forEach((lines, i) => {
        if (i > 0) {
          this.drawLine(cx, this.cursorY, cx, this.cursorY - rowH, [0.85, 0.88, 0.92], 0.45);
        }
        let ty = this.cursorY - padY - 8;
        for (const l of lines) {
          this.drawTextAt(cx + padX, ty, l, {
            font: i === 0 ? 'F2' : 'F1',
            size: fontSize,
            colorRgb: [0.15, 0.2, 0.28],
          });
          ty -= lineH;
        }
        cx += colWidths[i];
      });
      this.cursorY -= rowH;
    }
    this.cursorY -= 8;
  }

  /**
   * Draws two side-by-side Kundali diamond or South Indian square charts cleanly in PDF vectors.
   */
  public addChartPair(
    left: { title: string; ascSignIndex: number; tokensBySign: Map<number, string[]> },
    right: { title: string; ascSignIndex: number; tokensBySign: Map<number, string[]> } | null,
    style: 'north' | 'south' | 'east' | 'wheel'
  ): void {
    const boxSize = 230;
    this.ensureSpace(boxSize + 24);
    const topY = this.cursorY;
    const leftX = MARGIN_X + 12;
    const rightX = MARGIN_X + CONTENT_W - boxSize - 12;

    this.drawSingleChart(leftX, topY, boxSize, left.title, left.ascSignIndex, left.tokensBySign, style);
    if (right) {
      this.drawSingleChart(rightX, topY, boxSize, right.title, right.ascSignIndex, right.tokensBySign, style);
    }
    this.cursorY = topY - boxSize - 18;
  }

  private drawSingleChart(
    x: number,
    yTop: number,
    s: number,
    title: string,
    ascSign: number,
    tokensBySign: Map<number, string[]>,
    style: 'north' | 'south' | 'east' | 'wheel'
  ): void {
    this.drawRect(x, yTop, s, s, {
      fillRgb: [1.0, 0.99, 0.97],
      strokeRgb: [0.71, 0.33, 0.04],
      lineWidth: 1.2,
    });
    const yBot = yTop - s;
    const mx = x + s / 2;
    const my = yTop - s / 2;

    if (style === 'south') {
      const cell = s / 4;
      for (let i = 1; i <= 3; i++) {
        this.drawLine(x + i * cell, yTop, x + i * cell, yBot, [0.75, 0.45, 0.1], 0.7);
        this.drawLine(x, yTop - i * cell, x + s, yTop - i * cell, [0.75, 0.45, 0.1], 0.7);
      }
      // Clear inner 2x2 rectangle
      this.drawRect(x + cell, yTop - cell, cell * 2, cell * 2, {
        fillRgb: [1.0, 0.99, 0.97],
        strokeRgb: [0.75, 0.45, 0.1],
        lineWidth: 0.9,
      });
      this.drawTextAt(mx, my + 4, title, { font: 'F2', size: 8.5, align: 'center', colorRgb: [0.47, 0.21, 0.06] });

      const SOUTH_CELLS: Record<number, [number, number]> = {
        11: [0, 0], 0: [1, 0], 1: [2, 0], 2: [3, 0],
        3: [3, 1], 4: [3, 2], 5: [3, 3], 6: [2, 3],
        7: [1, 3], 8: [0, 3], 9: [0, 2], 10: [0, 1],
      };
      const SHORT = ['Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir', 'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'];
      for (let signIdx = 0; signIdx < 12; signIdx++) {
        const [col, row] = SOUTH_CELLS[signIdx];
        const cx = x + col * cell;
        const cyTop = yTop - row * cell;
        this.drawTextAt(cx + 3, cyTop - 10, `${SHORT[signIdx]}${signIdx === ascSign ? '*' : ''}`, {
          font: 'F2',
          size: 6.5,
          colorRgb: signIdx === ascSign ? [0.75, 0.2, 0.05] : [0.4, 0.4, 0.45],
        });
        const items = tokensBySign.get(signIdx) ?? [];
        items.slice(0, 4).forEach((t, idx) => {
          this.drawTextAt(cx + cell / 2, cyTop - 21 - idx * 8.5, t, {
            font: 'F1',
            size: 6.5,
            align: 'center',
          });
        });
      }
    } else {
      // North Indian Diamond chart geometry
      this.drawLine(x, yTop, x + s, yBot, [0.75, 0.45, 0.1], 0.8);
      this.drawLine(x + s, yTop, x, yBot, [0.75, 0.45, 0.1], 0.8);
      this.drawLine(mx, yTop, x, my, [0.75, 0.45, 0.1], 0.8);
      this.drawLine(x, my, mx, yBot, [0.75, 0.45, 0.1], 0.8);
      this.drawLine(mx, yBot, x + s, my, [0.75, 0.45, 0.1], 0.8);
      this.drawLine(x + s, my, mx, yTop, [0.75, 0.45, 0.1], 0.8);

      // House normalized offsets from center (fx in [0..1] rightwards, fy in [0..1] upwards from bottom)
      const HOUSES = [
        { h: 1, px: 0.5, py: 0.74, sx: 0.5, sy: 0.56 },
        { h: 2, px: 0.25, py: 0.89, sx: 0.25, sy: 0.79 },
        { h: 3, px: 0.11, py: 0.75, sx: 0.20, sy: 0.74 },
        { h: 4, px: 0.25, py: 0.50, sx: 0.43, sy: 0.50 },
        { h: 5, px: 0.11, py: 0.25, sx: 0.20, sy: 0.25 },
        { h: 6, px: 0.25, py: 0.11, sx: 0.25, sy: 0.20 },
        { h: 7, px: 0.50, py: 0.26, sx: 0.50, sy: 0.42 },
        { h: 8, px: 0.75, py: 0.11, sx: 0.75, sy: 0.20 },
        { h: 9, px: 0.89, py: 0.25, sx: 0.80, sy: 0.25 },
        { h: 10, px: 0.75, py: 0.50, sx: 0.57, sy: 0.50 },
        { h: 11, px: 0.89, py: 0.75, sx: 0.80, sy: 0.74 },
        { h: 12, px: 0.75, py: 0.89, sx: 0.75, sy: 0.79 },
      ];
      for (const hc of HOUSES) {
        const signIdx = (ascSign + hc.h - 1) % 12;
        this.drawTextAt(x + hc.sx * s, yBot + hc.sy * s, `${signIdx + 1}${hc.h === 1 ? '*' : ''}`, {
          font: 'F2',
          size: 6.5,
          align: 'center',
          colorRgb: [0.58, 0.25, 0.05],
        });
        const items = tokensBySign.get(signIdx) ?? [];
        const baseOffset = ((Math.min(items.length, 4) - 1) * 8) / 2;
        items.slice(0, 4).forEach((t, idx) => {
          this.drawTextAt(x + hc.px * s, yBot + hc.py * s + baseOffset - idx * 8.2, t, {
            font: 'F1',
            size: 6.6,
            align: 'center',
          });
        });
      }
    }

    this.drawTextAt(mx, yBot - 11, title, {
      font: 'F2',
      size: 8.2,
      align: 'center',
      colorRgb: [0.47, 0.21, 0.06],
    });
  }

  public build(): Uint8Array {
    const totalPages = this.pages.length;
    const finalizedStreams = this.pages.map((cmds, idx) => {
      const footerLines = [
        `q 0.5 w 0.82 0.85 0.9 RG ${MARGIN_X} 28 m ${PAGE_W - MARGIN_X} 28 l S Q`,
        `BT /F1 7.80 Tf 0.40 0.45 0.55 rg 1 0 0 1 ${MARGIN_X} 17 Tm (${escapePdfLiteral(this.footerLeft)}) Tj ET`,
        `BT /F1 7.80 Tf 0.40 0.45 0.55 rg 1 0 0 1 ${PAGE_W - MARGIN_X - 58} 17 Tm (${escapePdfLiteral(`Page ${idx + 1} of ${totalPages}`)}) Tj ET`,
      ];
      return [...cmds, ...footerLines].join('\n');
    });

    const parts: string[] = [];
    const objBodies: string[] = [];

    // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold, 5: F3 Courier, 6: Info
    const firstPageObj = 7;
    const firstImgObj = firstPageObj + totalPages * 2;
    const pageIds: number[] = [];
    for (let i = 0; i < totalPages; i++) {
      pageIds.push(firstPageObj + i * 2);
    }

    const xobjectEntries = this.imageMasks.map(
      (im, idx) => `/${im.name} ${firstImgObj + idx} 0 R`
    );
    const xobjectDict = xobjectEntries.length > 0 ? ` /XObject << ${xobjectEntries.join(' ')} >>` : '';

    objBodies[1] = `<< /Type /Catalog /Pages 2 0 R >>`;
    objBodies[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${totalPages} >>`;
    objBodies[3] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`;
    objBodies[4] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`;
    objBodies[5] = `<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>`;
    objBodies[6] = `<< /Title (${escapePdfLiteral(this.docTitle)}) /Creator (Jyotish Siddhanta) /Producer (Jyotish Siddhanta PDF Engine) >>`;

    for (let i = 0; i < totalPages; i++) {
      const pageObjId = firstPageObj + i * 2;
      const contentObjId = pageObjId + 1;
      const streamStr = finalizedStreams[i];
      const streamByteLen = streamStr.length;

      objBodies[pageObjId] =
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >>${xobjectDict} >> /Contents ${contentObjId} 0 R >>`;

      objBodies[contentObjId] = `<< /Length ${streamByteLen} >>\nstream\n${streamStr}\nendstream`;
    }

    this.imageMasks.forEach((im, idx) => {
      const imgObjId = firstImgObj + idx;
      const binStr = uint8ToBinaryString(im.rleBytes);
      objBodies[imgObjId] =
        `<< /Type /XObject /Subtype /Image /Width ${im.widthPx} /Height ${im.heightPx} ` +
        `/ImageMask true /BitsPerComponent 1 /Decode [1 0] /Filter /RunLengthDecode /Length ${im.rleBytes.length} >>\n` +
        `stream\n${binStr}\nendstream`;
    });

    const totalObjects = objBodies.length; // 1..N-1 + obj 0
    const offsets: number[] = new Array(totalObjects).fill(0);
    let byteOffset = 0;

    // Each code unit in `parts` is <= 0xFF and emitted as exactly 1 byte below, so str.length === exact byte length.
    const pushChunk = (str: string) => {
      parts.push(str);
      byteOffset += str.length;
    };

    pushChunk('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    for (let id = 1; id < totalObjects; id++) {
      offsets[id] = byteOffset;
      pushChunk(`${id} 0 obj\n${objBodies[id]}\nendobj\n`);
    }

    const xrefOffset = byteOffset;
    pushChunk(`xref\n0 ${totalObjects}\n`);
    pushChunk(`0000000000 65535 f \n`);
    for (let id = 1; id < totalObjects; id++) {
      pushChunk(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    }

    pushChunk(
      `trailer\n<< /Size ${totalObjects} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    );

    const fullStr = parts.join('');
    // Encode single-byte ISO-8859-1 / ASCII binary carefully (%... binary comment uses exact bytes)
    const bytes = new Uint8Array(fullStr.length);
    for (let i = 0; i < fullStr.length; i++) {
      bytes[i] = fullStr.charCodeAt(i) & 0xff;
    }
    return bytes;
  }
}
