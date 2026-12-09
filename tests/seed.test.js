import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSeed } from '../js/seed.js';
import { range, addDays } from '../js/dates.js';

const T = '2026-12-09';
test('semilla determinista', () => assert.deepEqual(makeSeed(T), makeSeed(T)));
test('cubre ≥ 85 días de datos', () => {
  const s = makeSeed(T); const ds = new Set(s.transactions.map(t => t.date));
  assert.ok(range(addDays(T, -85), T).filter(d => ds.has(d)).length >= 40);
  assert.ok(s.habitLogs.some(l => l.date <= addDays(T, -85)));
});
test('integridad referencial', () => {
  const s = makeSeed(T); const hid = new Set(s.habits.map(h => h.id)); const pid = new Set(s.projects.map(p => p.id));
  assert.ok(s.habitLogs.every(l => hid.has(l.habitId)));
  assert.ok(s.tasks.every(t => t.projectId === null || pid.has(t.projectId)));
  assert.ok(s.transactions.every(t => t.projectId === null || pid.has(t.projectId)));
});
test('montos positivos con tipo', () => assert.ok(makeSeed(T).transactions.every(t => t.amount > 0 && ['expense', 'income'].includes(t.type))));
test('hay tareas vencidas y de hoy para la vista Hoy', () => {
  const s = makeSeed(T);
  assert.ok(s.tasks.some(t => !t.done && t.due === T)); assert.ok(s.tasks.some(t => !t.done && t.due < T));
});
