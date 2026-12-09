import { createStore, STORAGE_KEY } from './store.js';
import { restoreIfMissing, startMirror, requestPersist } from './persist.js';
import { today, fmtLong } from './dates.js';
import { h, toast } from './ui/dom.js';
import { startSky } from './ui/sky.js';
import { reduced } from './ui/motion.js';
import { decorate } from './ui/decorate.js';
import { hideTip } from './ui/charts.js';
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
// Si el navegador bloquea localStorage, la app sigue funcionando en memoria y avisa.
function pickStorage() {
  try { const k = '__astrolabio_probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return { storage: localStorage, memory: false }; }
  catch { const m = new Map(); return { memory: true, storage: { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } } }; }
}
const { storage, memory } = pickStorage();
await restoreIfMissing(storage, STORAGE_KEY); // si el navegador vació localStorage, recupera del espejo en IndexedDB
const store = createStore(storage, today(), { empty: params.get('empty') === '1' });
startMirror(store);
requestPersist(); // pide que el navegador no borre los datos por falta de espacio

// Instalación como app (Chrome/Android: "Instalar app"); la vista de Ajustes la ofrece.
window.__install = { prompt: null };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__install.prompt = e; });
addEventListener('appinstalled', () => { window.__install.prompt = null; toast('Astrolabio instalada'); });
// Sin conexión: el service worker solo se registra en https (o con ?sw=1 para probar en local).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || params.get('sw') === '1')) navigator.serviceWorker.register('./sw.js').catch(() => {});
const view = document.getElementById('view');
const sky = startSky(document.getElementById('sky'));
document.getElementById('brand-glyph').append(glyph('star', { size: 22, color: 'var(--brass)' }));
window.__astrolabio = { store };

// Tras reemplazar todos los datos (importar/restablecer) las vistas arrancan limpias: nueva instancia de módulo.
let epoch = 0;
for (const m of ['reset', 'importJson']) { const f = store[m]; store[m] = (...a) => { const r = f.apply(store, a); if (m === 'reset' || (r && r.ok)) epoch++; return r; }; }

// Borradores: el texto a medio escribir sobrevive a re-renders ajenos; se descarta al enviar o cambiar de sección.
const drafts = new Map();
const isText = t => t.id && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && ['text', 'number', 'search', 'date'].includes(t.type || 'text')));
document.addEventListener('input', e => { if (isText(e.target)) drafts.set(e.target.id, e.target.value); });
document.addEventListener('submit', () => drafts.clear(), true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') drafts.clear(); }, true);

const current = () => { const k = (location.hash.match(/^#\/([a-z]+)/) || [])[1]; return NAV.find(n => n.key === k) || NAV[0]; };

const PRIMARY = ['hoy', 'calendario', 'finanzas', 'habitos'];
function navLink(n, active, cls = '') {
  const a = h('a', { href: `#/${n.key}`, class: cls || null, 'aria-current': n.key === active.key ? 'page' : null }, n.area ? glyph(n.shape, { color: AREAS[n.area].color }) : glyph(n.shape, { color: 'var(--brass)' }), n.label);
  if (n.key === 'informes' && reviewPending(store.get(), today())) a.append(h('span', { class: 'dot', title: 'Revisión semanal pendiente', role: 'img', 'aria-label': 'Revisión semanal pendiente' }));
  return a;
}
function buildNav(active) {
  const nav = document.getElementById('nav'); nav.replaceChildren(...NAV.map(n => navLink(n, active)));
  document.getElementById('rail-foot').textContent = fmtLong(today());
  // Móvil: 4 pestañas + "Más" (el resto en una hoja inferior)
  const tabbar = document.getElementById('tabbar'), sheet = document.getElementById('sheet');
  const secondary = NAV.filter(n => !PRIMARY.includes(n.key)), moreActive = secondary.some(n => n.key === active.key);
  const pending = reviewPending(store.get(), today());
  const more = h('button', { class: 'more', type: 'button', 'aria-expanded': String(!sheet.hidden), 'aria-controls': 'sheet', 'aria-current': moreActive ? 'page' : null, onclick: () => toggleSheet() }, glyph('cluster', { color: 'var(--brass)' }), 'Más', pending && h('span', { class: 'dot', 'aria-hidden': 'true' }));
  tabbar.replaceChildren(...NAV.filter(n => PRIMARY.includes(n.key)).map(n => navLink(n, active)), more);
  sheet.replaceChildren(...secondary.map(n => navLink(n, active)));
}
function toggleSheet(force) {
  const sheet = document.getElementById('sheet'), more = document.querySelector('#tabbar .more'), open = force ?? sheet.hidden;
  sheet.hidden = !open; if (more) more.setAttribute('aria-expanded', String(open));
  if (open) sheet.querySelector('a')?.focus(); else if (force === false && sheet.contains(document.activeElement)) more?.focus();
}
document.getElementById('sheet').addEventListener('click', e => { if (e.target.closest('a')) toggleSheet(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.getElementById('sheet').hidden) toggleSheet(false); });
document.addEventListener('click', e => { const sh = document.getElementById('sheet'); if (!sh.hidden && !e.target.closest('#sheet, #tabbar .more')) toggleSheet(false); });
matchMedia('(max-width: 640px)').addEventListener('change', () => render()); // la vista de calendario cambia entre móvil y escritorio

let seq = 0;
async function render({ transition = false } = {}) {
  const my = ++seq, route = current();
  const focusId = document.activeElement && document.activeElement.id;
  const y = scrollY;
  let node;
  try {
    const mod = await import(`./views/${route.file}.js${epoch ? `?v=${epoch}` : ''}`);
    node = mod.render({ store, state: store.get(), today: today(), animate: transition, navigate: hash => { location.hash = hash; } });
  } catch (err) {
    console.error(err);
    node = h('section', { class: 'card' }, h('h1', {}, route.label), h('p', { class: 'muted' }, (err && err.code === 'ERR_MODULE_NOT_FOUND') || /Failed to fetch|Cannot find|Unable to resolve/i.test(String(err)) ? 'Esta sección llega pronto.' : `No se pudo mostrar esta sección: ${err.message}`));
  }
  if (my !== seq) return;
  if (transition) drafts.clear(); else for (const [id, v] of drafts) { const el = node.querySelector && node.querySelector(`#${id}`); if (el && !el.value) el.value = v; }
  try { decorate(node, route); } catch (e) { console.error(e); }
  hideTip();
  const swap = () => { view.replaceChildren(node); try { buildNav(route); } catch (e) { console.error(e); } document.title = `${route.label} · Astrolabio`; sky.setGlow(route.area || null); if (!transition) scrollTo(0, y); };
  if (transition && document.startViewTransition && !reduced()) {
    const vt = document.startViewTransition(swap);
    vt.ready.catch(() => {}); vt.finished.catch(() => {}); // una transición omitida por otra nueva no es un error
    await vt.updateCallbackDone.catch(() => {});
  } else swap();
  if (transition) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
  else if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}

addEventListener('hashchange', () => { if (location.hash && !location.hash.startsWith('#/')) return; render({ transition: true }); });
document.querySelector('.skip')?.addEventListener('click', e => { e.preventDefault(); view.focus(); view.scrollIntoView(); });
store.subscribe(() => render());
if (!location.hash) location.hash = '#/hoy'; else render({ transition: true });
setTimeout(() => {
  if (store.notice) toast(store.notice);
  if (memory) toast('Tu navegador bloquea el almacenamiento: los cambios se perderán al cerrar la pestaña.');
}, 600);
