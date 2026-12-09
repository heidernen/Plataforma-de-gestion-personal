import { s, h } from './dom.js';
import { addDays, weekStart, fmtLong } from '../dates.js';
import { AREAS, AREA_IDS, glyph } from '../areas.js';

// ---- tooltip compartido (capa de hover) ----
let tipEl = null;
export function hideTip() { if (tipEl) tipEl.style.display = 'none'; }
export function attachTip(node, text) {
  const show = e => { if (!tipEl) { tipEl = h('div', { class: 'tip', role: 'tooltip' }); document.body.append(tipEl); } tipEl.textContent = typeof text === 'function' ? text() : text; tipEl.style.display = 'block'; move(e); };
  const move = e => { if (!tipEl) return; const x = Math.min(e.clientX + 14, innerWidth - 250); tipEl.style.left = `${Math.max(8, x)}px`; tipEl.style.top = `${e.clientY + 16}px`; };
  const hide = () => { if (tipEl) tipEl.style.display = 'none'; };
  node.addEventListener('pointerenter', show); node.addEventListener('pointermove', move); node.addEventListener('pointerleave', hide);
}

const svg = (w, h2, title, extra = {}) => s('svg', { class: 'chart', viewBox: `0 0 ${w} ${h2}`, role: 'img', 'aria-label': title, ...extra }, s('title', {}, title));
const trunc = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

export function sparkline(values, { color = 'var(--brass)', w = 160, h: hh = 40, title = 'Tendencia' } = {}) {
  const el = svg(w, hh, title, { style: { width: `${w}px`, maxWidth: '100%', flex: 'none' } });
  if (!values.length) return el;
  const max = Math.max(...values), min = Math.min(...values), span = max - min || 1, pad = 3;
  const pts = values.map((v, i) => [pad + (i * (w - pad * 2)) / Math.max(1, values.length - 1), hh - pad - ((v - min) / span) * (hh - pad * 2)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  el.append(s('path', { d: `${d}L${pts.at(-1)[0]} ${hh}L${pts[0][0]} ${hh}Z`, fill: color, opacity: .12, class: 'fade-in' }),
    s('path', { d, fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, class: 'draw' }),
    s('circle', { cx: pts.at(-1)[0], cy: pts.at(-1)[1], r: 3.5, fill: color, stroke: 'var(--ink)', 'stroke-width': 2 }));
  return el;
}

export function heatmap(dates, endIso, weeks = 26, { color = 'var(--brass)', title = 'Actividad', onToggle = null } = {}) {
  const cell = 11, gap = 3, W = weeks * (cell + gap), H = 7 * (cell + gap);
  const el = svg(W, H, title);
  const start = addDays(weekStart(endIso), -7 * (weeks - 1));
  for (let c = 0; c < weeks; c++) for (let r = 0; r < 7; r++) {
    const d = addDays(start, c * 7 + r); if (d > endIso) continue;
    const on = dates.has(d);
    const rect = s('rect', { x: c * (cell + gap), y: r * (cell + gap), width: cell, height: cell, rx: 3, fill: on ? color : 'rgba(255,255,255,.07)', class: 'fade-in', style: { animationDelay: `${c * 18}ms`, cursor: onToggle ? 'pointer' : 'default' }, onclick: onToggle ? () => onToggle(d) : null }, s('title', {}, `${fmtLong(d)}: ${on ? 'hecho' : 'sin registro'}`));
    el.append(rect); attachTip(rect, `${fmtLong(d)}: ${on ? 'hecho' : 'sin registro'}`);
  }
  return el;
}

export function ring(pct, { label = '', color = 'var(--brass)', size = 96, title } = {}) {
  const p = Math.max(0, Math.min(100, pct));
  const el = svg(100, 100, title || `${label} ${Math.round(p)}%`, { width: size, height: size, style: { width: `${size}px`, height: `${size}px` } });
  el.append(s('circle', { cx: 50, cy: 50, r: 42, fill: 'none', stroke: 'rgba(255,255,255,.09)', 'stroke-width': 8 }),
    s('circle', { cx: 50, cy: 50, r: 42, fill: 'none', stroke: color, 'stroke-width': 8, 'stroke-linecap': 'round', pathLength: 100, transform: 'rotate(-90 50 50)', style: { strokeDasharray: `${p} 100`, '--ring': p, animation: 'ringin 1.2s var(--ease) both' } }),
    s('text', { x: 50, y: label ? 52 : 57, 'text-anchor': 'middle', style: { fill: 'var(--ivory)', font: '600 22px var(--font-display)' } }, `${Math.round(p)}`));
  if (label) el.append(s('text', { x: 50, y: 68, 'text-anchor': 'middle', style: { fontSize: '9px' } }, label));
  return el;
}

export function flowRiver(series, { currency = '$' } = {}) {
  const W = 640, H = 200, L = 40, B = 24, T = 10, R = 8;
  const el = svg(W, H, 'Flujo diario de gastos e ingresos');
  if (!series.length) return el;
  const max = Math.max(1, ...series.map(d => d.expense)); const x = i => L + (i * (W - L - R)) / Math.max(1, series.length - 1); const y = v => T + (1 - v / max) * (H - T - B);
  for (let i = 0; i <= 3; i++) { const v = (max * i) / 3, yy = y(v); el.append(s('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: 'grid-line' }), s('text', { x: L - 6, y: yy + 3, 'text-anchor': 'end' }, `${currency}${Math.round(v).toLocaleString('es-MX')}`)); }
  const d = series.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.expense).toFixed(1)}`).join('');
  el.append(s('path', { d: `${d}L${x(series.length - 1)} ${H - B}L${x(0)} ${H - B}Z`, fill: 'var(--a-habitos)', opacity: .14, class: 'fade-in' }),
    s('path', { d, fill: 'none', stroke: 'var(--a-habitos)', 'stroke-width': 2, 'stroke-linejoin': 'round', pathLength: 1, class: 'draw' }));
  series.forEach((p, i) => {
    if (p.income > 0) { const c = s('circle', { cx: x(i), cy: y(Math.min(max, p.income)), r: 6, fill: 'var(--a-finanzas)', stroke: 'var(--ink)', 'stroke-width': 2, class: 'fade-in' }, s('title', {}, `${fmtLong(p.date)}: ingreso ${currency}${Math.round(p.income).toLocaleString('es-MX')}`)); el.append(c); attachTip(c, `${fmtLong(p.date)}: ingreso ${currency}${Math.round(p.income).toLocaleString('es-MX')}`); }
    const hit = s('rect', { x: x(i) - (W - L - R) / series.length / 2, y: T, width: (W - L - R) / series.length, height: H - T - B, fill: 'transparent' });
    el.append(hit); attachTip(hit, `${fmtLong(p.date)}: gasto ${currency}${Math.round(p.expense).toLocaleString('es-MX')}`);
  });
  const step = Math.max(1, Math.ceil(series.length / 6));
  series.forEach((p, i) => { if (i % step === 0) el.append(s('text', { x: x(i), y: H - 6, 'text-anchor': 'middle' }, p.date.slice(8))); });
  return el;
}

export function wheel(scores, { size = 280 } = {}) {
  const C = 140, R = 92, el = svg(280, 280, 'Brillo por área: ' + AREA_IDS.map(a => `${AREAS[a].label} ${scores[a] ?? 0}`).join(', '), { style: { maxWidth: `${size}px`, margin: '0 auto' } });
  const ang = i => -Math.PI / 2 + (i * 2 * Math.PI) / AREA_IDS.length, pt = (i, r) => [C + Math.cos(ang(i)) * r, C + Math.sin(ang(i)) * r];
  for (const f of [.25, .5, .75, 1]) el.append(s('polygon', { points: AREA_IDS.map((_, i) => pt(i, R * f).join(',')).join(' '), fill: 'none', stroke: 'rgba(255,255,255,.08)' }));
  AREA_IDS.forEach((_, i) => el.append(s('line', { x1: C, y1: C, x2: pt(i, R)[0], y2: pt(i, R)[1], stroke: 'rgba(255,255,255,.08)' })));
  el.append(s('polygon', { points: AREA_IDS.map((a, i) => pt(i, (R * (scores[a] || 0)) / 100).join(',')).join(' '), fill: 'rgba(233,196,106,.18)', stroke: 'var(--brass)', 'stroke-width': 2, 'stroke-linejoin': 'round', class: 'fade-in' }));
  AREA_IDS.forEach((a, i) => {
    const [px, py] = pt(i, (R * (scores[a] || 0)) / 100), [lx, ly] = pt(i, R + 24);
    const dot = s('circle', { cx: px, cy: py, r: 5, fill: AREAS[a].color, stroke: 'var(--ink)', 'stroke-width': 2 }, s('title', {}, `${AREAS[a].label}: ${scores[a] ?? 0}/100`));
    el.append(dot); attachTip(dot, `${AREAS[a].label}: ${scores[a] ?? 0}/100`);
    const g = glyph(AREAS[a].shape, { size: 14, color: AREAS[a].color }); g.setAttribute('x', lx - 7); g.setAttribute('y', ly - 15);
    el.append(g, s('text', { x: lx, y: ly + 10, 'text-anchor': 'middle', style: { fill: 'var(--ivory)' } }, `${AREAS[a].label} ${scores[a] ?? 0}`));
  });
  return el;
}

export function bars(items, { currency = '', unit = '', width = 420 } = {}) {
  const W = width, rowH = 30, L = Math.round(W * 0.27), V = Math.round(W * 0.2), H = Math.max(rowH, items.length * rowH);
  const el = svg(W, H, 'Gráfico de barras');
  const max = Math.max(1, ...items.map(i => i.value));
  items.forEach((it, i) => {
    const y = i * rowH, bw = Math.max(2, ((W - L - V) * it.value) / max);
    const r = s('rect', { x: L, y: y + 8, width: bw, height: 12, rx: 4, fill: it.color || 'var(--brass)', style: { transformOrigin: `${L}px 0`, animation: 'grow 1s var(--ease) both', animationDelay: `${i * 60}ms`, transformBox: 'fill-box' } }, s('title', {}, `${it.label}: ${currency}${Math.round(it.value).toLocaleString('es-MX')}${unit}`));
    el.append(s('text', { x: 0, y: y + 19, style: { fill: 'var(--ivory)' } }, trunc(it.label, W < 340 ? 11 : 16)), r, s('text', { x: W, y: y + 19, 'text-anchor': 'end', style: { fill: 'var(--ivory)' } }, `${currency}${Math.round(it.value).toLocaleString('es-MX')}${unit}`));
    attachTip(r, `${it.label}: ${currency}${Math.round(it.value).toLocaleString('es-MX')}${unit}`);
  });
  return el;
}
