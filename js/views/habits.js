import { h } from '../ui/dom.js';
import { stagger } from '../ui/motion.js';
import { heatmap } from '../ui/charts.js';
import { areaGlyph } from '../areas.js';
import { addDays } from '../dates.js';
import { toast } from '../ui/dom.js';
import { pct } from '../format.js';
import { habitDates, pauseDays } from '../analytics/habits.js';
import { habitControl } from '../ui/habitctl.js';
import { habitStreak, longestStreak, adherence } from '../analytics/streaks.js';

export function render(ctx) {
  const { store, state, today } = ctx;
  const name = h('input', { id: 'new-habit', type: 'text', placeholder: 'Nuevo hábito (p. ej. Caminar 20 min)', maxlength: 50, 'aria-label': 'Nombre del hábito' });
  const target = h('select', { 'aria-label': 'Frecuencia objetivo' }, h('option', { value: 'daily' }, 'Todos los días'), ...[2, 3, 4, 5, 6].map(n => h('option', { value: n }, `${n} días por semana`)));
  const goal = h('input', { type: 'number', min: '1', max: '100000', placeholder: 'Meta (opcional)', 'aria-label': 'Meta diaria de cantidad', style: { width: '8rem' } }), unit = h('input', { type: 'text', maxlength: 12, placeholder: 'unidad', 'aria-label': 'Unidad de la meta', style: { width: '6rem' } });
  const head = h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Hábitos'), h('p', {}, 'Toca un día del mapa para marcarlo o desmarcarlo.')),
    h('form', { class: 'inline', onsubmit: e => { e.preventDefault(); if (!name.value.trim()) { name.focus(); return; } store.dispatch({ type: 'habit/add', name: name.value.trim(), target: target.value === 'daily' ? 'daily' : Number(target.value), goalQty: Number(goal.value) > 0 ? Math.round(Number(goal.value)) : 0, unit: unit.value.trim() }); } }, name, target, goal, unit, h('button', { class: 'btn', type: 'submit' }, 'Crear hábito')));

  const cards = state.habits.map(hb => {
    const dates = habitDates(state, hb), set = new Set(dates);
    const done = set.has(today), a30 = adherence(dates, addDays(today, -29), today, hb.target);
    const paused = pauseDays(hb).has(today);
    const day = h('input', { type: 'date', max: today, value: addDays(today, -1), 'aria-label': `Día a marcar en ${hb.name}` });
    const tools = h('div', { class: 'row', style: { marginTop: 'var(--s2)' } }, day,
      h('button', { class: 'btn ghost small', onclick: () => { if (!day.value || day.value > today) { day.focus(); return; } store.dispatch({ type: 'habit/toggle', habitId: hb.id, date: day.value }); toast(`Día ${day.value} actualizado`); } }, 'Marcar día'),
      h('button', { class: 'btn ghost small', onclick: () => { const n = (prompt('Nuevo nombre del hábito', hb.name) || '').trim(); if (n) store.dispatch({ type: 'habit/update', id: hb.id, patch: { name: n.slice(0, 50) } }); } }, 'Renombrar'),
      paused ? h('button', { class: 'btn ghost small', onclick: () => store.dispatch({ type: 'habit/resume', id: hb.id }) }, 'Reanudar') : h('button', { class: 'btn ghost small', onclick: () => { store.dispatch({ type: 'habit/pause', id: hb.id, days: 7 }); toast('Pausa de 7 días: tu racha se protege'); } }, 'Pausar 7 días'),
      h('button', { class: 'btn ghost small', onclick: () => { if (confirm(`¿Eliminar "${hb.name}" y su historial?`)) store.dispatch({ type: 'habit/remove', id: hb.id }); } }, 'Eliminar hábito'));
    return h('section', { class: 'card', 'aria-label': `Hábito ${hb.name}` },
      h('div', { class: 'row spread' }, h('div', { class: 'row grow' }, habitControl(store, state, hb, today, `hh-${hb.id}`, done), areaGlyph('habitos', { size: 16 }), h('h2', { class: 'clip' }, hb.name)),
        h('div', { class: 'row' }, h('span', { class: 'chip good num' }, (({ n, unit }) => `🔥 racha ${n}${unit === 'sem' ? ' sem' : ''}`)(habitStreak(hb, dates, today))), hb.target === 'daily' && h('span', { class: 'chip num' }, `mejor ${longestStreak(dates)}`), h('span', { class: 'chip' }, hb.target === 'daily' ? 'diario' : `${hb.target} días/sem`), paused && h('span', { class: 'chip warn' }, '⏸️ en pausa'))),
      h('div', { style: { margin: 'var(--s3) 0 var(--s2)' } }, h('div', { class: 'row spread label num' }, h('span', {}, 'Constancia (30 días)'), h('span', {}, pct(a30))), h('div', { class: 'bar' }, h('i', { style: { width: `${a30 * 100}%`, background: 'var(--a-habitos)' } }))),
      h('div', { style: { overflowX: 'auto', paddingBottom: '4px' } }, h('div', { style: { minWidth: '380px' } }, heatmap(set, today, 26, { color: 'var(--a-habitos)', title: `Mapa de 26 semanas de ${hb.name}`, onToggle: d => store.dispatch({ type: 'habit/toggle', habitId: hb.id, date: d }) }))), tools);
  });
  const root = h('div', { class: 'stack' }, head, cards.length ? h('div', { class: 'grid two' }, ...cards) : h('div', { class: 'card empty' }, h('strong', {}, 'Aún no tienes hábitos'), 'Crea el primero arriba; unos pocos bien elegidos pesan más que muchos.'));
  if (ctx.animate) stagger(root);
  return root;
}
