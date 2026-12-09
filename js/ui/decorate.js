// Capa visual compartida: insignia de emoji en el título, emojis en encabezados de tarjetas e ilustración en estados vacíos.
import { h } from './dom.js';
import { AREAS } from '../areas.js';
import { emptyArt } from './art.js';

const ROUTE_EMOJI = { hoy: null, calendario: '🗓️', proyectos: '🚀', ideas: '💡', finanzas: '💰', habitos: '🌱', constelacion: '🌌', informes: '📜', ajustes: '⚙️' };
const H2 = { 'h-pend': '✅', 'h-fin': '💰', 'h-ag': '🗓️', 'h-hab': '🌱', 'h-time': '⏳', 'h-ev': '📌', 'h-flow': '🌊', 'h-cat': '🏷️', 'h-add': '➕', 'h-list': '🧾', 'h-pay': '⏰', 'h-bud': '🎯',
  'h-in': '📥', 'h-old': '🗂️', 'h-done': '🏁', 'h-ins': '🔍', 'h-sug': '🧭', 'h-revw': '✍️', 'h-hist': '📚', 'h-pref': '🎛️', 'h-data': '💾', 'h-reset': '🌅', 'h-cbud': '🧮', 'h-rec': '🔁', 'h-csv': '🏦', 'h-close': '🌙', 'h-install': '📱' };
const dayEmoji = () => { const hr = new Date().getHours(); return hr < 6 ? '🌙' : hr < 12 ? '🌅' : hr < 19 ? '☀️' : '🌙'; };

export function decorate(node, route) {
  const area = route.area ? AREAS[route.area] : null;
  const emoji = route.key === 'hoy' ? dayEmoji() : ROUTE_EMOJI[route.key];
  const h1 = node.querySelector && node.querySelector('h1');
  if (h1 && emoji && !h1.querySelector('.title-badge')) h1.prepend(h('span', { class: 'title-badge', 'aria-hidden': 'true', style: { '--c': area ? area.color : 'var(--brass)' } }, emoji));
  for (const [id, em] of Object.entries(H2)) { const el = node.querySelector(`#${id}`); if (el && !el.querySelector('.h-emoji')) el.prepend(h('span', { class: 'h-emoji', 'aria-hidden': 'true' }, em)); }
  for (const e of node.querySelectorAll('.empty')) if (!e.querySelector('.empty-art')) e.prepend(emptyArt(route.area || null));
}
