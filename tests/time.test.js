import test from 'node:test';
import assert from 'node:assert/strict';
import { eventError, timeByKind, timeByProject, minutesBetween } from '../js/analytics/time.js';
import { emptyState } from '../js/seed.js';

const ev = (o) => ({ id: Math.random() + '', title: 'e', date: '2026-12-08', start: '09:00', end: '10:30', kind: 'focus', projectId: null, ...o });

test('minutesBetween', () => assert.equal(minutesBetween('09:00', '10:30'), 90));
test('eventError rechaza fin <= inicio', () => {
  assert.match(eventError({ title: 'x', date: '2026-12-08', start: '10:00', end: '09:00' }), /posterior/);
  assert.match(eventError({ title: 'x', date: '2026-12-08', start: '10:00', end: '10:00' }), /posterior/);
});
test('eventError exige título, fecha y horas válidas', () => {
  assert.ok(eventError({ title: '  ', date: '2026-12-08', start: '09:00', end: '10:00' }));
  assert.ok(eventError({ title: 'x', date: '', start: '09:00', end: '10:00' }));
  assert.ok(eventError({ title: 'x', date: '2026-12-08', start: '25:00', end: '26:00' }));
});
test('eventError null cuando es válido', () => assert.equal(eventError({ title: 'x', date: '2026-12-08', start: '09:00', end: '10:00' }), null));
test('timeByKind suma por tipo dentro del rango', () => {
  const s = emptyState(); s.events.push(ev({}), ev({ kind: 'meeting', start: '15:00', end: '16:00' }), ev({ date: '2026-12-20' }));
  assert.deepEqual(timeByKind(s, '2026-12-07', '2026-12-13'), { focus: 90, meeting: 60, personal: 0 });
});
test('timeByProject ordena desc e ignora eventos sin proyecto', () => {
  const s = emptyState(); s.events.push(ev({ projectId: 'a' }), ev({ projectId: 'b', start: '11:00', end: '14:00' }), ev({}));
  assert.deepEqual(timeByProject(s, '2026-12-07', '2026-12-13'), [{ projectId: 'b', minutes: 180 }, { projectId: 'a', minutes: 90 }]);
});
