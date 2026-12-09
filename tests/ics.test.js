import test from 'node:test';
import assert from 'node:assert/strict';
import { toIcs, parseIcs } from '../js/analytics/ics.js';

const EV = [{ id: 'e1', title: 'Clase, inglés', date: '2026-12-09', start: '18:30', end: '19:30', kind: 'personal' }];
test('toIcs genera un calendario válido con escapes', () => {
  const t = toIcs(EV, '2026-12-09');
  assert.match(t, /^BEGIN:VCALENDAR\r\n/); assert.match(t, /DTSTART:20261209T183000/); assert.match(t, /SUMMARY:Clase\\, inglés/); assert.match(t, /END:VCALENDAR\r\n$/);
});
test('ida y vuelta conserva título, fecha y horas', () => assert.deepEqual(parseIcs(toIcs(EV, '2026-12-09')).events.map(e => [e.title, e.date, e.start, e.end]), [['Clase, inglés', '2026-12-09', '18:30', '19:30']]));
test('parseIcs: TZID, líneas plegadas y eventos de todo el día omitidos', () => {
  const t = 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;TZID=America/Mexico_City:20261210T090000\r\nDTEND;TZID=America/Mexico_City:20261210T100000\r\nSUMMARY:Reunión muy\r\n  larga\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20261211\r\nSUMMARY:Feriado\r\nEND:VEVENT\r\nEND:VCALENDAR';
  const r = parseIcs(t); assert.deepEqual(r.events.map(e => [e.title, e.date, e.start, e.end]), [['Reunión muy larga', '2026-12-10', '09:00', '10:00']]); assert.equal(r.skipped, 1);
});
test('parseIcs: evento que cruza medianoche se recorta a 23:59', () => {
  const r = parseIcs('BEGIN:VEVENT\r\nDTSTART:20261210T230000\r\nDTEND:20261211T010000\r\nSUMMARY:Noche\r\nEND:VEVENT'); assert.equal(r.events[0].end, '23:59');
});
test('parseIcs: texto que no es ICS devuelve lista vacía', () => assert.deepEqual(parseIcs('hola').events, []));
