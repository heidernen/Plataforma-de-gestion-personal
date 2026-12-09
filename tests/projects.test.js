import test from 'node:test';
import assert from 'node:assert/strict';
import { projectStats } from '../js/analytics/projects.js';
import { emptyState } from '../js/seed.js';
const T = '2026-12-09';
const base = () => { const s = emptyState(); s.projects.push({ id: 'p', name: 'P', area: 'proyectos', color: '#fff', status: 'active' }); return s; };
const task = (o) => ({ id: Math.random() + '', title: 't', projectId: 'p', due: null, done: false, doneOn: null, estMin: 30, priority: 2, habitId: null, ...o });

test('proyecto sin datos: progreso null y sin actividad', () => {
  const r = projectStats(base(), base().projects[0], T);
  assert.equal(r.progress, null); assert.equal(r.idleDays, null); assert.equal(r.open, 0);
});
test('progreso, abiertas, minutos planificados y gasto', () => {
  const s = base(); s.tasks.push(task({ done: true, doneOn: '2026-11-20' }), task({ estMin: 45 }), task({ estMin: 15 }));
  s.transactions.push({ id: 't', date: T, amount: 70, type: 'expense', category: 'x', note: '', projectId: 'p', recurring: false });
  const r = projectStats(s, s.projects[0], T);
  assert.equal(r.done, 1); assert.equal(r.open, 2); assert.ok(Math.abs(r.progress - 1 / 3) < 1e-9); assert.equal(r.plannedMin, 60); assert.equal(r.spent, 70);
});
test('días sin actividad usa la última tarea hecha, evento pasado o gasto', () => {
  const s = base(); s.tasks.push(task({ done: true, doneOn: '2026-11-25' })); s.events.push({ id: 'e', title: 'e', date: '2026-12-30', start: '09:00', end: '10:00', kind: 'focus', projectId: 'p' });
  assert.equal(projectStats(s, s.projects[0], T).idleDays, 14);
});
