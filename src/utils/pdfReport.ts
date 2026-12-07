import type { KundaliChart } from '../engine/types';
import { formatDMS } from '../engine/ephemeris';
import { buildCommercialHoroscopeReport } from '../engine/commercialReports';
import { computeAvakhadaChakra } from '../engine/dailyCosmic';

/**
 * Opens a clean, printable multi-section Kundali Booklet report window (Save as PDF via browser print).
 */
export function exportPrintableKundaliReport(chart: KundaliChart): void {
  const report = buildCommercialHoroscopeReport(chart);
  const avakhada = computeAvakhadaChakra(chart);

  const planetRows = chart.planetList
    .map(
      (p) => `
      <tr>
        <td><strong>${p.id}</strong>${p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' (R)' : ''}</td>
        <td>${p.signName}</td>
        <td>${formatDMS(p.degreeInSign)}</td>
        <td>House ${p.houseWholeSign}</td>
        <td>${p.nakshatraName} P${p.nakshatraPada}</td>
        <td>${p.dignity}</td>
      </tr>`
    )
    .join('');

  const domainHtml = report.domainReports
    .map(
      (d) => `
      <div class="section">
        <h3>${d.title} (${d.rating})</h3>
        ${d.paragraphs.map((para) => `<p>${para}</p>`).join('')}
      </div>`
    )
    .join('');

  const dashaRows = chart.vimshottariDashas
    .map(
      (d) => `
      <tr>
        <td><strong>${d.planet}</strong>${d.isCurrent ? ' (Active)' : ''}</td>
        <td>${d.startDate.toISOString().slice(0, 10)}</td>
        <td>${d.endDate.toISOString().slice(0, 10)}</td>
        <td>${d.years.toFixed(1)} yrs</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Kundali Report — ${chart.input.name}</title>
  <style>
    body { font-family: Georgia, serif; color: #162136; max-width: 820px; margin: 28px auto; padding: 0 20px; line-height: 1.55; }
    h1, h2, h3 { color: #162136; margin-bottom: 6px; }
    h1 { border-bottom: 2px solid #b03a2e; padding-bottom: 8px; }
    h2 { border-bottom: 1px solid #ddd4c3; padding-bottom: 4px; margin-top: 26px; font-size: 18px; }
    h3 { font-size: 15px; color: #b03a2e; margin-top: 16px; }
    .meta { background: #f7f3ea; padding: 12px 16px; border-radius: 8px; font-size: 13px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin: 10px 0 18px; font-family: system-ui, sans-serif; }
    th, td { border: 1px solid #ddd4c3; padding: 6px 8px; text-align: left; }
    th { background: #efe9dc; }
    .section { margin-bottom: 14px; page-break-inside: avoid; }
    @media print { body { margin: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:14px;">
    <button onclick="window.print()" style="padding:8px 16px;background:#b03a2e;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:600;">Print / Save as PDF</button>
  </div>
  <h1>Janma Kundali & Horoscope Report — ${chart.input.name}</h1>
  <div class="meta">
    <strong>Birth Date & Time:</strong> ${chart.input.date} at ${chart.input.time} ·
    <strong>Place:</strong> ${chart.input.placeName} (${chart.input.latitude.toFixed(2)}°N, ${chart.input.longitude.toFixed(2)}°E)<br/>
    <strong>Rising Sign (Lagna):</strong> ${chart.ascendant.signName} ·
    <strong>Moon Sign:</strong> ${chart.planets.Moon.signName} (${chart.planets.Moon.nakshatraName} P${chart.planets.Moon.nakshatraPada}) ·
    <strong>Ayanamsha:</strong> ${chart.ayanamshaName} (${chart.ayanamshaValue.toFixed(2)}°)
  </div>

  <h2>Avakhada Chakra & Lucky Profile</h2>
  <table>
    <tr><th>Gana</th><td>${avakhada.gana}</td><th>Nadi</th><td>${avakhada.nadi}</td><th>Yoni</th><td>${avakhada.yoni}</td></tr>
    <tr><th>Birth Paya</th><td>${avakhada.paya}</td><th>Naming Syllable</th><td>${avakhada.namakshar}</td><th>Lucky Numbers</th><td>${avakhada.luckyNumbers.join(', ')}</td></tr>
    <tr><th>Lucky Colors</th><td colspan="3">${avakhada.luckyColors.join(', ')}</td><th>Lucky Days</th><td>${avakhada.luckyDays.join(', ')}</td></tr>
  </table>

  <h2>Planetary Positions</h2>
  <table>
    <thead><tr><th>Planet</th><th>Sign</th><th>Degree</th><th>House</th><th>Birth Star</th><th>Condition</th></tr></thead>
    <tbody>${planetRows}</tbody>
  </table>

  <h2>Ascendant & Moon Sign Reports</h2>
  <div class="section">
    <h3>${report.ascendantReport.headline}</h3>
    <p>${report.ascendantReport.personalityParagraph}</p>
    <p>${report.ascendantReport.workAndAmbitionParagraph}</p>
    <p>${report.ascendantReport.loveAndFamilyParagraph}</p>
    <p>${report.ascendantReport.healthAndWellbeingParagraph}</p>
  </div>
  <div class="section">
    <h3>${report.moonAndStarReport.headline}</h3>
    <p>${report.moonAndStarReport.emotionalNatureParagraph}</p>
    <p>${report.moonAndStarReport.birthStarParagraph}</p>
  </div>

  <h2>Life Predictions by Area</h2>
  ${domainHtml}

  <h2>Vimshottari Mahadasha Timeline</h2>
  <table>
    <thead><tr><th>Chapter Planet</th><th>Start Date</th><th>End Date</th><th>Duration</th></tr></thead>
    <tbody>${dashaRows}</tbody>
  </table>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=900,height=900');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}
