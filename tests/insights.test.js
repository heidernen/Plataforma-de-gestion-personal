import test from 'node:test';
import assert from 'node:assert/strict';
import { buildInsights } from '../js/analytics/insights.js';
import { emptyState, makeSeed } from '../js/seed.js';
import { addDays } from '../js/dates.js';
const T = '2026-12-09';

test('el seed revela el cruce ejercicio ↔ gasto de ocio', () => {
  const ins = buildInsights(makeSeed(T), T);
  const c = ins.find(i => i.area === 'cruce');
  assert.ok(c, 'debe existir un insight de cruce');
  assert.match(c.title + c.detail, /Ejercicio/); assert.match(c.title + c.detail, /ocio/i);
});
test('estado vacío ⇒ []', () => assert.deepEqual(buildInsights(emptyState(), T), []));
test('categoría con base 0 no genera crecimiento infinito', () => {
  const s = emptyState();
  s.transactions.push({ id: 't', date: addDays(T, -2), amount: 500, type: 'expense', category: 'nueva', note: '', projectId: null, recurring: false });
  const txt = JSON.stringify(buildInsights(s, T));
  assert.ok(!/Infinity|NaN|undefined/.test(txt));
  assert.ok(!buildInsights(s, T).some(i => /creció/.test(i.title)));
});
test('ordenado por strength desc y con campos válidos', () => {
  const ins = buildInsights(makeSeed(T), T);
  for (let i = 1; i < ins.length; i++) assert.ok(ins[i - 1].strength >= ins[i].strength);
  for (const i of ins) { assert.ok(i.id && i.title && i.detail); assert.ok(i.strength >= 0 && i.strength <= 1); assert.ok(['positivo', 'atencion', 'neutro'].includes(i.tone)); }
});
test('detecta tareas vencidas', () => assert.ok(buildInsights(makeSeed(T), T).some(i => i.id === 'overdue')));

// ---- Revisión final ----
import { emptyState as _empty } from '../js/seed.js';
import { range as _range } from '../js/dates.js';
test('I2: gasto plano no genera tendencia (la semana parcial no cuenta)', () => {
  const s = _empty(); const T2 = '2026-12-09';
  for (const d of _range(addDays(T2, -70), T2)) s.transactions.push({ id: 't' + d, date: d, amount: 50, type: 'expense', category: 'x', note: '', projectId: null, recurring: false });
  assert.ok(!buildInsights(s, T2).some(i => i.id === 'trend-spend'));
});
test('I3: hábito con muy pocos días no produce cruce', () => {
  const s = _empty(); const T2 = '2026-12-09';
  s.habits.push({ id: 'y', name: 'Yoga', icon: 'x', target: 'daily' });
  for (const d of _range(addDays(T2, -59), T2)) s.transactions.push({ id: 'o' + d, date: d, amount: 50, type: 'expense', category: 'ocio', note: '', projectId: null, recurring: false });
  for (const d of [addDays(T2, -2), addDays(T2, -1), T2]) { s.habitLogs.push({ habitId: 'y', date: d }); s.transactions.find(t => t.date === d).amount = 1; }
  assert.ok(!buildInsights(s, T2).some(i => i.area === 'cruce'));
});

test('presupuesto de categoría excedido genera un patrón de atención', () => {
  const s = makeSeed('2026-12-09'); s.settings.categoryBudgets = { ocio: 10 };
  const it = buildInsights(s, '2026-12-09').find(i => i.id === 'catbudget-ocio');
  assert.ok(it); assert.equal(it.tone, 'atencion'); assert.equal(it.area, 'finanzas'); assert.match(it.title, /ocio/);
});
