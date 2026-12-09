import test from 'node:test';
import assert from 'node:assert/strict';
import { monthSummary, dailySeries, nextPayments } from '../js/analytics/finance.js';
import { emptyState, makeSeed } from '../js/seed.js';
const T = '2026-12-09';
const tx = (date, amount, type = 'expense', category = 'x') => ({ id: date + amount + type, date, amount, type, category, note: '', projectId: null, recurring: false });

test('monthSummary suma solo el mes en curso', () => {
  const s = emptyState(); s.settings.monthlyBudget = 1000;
  s.transactions.push(tx('2026-12-02', 100), tx('2026-12-09', 50), tx('2026-11-30', 999), tx('2026-12-05', 2000, 'income'));
  const m = monthSummary(s, T);
  assert.equal(m.expense, 150); assert.equal(m.income, 2000); assert.equal(m.net, 1850); assert.equal(m.spentToday, 50);
  assert.equal(m.used, 0.15); assert.equal(m.budget, 1000);
});
test('presupuesto 0 ⇒ used null, sin NaN', () => { const s = emptyState(); s.settings.monthlyBudget = 0; assert.equal(monthSummary(s, T).used, null); });
test('dailySeries rellena días sin movimientos con 0', () => {
  const s = emptyState(); s.transactions.push(tx('2026-12-08', 10));
  const r = dailySeries(s, '2026-12-07', '2026-12-09');
  assert.deepEqual(r.map(d => d.expense), [0, 10, 0]); assert.equal(r[0].date, '2026-12-07');
});
test('nextPayments ordena por fecha y calcula daysLeft', () => {
  const r = nextPayments(makeSeed(T), T, 3);
  assert.equal(r.length, 3); assert.ok(r[0].due <= r[1].due); assert.equal(r[0].daysLeft, 2);
});
test('pago vencido tiene daysLeft negativo', () => {
  const s = emptyState(); s.upcoming.push({ id: 'u', title: 'x', amount: 5, due: '2026-12-07' });
  assert.equal(nextPayments(s, T, 3)[0].daysLeft, -2);
});
