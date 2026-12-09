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
