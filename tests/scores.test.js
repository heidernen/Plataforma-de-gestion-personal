import test from 'node:test';
import assert from 'node:assert/strict';
import { areaScores, weeklyScoreSeries } from '../js/analytics/scores.js';
import { emptyState, makeSeed } from '../js/seed.js';
import { addDays, range } from '../js/dates.js';
const T = '2026-12-09';
const AREAS = ['tiempo', 'proyectos', 'ideas', 'finanzas', 'habitos'];

test('estado vacío ⇒ todo 0 sin NaN', () => {
  const s = areaScores(emptyState(), T);
  for (const k of AREAS) assert.equal(s[k], 0);
});
function perfect() {
  const s = emptyState(); s.settings.monthlyBudget = 1000;
  for (const d of range(addDays(T, -6), T)) { s.events.push({ id: 'e' + d, title: 'f', date: d, start: '09:00', end: '10:30', kind: 'focus', projectId: null }); s.habitLogs.push({ habitId: 'h', date: d }); }
  s.habits.push({ id: 'h', name: 'x', icon: 'x', target: 'daily' });
  s.tasks.push({ id: 'k', title: 't', projectId: null, due: T, done: true, doneOn: T, estMin: 10, priority: 1, habitId: null });
  s.ideas.push({ id: 'i', text: 'x', createdOn: T, tags: [], status: 'archived' });
  s.transactions.push({ id: 't', date: T, amount: 1, type: 'expense', category: 'x', note: '', projectId: null, recurring: false });
  return s;
}
test('todo cumplido ⇒ 100 en cada área', () => { const s = areaScores(perfect(), T); for (const k of AREAS) assert.equal(s[k], 100, k); });
test('presupuesto excedido 2× ⇒ finanzas 0', () => {
  const s = perfect(); s.settings.monthlyBudget = 310; // 31 días, T = día 9 ⇒ esperado ≈ 90
  s.transactions[0].amount = 2 * (310 * 9 / 31);
  assert.equal(areaScores(s, T).finanzas, 0);
});
test('salidas enteras en [0,100] con datos de ejemplo', () => {
  const s = areaScores(makeSeed(T), T);
  for (const k of AREAS) { assert.ok(Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= 100, k + '=' + s[k]); }
});
test('weeklyScoreSeries devuelve N semanas ordenadas', () => {
  const r = weeklyScoreSeries(makeSeed(T), T, 8);
  assert.equal(r.length, 8); assert.ok(r[0].weekStart < r[7].weekStart);
  for (const w of r) for (const k of AREAS) assert.ok(w.scores[k] >= 0 && w.scores[k] <= 100);
});
