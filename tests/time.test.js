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

import { layoutEvents } from '../js/analytics/time.js';
const O = { px: 40, h0: 6, h1: 22, minH: 44 };
test('layoutEvents: un evento corto mide al menos 44 px', () => {
  const [r] = layoutEvents([{ id: 'a', start: '09:00', end: '09:15' }], O);
  assert.equal(r.top, 120); assert.equal(r.height, 44); assert.equal(r.col, 0); assert.equal(r.cols, 1);
});
test('layoutEvents: eventos que se solapan van en columnas distintas', () => {
  const r = layoutEvents([{ id: 'a', start: '09:00', end: '10:00' }, { id: 'b', start: '09:30', end: '10:30' }], O);
  assert.deepEqual(r.map(x => [x.col, x.cols]), [[0, 2], [1, 2]]);
});
test('layoutEvents: dos eventos cortos seguidos no se tapan por la altura mínima', () => {
  const r = layoutEvents([{ id: 'a', start: '09:00', end: '09:15' }, { id: 'b', start: '09:30', end: '09:45' }], O);
  assert.equal(r[0].cols, 2); assert.notEqual(r[0].col, r[1].col);
});
test('layoutEvents: eventos separados quedan a todo el ancho; fuera de rango se recortan', () => {
  const r = layoutEvents([{ id: 'a', start: '07:00', end: '08:00' }, { id: 'b', start: '12:00', end: '13:00' }, { id: 'c', start: '23:00', end: '23:30' }], O);
  assert.deepEqual(r.filter(x => x.id !== 'c').map(x => x.cols), [1, 1]);
  assert.equal(r.some(x => x.id === 'c'), false, 'un evento fuera del horario visible no se dibuja');
});
