import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';
import { sanitizeState } from '../js/sanitize.js';
import { emptyState } from '../js/seed.js';

const mk = (today = '2026-12-09') => { const mem = new Map(); return createStore({ getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) }, today, { empty: true }); };

test('sanitize conserva campos nuevos válidos y descarta los inválidos', () => {
  const s = emptyState(); s.settings.categoryBudgets = { comida: 100, mal: -5, x: 'a' }; s.settings.lastExport = '2026-12-01';
  s.habits.push({ id: 'h', name: 'Agua', target: 'daily', goalQty: 8, unit: 'vasos', pauses: [{ from: '2026-12-01', to: '2026-12-03' }, { from: 'x', to: 'y' }] });
  s.habitLogs.push({ habitId: 'h', date: '2026-12-01', qty: 8 }, { habitId: 'h', date: '2026-12-02', qty: -3 });
  s.rules.push({ id: 'r', kind: 'tx', every: 'monthly', startOn: '2026-12-01', until: null, lastGen: null, template: { amount: 10, txType: 'expense', category: 'renta', note: '' } }, { id: 'r2', kind: 'tx', every: 'monthly', startOn: '2026-12-01', template: { amount: -1 } }, { id: 'r3', kind: 'zzz' });
  const c = sanitizeState(s);
  assert.deepEqual(c.settings.categoryBudgets, { comida: 100 }); assert.equal(c.settings.lastExport, '2026-12-01');
  assert.equal(c.habits[0].goalQty, 8); assert.deepEqual(c.habits[0].pauses, [{ from: '2026-12-01', to: '2026-12-03' }]);
  assert.deepEqual(c.habitLogs.map(l => l.qty), [8, undefined]);
  assert.deepEqual(c.rules.map(r => r.id), ['r']);
});
test('rule/add genera instancias y es idempotente con rules/run', () => {
  const s = mk(); s.dispatch({ type: 'rule/add', rule: { kind: 'tx', every: 'daily', startOn: '2026-12-08', template: { amount: 4, txType: 'expense', category: 'café', note: 'Café' } } });
  assert.equal(s.get().transactions.length, 2); s.dispatch({ type: 'rules/run' }); assert.equal(s.get().transactions.length, 2);
  const id = s.get().rules[0].id; s.dispatch({ type: 'rule/remove', id }); assert.equal(s.get().rules.length, 0); assert.equal(s.get().transactions.length, 2);
});
test('tx/addMany y event/addMany', () => {
  const s = mk(); s.dispatch({ type: 'tx/addMany', items: [{ date: '2026-12-01', amount: 5, type: 'expense', category: 'x', note: 'a' }, { date: '2026-12-02', amount: 6, type: 'income', category: 'y', note: 'b' }] });
  assert.equal(s.get().transactions.length, 2); assert.ok(s.get().transactions.every(t => t.id));
  s.dispatch({ type: 'event/addMany', events: [{ title: 'A', date: '2026-12-01', start: '09:00', end: '10:00', kind: 'personal' }] }); assert.equal(s.get().events.length, 1);
});
test('habit/log guarda cantidad y 0 la quita; pause/resume', () => {
  const s = mk(); s.dispatch({ type: 'habit/add', name: 'Agua', target: 'daily', goalQty: 8, unit: 'vasos' }); const id = s.get().habits[0].id;
  s.dispatch({ type: 'habit/log', habitId: id, date: '2026-12-09', qty: 5 }); s.dispatch({ type: 'habit/log', habitId: id, date: '2026-12-09', qty: 8 });
  assert.deepEqual(s.get().habitLogs.map(l => l.qty), [8]); s.dispatch({ type: 'habit/log', habitId: id, date: '2026-12-09', qty: 0 }); assert.equal(s.get().habitLogs.length, 0);
  s.dispatch({ type: 'habit/pause', id, days: 3 }); assert.deepEqual(s.get().habits[0].pauses, [{ from: '2026-12-09', to: '2026-12-11' }]);
  s.dispatch({ type: 'habit/resume', id }); assert.deepEqual(s.get().habits[0].pauses, []);
});
test('budget/set fija y quita presupuestos por categoría', () => {
  const s = mk(); s.dispatch({ type: 'budget/set', category: 'comida', amount: 300 }); assert.deepEqual(s.get().settings.categoryBudgets, { comida: 300 });
  s.dispatch({ type: 'budget/set', category: 'comida', amount: 0 }); assert.deepEqual(s.get().settings.categoryBudgets, {});
});
