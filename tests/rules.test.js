import test from 'node:test';
import assert from 'node:assert/strict';
import { occurrences, applyRules } from '../js/analytics/rules.js';
import { emptyState } from '../js/seed.js';

test('diaria: fechas después de "after" hasta "upto"', () => assert.deepEqual(occurrences({ every: 'daily', startOn: '2026-12-01' }, '2026-12-03', '2026-12-06'), ['2026-12-04', '2026-12-05', '2026-12-06']));
test('semanal: mismo día de la semana que startOn', () => assert.deepEqual(occurrences({ every: 'weekly', startOn: '2026-12-02' }, '2026-12-01', '2026-12-20'), ['2026-12-02', '2026-12-09', '2026-12-16']));
test('mensual: ajusta al último día de meses cortos', () => assert.deepEqual(occurrences({ every: 'monthly', startOn: '2026-01-31' }, '2026-01-31', '2026-03-31'), ['2026-02-28', '2026-03-31']));
test('until limita las repeticiones', () => assert.deepEqual(occurrences({ every: 'daily', startOn: '2026-12-01', until: '2026-12-02' }, '2026-11-30', '2026-12-05'), ['2026-12-01', '2026-12-02']));
test('no genera antes de startOn', () => assert.deepEqual(occurrences({ every: 'daily', startOn: '2026-12-10' }, '2026-12-01', '2026-12-09'), []));

test('applyRules crea movimientos recurrentes hasta hoy y es idempotente', () => {
  const s = emptyState(); s.rules.push({ id: 'r1', kind: 'tx', every: 'daily', startOn: '2026-12-01', until: null, lastGen: null, template: { amount: 5, txType: 'expense', category: 'café', note: 'Café' } });
  applyRules(s, '2026-12-03');
  assert.equal(s.transactions.length, 3); assert.ok(s.transactions.every(t => t.ruleId === 'r1' && t.type === 'expense' && t.amount === 5 && t.recurring === true));
  applyRules(s, '2026-12-03'); assert.equal(s.transactions.length, 3);
  applyRules(s, '2026-12-04'); assert.equal(s.transactions.length, 4);
});
test('applyRules agenda eventos con 7 días de adelanto y no repite si se borra una instancia', () => {
  const s = emptyState(); s.rules.push({ id: 'r2', kind: 'event', every: 'weekly', startOn: '2026-12-02', until: null, lastGen: null, template: { title: 'Clase', start: '18:00', end: '19:00', kind: 'personal' } });
  applyRules(s, '2026-12-09');
  assert.deepEqual(s.events.map(e => e.date), ['2026-12-02', '2026-12-09', '2026-12-16']);
  s.events = s.events.filter(e => e.date !== '2026-12-02'); applyRules(s, '2026-12-10');
  assert.equal(s.events.length, 2);
});
test('applyRules crea tareas con fecha límite = fecha de la ocurrencia', () => {
  const s = emptyState(); s.rules.push({ id: 'r3', kind: 'task', every: 'weekly', startOn: '2026-12-07', until: null, lastGen: null, template: { title: 'Revisar gastos', estMin: 20, priority: 2 } });
  applyRules(s, '2026-12-09'); assert.deepEqual(s.tasks.map(t => [t.due, t.title, t.ruleId]), [['2026-12-07', 'Revisar gastos', 'r3'], ['2026-12-14', 'Revisar gastos', 'r3']]);
});
