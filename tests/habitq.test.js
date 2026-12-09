import test from 'node:test';
import assert from 'node:assert/strict';
import { habitDates, pauseDays } from '../js/analytics/habits.js';
import { currentStreak, habitStreak } from '../js/analytics/streaks.js';
import { emptyState } from '../js/seed.js';

test('hábito con cantidad: solo cuenta el día si se alcanza la meta', () => {
  const s = emptyState(); const hb = { id: 'h', name: 'Agua', target: 'daily', goalQty: 8, unit: 'vasos' };
  s.habits.push(hb); s.habitLogs.push({ habitId: 'h', date: '2026-12-08', qty: 8 }, { habitId: 'h', date: '2026-12-09', qty: 5 });
  assert.deepEqual(habitDates(s, hb), ['2026-12-08']);
});
test('hábito sin meta de cantidad: cada registro cuenta', () => {
  const s = emptyState(); const hb = { id: 'h', name: 'x', target: 'daily' }; s.habitLogs.push({ habitId: 'h', date: '2026-12-08' });
  assert.deepEqual(habitDates(s, hb), ['2026-12-08']);
});
test('pauseDays expande los rangos de pausa', () => assert.deepEqual([...pauseDays({ pauses: [{ from: '2026-12-08', to: '2026-12-09' }] })].sort(), ['2026-12-08', '2026-12-09']));
test('una pausa no rompe la racha ni suma días', () => {
  assert.equal(currentStreak(['2026-12-06', '2026-12-07', '2026-12-09'], '2026-12-09', new Set(['2026-12-08'])), 3);
  assert.equal(currentStreak(['2026-12-06', '2026-12-07', '2026-12-09'], '2026-12-09'), 1);
});
test('habitStreak usa las pausas del hábito', () => assert.equal(habitStreak({ target: 'daily', pauses: [{ from: '2026-12-08', to: '2026-12-08' }] }, ['2026-12-07', '2026-12-09'], '2026-12-09').n, 2));
