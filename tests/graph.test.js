import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGraph } from '../js/analytics/graph.js';
import { emptyState, makeSeed } from '../js/seed.js';
const T = '2026-12-09';

test('estado vacío: 5 nodos de área y 0 aristas', () => {
  const g = buildGraph(emptyState(), T);
  assert.equal(g.nodes.filter(n => n.kind === 'area').length, 5); assert.equal(g.edges.length, 0);
});
test('seed: hay al menos una arista de cruce (insight) y aristas reales', () => {
  const g = buildGraph(makeSeed(T), T);
  assert.ok(g.edges.some(e => e.kind === 'cruce')); assert.ok(g.edges.some(e => e.kind === 'real'));
});
test('toda arista referencia nodos existentes y pesos positivos', () => {
  const g = buildGraph(makeSeed(T), T); const ids = new Set(g.nodes.map(n => n.id));
  for (const e of g.edges) { assert.ok(ids.has(e.from) && ids.has(e.to), `${e.from}→${e.to}`); assert.ok(e.weight > 0); }
});
test('proyecto con gastos se conecta con finanzas y con eventos con tiempo', () => {
  const s = emptyState(); s.projects.push({ id: 'p', name: 'P', area: 'proyectos', color: '#fff', status: 'active' });
  s.transactions.push({ id: 't', date: T, amount: 5, type: 'expense', category: 'x', note: '', projectId: 'p', recurring: false });
  s.events.push({ id: 'e', title: 'e', date: T, start: '09:00', end: '10:00', kind: 'focus', projectId: 'p' });
  const g = buildGraph(s, T);
  assert.ok(g.edges.some(e => e.from === 'project:p' && e.to === 'finanzas' && e.kind === 'real'));
  assert.ok(g.edges.some(e => e.from === 'project:p' && e.to === 'tiempo' && e.kind === 'real'));
});
test('cada nodo de área trae su brillo 0–100', () => {
  for (const n of buildGraph(makeSeed(T), T).nodes.filter(n => n.kind === 'area')) assert.ok(n.score >= 0 && n.score <= 100);
});
