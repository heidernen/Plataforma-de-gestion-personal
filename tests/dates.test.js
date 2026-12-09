import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, range, weekStart, monthStart, daysInMonth, fmtLong } from '../js/dates.js';

test('weekStart devuelve el lunes', () => assert.equal(weekStart('2026-12-09'), '2026-12-07'));
test('weekStart de un domingo retrocede 6 días', () => assert.equal(weekStart('2026-12-13'), '2026-12-07'));
test('addDays respeta año bisiesto', () => assert.equal(addDays('2028-02-28', 1), '2028-02-29'));
test('addDays cruza de año', () => assert.equal(addDays('2026-12-31', 1), '2027-01-01'));
test('addDays con negativos', () => assert.equal(addDays('2026-03-01', -1), '2026-02-28'));
test('daysInMonth febrero bisiesto', () => assert.equal(daysInMonth('2028-02-10'), 29));
test('monthStart', () => assert.equal(monthStart('2026-12-09'), '2026-12-01'));
test('range inclusivo cruzando año', () => assert.equal(range('2026-12-30', '2027-01-02').length, 4));
test('fmtLong en español', () => assert.equal(fmtLong('2026-12-09'), 'miércoles 9 de diciembre'));
