// Simple generated drawing sheets (SVG) for each unit page, so the agent can "send the drawing" in the demo.
import { UNITS } from './units.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function drawingSvg(serial, page) {
  const unit = UNITS.find((u) => u.serial === serial);
  const sheet = unit?.drawings.find((d) => d.page === Number(page));
  if (!unit || !sheet) return null;
  const W = 800;
  const H = 560;
  const comps = unit.components.slice(0, 6);
  const boxes = comps
    .map((c, i) => {
      const x = 60 + (i % 3) * 240;
      const y = 150 + Math.floor(i / 3) * 170;
      return `<g>
        <rect x="${x}" y="${y}" width="200" height="110" rx="6" fill="#fff" stroke="#1d3557" stroke-width="2"/>
        <text x="${x + 100}" y="${y + 32}" text-anchor="middle" font-size="20" font-weight="700" fill="#1d3557">${esc(c.tag)}</text>
        <foreignObject x="${x + 8}" y="${y + 42}" width="184" height="64"><div xmlns="http://www.w3.org/1999/xhtml" style="font:12px sans-serif;color:#333;text-align:center">${esc(c.item)}</div></foreignObject>
        <line x1="${x + 100}" y1="${y}" x2="${x + 100}" y2="${y - 30}" stroke="#1d3557" stroke-width="2"/>
      </g>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#f4f1ea"/>
  <rect x="10" y="10" width="${W - 20}" height="${H - 20}" fill="none" stroke="#1d3557" stroke-width="3"/>
  <text x="30" y="52" font-family="sans-serif" font-size="24" font-weight="700" fill="#1d3557">${esc(unit.model)}</text>
  <text x="30" y="80" font-family="sans-serif" font-size="15" fill="#444">Sheet ${sheet.page}: ${esc(sheet.title)}</text>
  <line x1="60" y1="120" x2="${W - 60}" y2="120" stroke="#1d3557" stroke-width="4"/>
  <text x="${W - 60}" y="112" text-anchor="end" font-family="sans-serif" font-size="13" fill="#444">${esc(unit.rating)}</text>
  <g font-family="sans-serif">${boxes}</g>
  <rect x="${W - 290}" y="${H - 80}" width="270" height="60" fill="#fff" stroke="#1d3557"/>
  <text x="${W - 280}" y="${H - 56}" font-family="sans-serif" font-size="13" fill="#1d3557">S/N ${esc(unit.serial)} · ${esc(unit.customer)}</text>
  <text x="${W - 280}" y="${H - 34}" font-family="sans-serif" font-size="12" fill="#666">DEMO DRAWING — fictional data</text>
</svg>`;
}
