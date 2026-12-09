import { h } from './dom.js';

/** Control de hoy para un hábito: casilla si es de sí/no, campo numérico si tiene meta de cantidad. */
export function habitControl(store, state, hb, today, id, done) {
  if (!hb.goalQty) return h('input', { id, type: 'checkbox', class: 'check', checked: done, 'aria-label': `${hb.name}: ${done ? 'hecho hoy' : 'pendiente hoy'}`, onchange: () => store.dispatch({ type: 'habit/toggle', habitId: hb.id, date: today }) });
  const log = state.habitLogs.find(l => l.habitId === hb.id && l.date === today), qty = log ? log.qty || 0 : 0;
  const input = h('input', { id, type: 'number', min: '0', step: '1', value: qty, 'aria-label': `${hb.name}: cantidad de hoy (meta ${hb.goalQty} ${hb.unit || ''})`, style: { width: '4.5rem' }, onchange: e => { const v = Math.max(0, Math.round(Number(e.target.value) || 0)); store.dispatch({ type: 'habit/log', habitId: hb.id, date: today, qty: v }); } });
  return h('span', { class: 'row', style: { gap: 'var(--s2)' } }, input, h('span', { class: `chip num ${done ? 'good' : ''}` }, `/ ${hb.goalQty} ${hb.unit || ''}`.trim()));
}
