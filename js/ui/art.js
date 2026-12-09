// Ilustraciones SVG propias del tema "Observatorio": astrolabio animado y escenas para estados vacíos.
import { s } from './dom.js';
import { AREAS, AREA_IDS } from '../areas.js';

const NS = (tag, a, ...k) => s(tag, a, ...k);

/** Astrolabio decorativo: anillos con marcas, cinco planetas (uno por área) y una estrella central. */
export function astrolabe({ size = 168 } = {}) {
  const svg = NS('svg', { viewBox: '-100 -100 200 200', width: size, height: size, class: 'astrolabe', 'aria-hidden': 'true', focusable: 'false' });
  const defs = NS('defs', {}, NS('radialGradient', { id: 'astro-core' }, NS('stop', { offset: '0', 'stop-color': '#FFF3C4' }), NS('stop', { offset: '1', 'stop-color': '#E9C46A', 'stop-opacity': '.0' })));
  svg.append(defs, NS('circle', { r: 30, fill: 'url(#astro-core)', opacity: .8 }));
  const ticks = NS('g', { class: 'astro-ring slow' });
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, long = i % 6 === 0, r1 = 92, r2 = long ? 84 : 88; ticks.append(NS('line', { x1: Math.cos(a) * r1, y1: Math.sin(a) * r1, x2: Math.cos(a) * r2, y2: Math.sin(a) * r2, stroke: '#E9C46A', 'stroke-opacity': long ? .85 : .4, 'stroke-width': long ? 1.4 : .8 })); }
  svg.append(ticks, NS('circle', { r: 94, fill: 'none', stroke: '#E9C46A', 'stroke-opacity': .5, 'stroke-width': 1 }), NS('circle', { r: 70, fill: 'none', stroke: '#A3A5C8', 'stroke-opacity': .35, 'stroke-dasharray': '2 5' }), NS('circle', { r: 48, fill: 'none', stroke: '#A3A5C8', 'stroke-opacity': .35 }));
  const orbit = NS('g', { class: 'astro-ring rev' });
  AREA_IDS.forEach((id, i) => {
    const a = (i / AREA_IDS.length) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 70 : 48, x = Math.cos(a) * r, y = Math.sin(a) * r;
    orbit.append(NS('circle', { cx: x, cy: y, r: 8, fill: AREAS[id].hex, opacity: .22 }), NS('circle', { cx: x, cy: y, r: 4.2, fill: AREAS[id].hex }));
  });
  svg.append(orbit, NS('path', { d: 'M0-13 3.6-3.6 13 0 3.6 3.6 0 13-3.6 3.6-13 0-3.6-3.6z', fill: '#FFE9A8' }));
  return svg;
}

/** Escena pequeña para estados vacíos, teñida con el color del área. */
export function emptyArt(area) {
  const hex = (AREAS[area] && AREAS[area].hex) || '#E9C46A', emoji = (AREAS[area] && AREAS[area].emoji) || '✨';
  const svg = NS('svg', { viewBox: '0 0 120 84', width: 120, height: 84, class: 'empty-art', 'aria-hidden': 'true', focusable: 'false' });
  const stars = [[14, 16, 1.6], [104, 12, 1.2], [96, 58, 1.8], [22, 64, 1.2], [60, 8, 1]];
  svg.append(NS('ellipse', { cx: 60, cy: 44, rx: 44, ry: 30, fill: hex, opacity: .10 }), NS('ellipse', { cx: 60, cy: 44, rx: 30, ry: 20, fill: hex, opacity: .14 }),
    NS('path', { d: 'M8 72Q60 56 112 72', fill: 'none', stroke: hex, 'stroke-opacity': .45, 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }),
    ...stars.map(([x, y, r], i) => NS('circle', { cx: x, cy: y, r, fill: '#EDE8DA', class: 'twinkle', style: { animationDelay: `${i * 300}ms` } })),
    NS('text', { x: 60, y: 54, 'text-anchor': 'middle', 'font-size': 30 }, emoji));
  return svg;
}
