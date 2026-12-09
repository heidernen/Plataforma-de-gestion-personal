import test from 'node:test';
import assert from 'node:assert/strict';
import { currentStreak, longestStreak, adherence } from '../js/analytics/streaks.js';
import { addDays } from '../js/dates.js';
const T = '2026-12-09'; const d = n => addDays(T, n);

test('racha incluye hoy', () => assert.equal(currentStreak([d(-2), d(-1), d(0)], T), 3));
test('hoy sin marcar no rompe la racha de ayer', () => assert.equal(currentStreak([d(-2), d(-1)], T), 2));
test('hueco rompe la racha', () => assert.equal(currentStreak([d(-3), d(-1)], T), 1));
test('sin ayer ni hoy la racha es 0', () => assert.equal(currentStreak([d(-5)], T), 0));
test('longestStreak con huecos', () => assert.equal(longestStreak([d(-9), d(-8), d(-7), d(-4), d(-3)]), 3));
test('fechas duplicadas no inflan', () => assert.equal(longestStreak([d(-1), d(-1), d(0)]), 2));
test('adherence 3 de 7', () => assert.ok(Math.abs(adherence([d(-6), d(-4), d(0)], d(-6), d(0)) - 3 / 7) < 1e-9));
test('entrada vacía ⇒ 0', () => { assert.equal(currentStreak([], T), 0); assert.equal(longestStreak([]), 0); assert.equal(adherence([], d(-6), d(0)), 0); });

import { weeklyStreak } from '../js/analytics/streaks.js';
test('constancia respeta la meta semanal (3 de 7 días = 100%)', () => {
  assert.equal(adherence(['2026-12-07', '2026-12-08', '2026-12-09'], '2026-12-07', '2026-12-13', 3), 1);
  assert.equal(adherence(['2026-12-07'], '2026-12-07', '2026-12-13', 3), 1 / 3);
  assert.equal(adherence(['2026-12-07'], '2026-12-07', '2026-12-13'), 1 / 7);
});
test('racha semanal cuenta semanas seguidas que cumplen la meta', () => {
  const d = ['2026-11-23', '2026-11-24', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-07'];
  assert.equal(weeklyStreak(d, '2026-12-09', 2), 2, 'la semana en curso aún puede cumplirse');
  assert.equal(weeklyStreak(d, '2026-12-09', 3), 1);
  assert.equal(weeklyStreak([], '2026-12-09', 2), 0);
});
