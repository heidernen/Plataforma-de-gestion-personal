import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';

const mem = (init = {}) => { const d = { ...init }; return { getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; }, d }; };
const TODAY = '2026-12-09';

test('arranca con datos de ejemplo si el storage está vacío', () => {
  const s = createStore(mem(), TODAY);
  assert.equal(s.get().version, 1);
  assert.ok(s.get().tasks.length > 0);
});
test('task/toggle fija doneOn a hoy y persiste', () => {
  const st = mem(); const s = createStore(st, TODAY);
  const t = s.get().tasks.find(t => !t.done);
  s.dispatch({ type: 'task/toggle', id: t.id });
  assert.equal(s.get().tasks.find(x => x.id === t.id).doneOn, TODAY);
  const s2 = createStore(st, TODAY);
  assert.equal(s2.get().tasks.find(x => x.id === t.id).done, true);
});
test('JSON corrupto arranca con semilla sin lanzar', () => {
  const s = createStore(mem({ 'astrolabio.v1': '{no json' }), TODAY);
  assert.ok(s.get().projects.length > 0);
});
test('importJson inválido no cambia el estado', () => {
  const s = createStore(mem(), TODAY); const before = s.exportJson();
  assert.equal(s.importJson('{no json').ok, false);
  assert.equal(s.exportJson(), before);
});
test('importJson con versión desconocida falla', () => {
  const s = createStore(mem(), TODAY);
  const r = s.importJson(JSON.stringify({ ...s.get(), version: 99 }));
  assert.equal(r.ok, false); assert.ok(r.error);
});
test('exportJson → importJson es identidad', () => {
  const s = createStore(mem(), TODAY); const j = s.exportJson();
  assert.equal(s.importJson(j).ok, true); assert.equal(s.exportJson(), j);
});
test('subscribe se llama una vez por dispatch y se puede cancelar', () => {
  const s = createStore(mem(), TODAY); let n = 0; const off = s.subscribe(() => n++);
  s.dispatch({ type: 'idea/add', text: 'x' }); assert.equal(n, 1);
  off(); s.dispatch({ type: 'idea/add', text: 'y' }); assert.equal(n, 1);
});
test('empty:true crea estado vacío válido', () => {
  const s = createStore(mem(), TODAY, { empty: true });
  assert.deepEqual(s.get().tasks, []); assert.equal(s.get().version, 1);
});

test('task/add y project/add respetan el id entregado', () => {
  const s = createStore(mem(), TODAY, { empty: true });
  s.dispatch({ type: 'project/add', id: 'pX', name: 'P' }); s.dispatch({ type: 'task/add', id: 'kX', title: 'T', projectId: 'pX' });
  assert.equal(s.get().projects[0].id, 'pX'); assert.equal(s.get().tasks[0].id, 'kX');
});
test('idea/promote guarda a dónde fue promovida', () => {
  const s = createStore(mem(), TODAY, { empty: true });
  s.dispatch({ type: 'idea/add', text: 'x' }); const id = s.get().ideas[0].id;
  s.dispatch({ type: 'idea/promote', id, to: { kind: 'task', id: 'kX' } });
  assert.equal(s.get().ideas[0].status, 'promoted'); assert.deepEqual(s.get().ideas[0].promotedTo, { kind: 'task', id: 'kX' });
});
