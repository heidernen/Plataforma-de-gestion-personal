import { createStore } from './store.js';
import { today, fmtLong } from './dates.js';
import { h } from './ui/dom.js';
import { startSky } from './ui/sky.js';
import { reduced } from './ui/motion.js';
import { glyph, AREAS } from './areas.js';
import { reviewPending } from './analytics/reviews.js';

const NAV = [
  { key: 'hoy', label: 'Hoy', file: 'today', shape: 'star' },
  { key: 'calendario', label: 'Calendario', file: 'calendar', shape: 'circle', area: 'tiempo' },
  { key: 'proyectos', label: 'Proyectos', file: 'projects', shape: 'triangle', area: 'proyectos' },
  { key: 'ideas', label: 'Ideas', file: 'ideas', shape: 'diamond', area: 'ideas' },
  { key: 'finanzas', label: 'Finanzas', file: 'finance', shape: 'square', area: 'finanzas' },
  { key: 'habitos', label: 'Hábitos', file: 'habits', shape: 'pentagon', area: 'habitos' },
  { key: 'constelacion', label: 'Constelación', file: 'constellation', shape: 'cluster' },
  { key: 'informes', label: 'Informes', file: 'reports', shape: 'page' },
  { key: 'ajustes', label: 'Ajustes', file: 'settings', shape: 'gear' }
];

const params = new URLSearchParams(location.search);
const store = createStore(localStorage, today(), { empty: params.get('empty') === '1' });
const view = document.getElementById('view');
const sky = startSky(document.getElementById('sky'));
document.getElementById('brand-glyph').append(glyph('star', { size: 22, color: 'var(--brass)' }));
window.__astrolabio = { store };

const current = () => { const k = (location.hash.match(/^#\/([a-z]+)/) || [])[1]; return NAV.find(n => n.key === k) || NAV[0]; };

function buildNav(active) {
  const nav = document.getElementById('nav'); nav.replaceChildren();
  for (const n of NAV) {
    const a = h('a', { href: `#/${n.key}`, 'aria-current': n.key === active.key ? 'page' : null }, n.area ? glyph(n.shape, { color: AREAS[n.area].color }) : glyph(n.shape, { color: 'var(--brass)' }), n.label);
    if (n.key === 'informes' && reviewPending(store.get(), today())) a.append(h('span', { class: 'dot', title: 'Revisión semanal pendiente', role: 'img', 'aria-label': 'Revisión semanal pendiente' }));
    nav.append(a);
  }
  document.getElementById('rail-foot').textContent = fmtLong(today());
}

let seq = 0;
async function render({ transition = false } = {}) {
  const my = ++seq, route = current();
  const focusId = document.activeElement && document.activeElement.id;
  const y = scrollY;
  let node;
  try {
    const mod = await import(`./views/${route.file}.js`);
    node = mod.render({ store, state: store.get(), today: today(), animate: transition, navigate: hash => { location.hash = hash; } });
  } catch (err) {
    console.error(err);
    node = h('section', { class: 'card' }, h('h1', {}, route.label), h('p', { class: 'muted' }, err && err.code === 'ERR_MODULE_NOT_FOUND' || /Failed to fetch|Cannot find|Unable to resolve/i.test(String(err)) ? 'Esta sección llega pronto.' : `No se pudo mostrar esta sección: ${err.message}`));
  }
  if (my !== seq) return;
  const swap = () => { view.replaceChildren(node); buildNav(route); document.title = `${route.label} · Astrolabio`; sky.setGlow(route.area || null); if (!transition) scrollTo(0, y); };
  if (transition && document.startViewTransition && !reduced()) await document.startViewTransition(swap).updateCallbackDone; else swap();
  if (transition) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
  else if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}

addEventListener('hashchange', () => render({ transition: true }));
store.subscribe(() => render());
if (!location.hash) location.hash = '#/hoy'; else render({ transition: true });
