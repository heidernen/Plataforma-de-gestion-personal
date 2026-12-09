import { s } from './ui/dom.js';

export const AREAS = {
  tiempo:    { id: 'tiempo',    label: 'Tiempo',    color: 'var(--a-tiempo)',    hex: '#2FA8D0', shape: 'circle',   route: '#/calendario', emoji: '🗓️' },
  proyectos: { id: 'proyectos', label: 'Proyectos', color: 'var(--a-proyectos)', hex: '#C29628', shape: 'triangle', route: '#/proyectos', emoji: '🚀' },
  ideas:     { id: 'ideas',     label: 'Ideas',     color: 'var(--a-ideas)',     hex: '#8F5CE8', shape: 'diamond',  route: '#/ideas', emoji: '💡' },
  finanzas:  { id: 'finanzas',  label: 'Finanzas',  color: 'var(--a-finanzas)',  hex: '#36B37E', shape: 'square',   route: '#/finanzas', emoji: '💰' },
  habitos:   { id: 'habitos',   label: 'Hábitos',   color: 'var(--a-habitos)',   hex: '#E5604F', shape: 'pentagon', route: '#/habitos', emoji: '🌱' }
};
export const AREA_IDS = Object.keys(AREAS);

const SHAPES = {
  circle: '<circle cx="12" cy="12" r="7"/>',
  triangle: '<path d="M12 4 21 20H3z"/>',
  diamond: '<path d="M12 3 21 12 12 21 3 12z"/>',
  square: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  pentagon: '<path d="M12 3.5 20.5 9.7 17.3 19.5H6.7L3.5 9.7z"/>',
  star: '<path d="M12 2 14.4 9.6 22 12 14.4 14.4 12 22 9.6 14.4 2 12 9.6 9.6z"/>',
  cluster: '<circle cx="6" cy="8" r="2.6"/><circle cx="17" cy="6" r="2.6"/><circle cx="12" cy="17" r="2.6"/><path d="M6 8 17 6 12 17z" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  page: '<path d="M6 3h9l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 12h7M9 16h7" stroke="currentColor" stroke-width="2"/>',
  gear: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/>'
};

/** Glifo SVG; cada área tiene una forma distinta (no depende solo del color). */
export function glyph(shape, { size = 18, color = 'currentColor' } = {}) {
  const el = s('svg', { viewBox: '0 0 24 24', width: size, height: size, class: 'glyph', 'aria-hidden': 'true', fill: 'currentColor', style: { color } });
  el.innerHTML = SHAPES[shape] || SHAPES.star;
  return el;
}
export const areaGlyph = (id, o) => glyph(AREAS[id].shape, { color: AREAS[id].color, ...o });
