import { h, s } from '../ui/dom.js';
import { stagger } from '../ui/motion.js';
import { wheel, sparkline } from '../ui/charts.js';
import { AREAS, AREA_IDS, glyph } from '../areas.js';
import { buildGraph } from '../analytics/graph.js';
import { weeklyScoreSeries } from '../analytics/scores.js';

const W = 760, H = 560, C = [380, 280], R = 175;

function layout(g) {
  const pos = {}, kids = {};
  AREA_IDS.forEach((id, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / AREA_IDS.length; pos[id] = { x: C[0] + Math.cos(a) * R, y: C[1] + Math.sin(a) * R * 0.92, a }; });
  for (const n of g.nodes.filter(n => n.kind !== 'area')) (kids[n.area] ||= []).push(n);
  for (const [area, list] of Object.entries(kids)) list.forEach((n, i) => { const base = pos[area].a + (i - (list.length - 1) / 2) * 0.62; const r = 82 + (i % 2) * 22; pos[n.id] = { x: pos[area].x + Math.cos(base) * r, y: pos[area].y + Math.sin(base) * r }; });
  return pos;
}

export function render(ctx) {
  const { state, today, navigate } = ctx;
  const g = buildGraph(state, today), pos = layout(g);
  const svg = s('svg', { class: 'chart const', viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'Mapa de constelaciones: áreas, proyectos y hábitos conectados' });
  svg.append(s('defs', {}, s('filter', { id: 'glow', x: '-60%', y: '-60%', width: '220%', height: '220%' }, s('feGaussianBlur', { stdDeviation: 6, result: 'b' }), s('feMerge', {}, s('feMergeNode', { in: 'b' }), s('feMergeNode', { in: 'SourceGraphic' })))));

  const detail = h('p', { class: 'muted', role: 'status', 'aria-live': 'polite' }, 'Pasa el cursor o enfoca una estrella para ver sus conexiones.');
  const edgeEls = g.edges.map((e, i) => {
    const a = pos[e.from], b = pos[e.to];
    const el = s('path', { d: `M${a.x} ${a.y}Q${(a.x + b.x) / 2 + (b.y - a.y) * 0.12} ${(a.y + b.y) / 2 - (b.x - a.x) * 0.12} ${b.x} ${b.y}`, fill: 'none', pathLength: e.kind === 'cruce' ? null : 1,
      class: `edge ${e.kind}`, stroke: e.kind === 'cruce' ? 'var(--brass)' : e.kind === 'parent' ? 'rgba(163,165,200,.35)' : 'rgba(237,232,218,.5)', 'stroke-width': e.kind === 'cruce' ? 2.2 : e.kind === 'parent' ? 1 : 1 + Math.min(3, Math.log2(1 + e.weight)), style: { animationDelay: `${i * 40}ms` } });
    if (e.kind === 'cruce') el.setAttribute('stroke-dasharray', '5 6');
    svg.append(el); return { el, e };
  });

  const nodeEls = {};
  for (const n of g.nodes) {
    const p = pos[n.id], isArea = n.kind === 'area';
    const color = isArea ? AREAS[n.id].color : n.kind === 'habit' ? AREAS.habitos.color : n.color || AREAS.proyectos.color;
    const r = isArea ? 16 + (n.score / 100) * 12 : 7;
    const go = () => navigate(isArea ? AREAS[n.id].route : n.kind === 'habit' ? '#/habitos' : '#/proyectos');
    const node = s('g', { class: 'node', tabindex: 0, role: 'link', 'aria-label': isArea ? `${n.label}, brillo ${n.score} de 100` : `${n.kind === 'habit' ? 'Hábito' : 'Proyecto'} ${n.label}`, transform: `translate(${p.x} ${p.y})`, onclick: go, onkeydown: ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } } },
      s('circle', { r: r + (isArea ? 10 : 4), fill: color, opacity: isArea ? 0.16 : 0.12, filter: isArea ? 'url(#glow)' : null }),
      s('circle', { r, fill: color, stroke: 'var(--ink)', 'stroke-width': 2 }),
      s('text', { y: r + 16, 'text-anchor': 'middle', style: { fill: isArea ? 'var(--ivory)' : 'var(--mist)', fontSize: isArea ? '13px' : '10.5px', fontWeight: isArea ? 600 : 400 } }, n.label.length > 22 ? n.label.slice(0, 21) + '…' : n.label));
    if (isArea) { const gl = glyph(AREAS[n.id].shape, { size: 14, color: 'var(--ink)' }); gl.setAttribute('x', -7); gl.setAttribute('y', -7); node.append(gl); }
    nodeEls[n.id] = node;
    const focus = () => highlight(n.id), blur = () => highlight(null);
    node.addEventListener('pointerenter', focus); node.addEventListener('focus', focus); node.addEventListener('pointerleave', blur); node.addEventListener('blur', blur);
    svg.append(node);
  }

  function highlight(id) {
    const near = new Set(id ? [id] : []);
    if (id) for (const { e } of edgeEls) { if (e.from === id) near.add(e.to); if (e.to === id) near.add(e.from); }
    for (const [nid, el] of Object.entries(nodeEls)) el.classList.toggle('dim', !!id && !near.has(nid));
    for (const { el, e } of edgeEls) el.classList.toggle('dim', !!id && e.from !== id && e.to !== id);
    if (!id) { detail.textContent = 'Pasa el cursor o enfoca una estrella para ver sus conexiones.'; return; }
    const n = g.nodes.find(x => x.id === id), links = g.edges.filter(e => e.kind !== 'parent' && (e.from === id || e.to === id));
    const name = x => g.nodes.find(k => k.id === x).label;
    detail.textContent = `${n.label}${n.kind === 'area' ? ` · brillo ${n.score}/100` : ''}. ${links.length ? 'Conexiones: ' + links.map(e => `${name(e.from === id ? e.to : e.from)} (${e.kind === 'cruce' ? 'patrón: ' + e.label : e.label})`).join('; ') + '.' : 'Sin conexiones cruzadas todavía.'}`;
  }

  const series = weeklyScoreSeries(state, today, 8).map(w => Math.round(Object.values(w.scores).reduce((a, b) => a + b, 0) / 5));
  const hasLinks = g.edges.some(e => e.kind !== 'parent');
  const root = h('div', { class: 'stack' },
    h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Constelación'), h('p', {}, 'Cada línea es un vínculo real entre áreas; las punteadas son patrones que descubrimos en tus datos.'))),
    h('div', { class: 'cal-layout' },
      h('section', { class: 'card', 'aria-label': 'Mapa de interconexiones' }, h('div', { class: 'const-scroll' }, svg), detail, !hasLinks && h('p', { class: 'label', style: { marginTop: 'var(--s2)' } }, 'Aún no hay vínculos: asigna proyecto a tus tareas, gastos y eventos para ver cómo se conectan tus áreas.')),
      h('aside', { class: 'stack' }, h('section', { class: 'card' }, h('h2', {}, 'Brillo por área'), wheel(state.projects.length || state.habits.length ? Object.fromEntries(g.nodes.filter(n => n.kind === 'area').map(n => [n.id, n.score])) : Object.fromEntries(AREA_IDS.map(a => [a, 0])))),
        h('section', { class: 'card' }, h('h2', {}, 'Brillo en 8 semanas'), sparkline(series, { w: 240, h: 56, title: `Brillo medio de las últimas 8 semanas: ${series.join(', ')}` }), h('div', { class: 'row spread label num', style: { marginTop: '6px' } }, h('span', {}, `hace 7 sem: ${series[0]}`), h('span', {}, `esta semana: ${series.at(-1)}`))))));
  if (ctx.animate) stagger(root);
  return root;
}
