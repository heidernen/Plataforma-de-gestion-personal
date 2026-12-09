import test from 'node:test';
import assert from 'node:assert/strict';
import { categoryBudgets } from '../js/analytics/budgets.js';
import { emptyState } from '../js/seed.js';

test('presupuesto por categoría: gastado del mes, uso y orden por uso', () => {
  const s = emptyState(); s.settings.categoryBudgets = { comida: 100, ocio: 50, salud: 80 };
  s.transactions.push(
    { id: '1', date: '2026-12-02', amount: 80, type: 'expense', category: 'comida' }, { id: '2', date: '2026-12-03', amount: 60, type: 'expense', category: 'ocio' },
    { id: '3', date: '2026-12-03', amount: 999, type: 'income', category: 'comida' }, { id: '4', date: '2026-11-30', amount: 500, type: 'expense', category: 'salud' });
  const r = categoryBudgets(s, '2026-12-09');
  assert.deepEqual(r.map(x => [x.category, x.budget, x.spent, x.state]), [['ocio', 50, 60, 'over'], ['comida', 100, 80, 'warn'], ['salud', 80, 0, 'ok']]);
  assert.equal(r[0].used, 1.2);
});
test('sin presupuestos por categoría devuelve lista vacía', () => assert.deepEqual(categoryBudgets(emptyState(), '2026-12-09'), []));
