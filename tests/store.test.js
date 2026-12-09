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

// ---- Revisión final: persistencia, importación y fecha ----
const baks = st => Object.keys(st.d).filter(k => k.startsWith('astrolabio.v1.bak-'));
test('C1: JSON corrupto se respalda antes de reemplazar y avisa', () => {
  const st = mem({ 'astrolabio.v1': '{truncado' }); const s = createStore(st, TODAY);
  assert.equal(baks(st).length, 1); assert.equal(st.d[baks(st)[0]], '{truncado'); assert.ok(s.notice);
});
test('C1: esquema antiguo sin colecciones se migra sin perder datos', () => {
  const old = { version: 1, settings: { currency: '$', monthlyBudget: 5, name: 'x' }, projects: [{ id: 'OLD', name: 'Viejo', area: 'proyectos', color: '#fff', status: 'active' }], tasks: [] };
  const s = createStore(mem({ 'astrolabio.v1': JSON.stringify(old) }), TODAY);
  assert.equal(s.get().projects[0].id, 'OLD'); assert.deepEqual(s.get().reviews, []);
});
test('C1: versión futura se respalda y no se pierde', () => {
  const st = mem({ 'astrolabio.v1': JSON.stringify({ version: 2, settings: {} }) }); createStore(st, TODAY);
  assert.equal(baks(st).length, 1);
});
test('C2: importar elementos inválidos los sanea en vez de romper', () => {
  const s = createStore(mem(), TODAY, { empty: true }); const j = JSON.parse(s.exportJson());
  j.tasks = [null, { id: 'x' }, { id: 'ok', title: 'Bien', done: false }];
  j.transactions = [{ id: 't1', date: '2026-12-01', type: 'expense', category: 'x' }, { id: 't2', date: '2026-12-01', amount: 5, type: 'expense', category: 'x' }];
  j.events = [{ id: 'e', title: 'e', date: '2026-12-01', start: '09:00', end: '10:00', kind: 'raro' }];
  j.projects = [{ id: 'p', name: 'P', color: 'url(http://evil)', status: 'active' }];
  assert.equal(s.importJson(JSON.stringify(j)).ok, true);
  const st = s.get();
  assert.deepEqual(st.tasks.map(t => t.id), ['ok']); assert.deepEqual(st.transactions.map(t => t.id), ['t2']);
  assert.equal(st.events[0].kind, 'personal'); assert.match(st.projects[0].color, /^#[0-9a-f]{3,8}$/i);
  assert.ok(Number.isFinite(st.tasks[0].estMin));
});
test('C3: importar guarda copia del estado anterior', () => {
  const st = mem(); const s = createStore(st, TODAY); const before = s.exportJson();
  assert.equal(s.importJson(s.exportJson()).ok, true);
  assert.equal(st.d['astrolabio.v1.prev'], JSON.stringify(JSON.parse(before)));
});
test('I9: el store usa la fecha actual cuando recibe una función', () => {
  let day = '2026-12-09'; const s = createStore(mem(), () => day);
  const [a, b] = s.get().tasks.filter(t => !t.done);
  s.dispatch({ type: 'task/toggle', id: a.id }); day = '2026-12-10'; s.dispatch({ type: 'task/toggle', id: b.id });
  assert.equal(s.get().tasks.find(t => t.id === a.id).doneOn, '2026-12-09'); assert.equal(s.get().tasks.find(t => t.id === b.id).doneOn, '2026-12-10');
});
test('I11: habit/update renombra y habit/remove limpia registros y tareas ligadas', () => {
  const s = createStore(mem(), TODAY, { empty: true });
  s.dispatch({ type: 'habit/add', name: 'A' }); const id = s.get().habits[0].id;
  s.dispatch({ type: 'habit/toggle', habitId: id, date: TODAY }); s.dispatch({ type: 'task/add', title: 't', habitId: id });
  s.dispatch({ type: 'habit/update', id, patch: { name: 'B' } }); assert.equal(s.get().habits[0].name, 'B');
  s.dispatch({ type: 'habit/remove', id });
  assert.equal(s.get().habits.length, 0); assert.equal(s.get().habitLogs.length, 0); assert.equal(s.get().tasks[0].habitId, null);
});
test('tx/restore devuelve un movimiento eliminado (deshacer)', () => {
  const mem = new Map(); const st = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
  const s = createStore(st, '2026-12-09');
  s.dispatch({ type: 'tx/add', amount: 7.25, txType: 'expense', category: 'prueba', date: '2026-12-09' });
  const tx = s.get().transactions.find(t => t.category === 'prueba');
  s.dispatch({ type: 'tx/remove', id: tx.id });
  assert.equal(s.get().transactions.some(t => t.id === tx.id), false);
  s.dispatch({ type: 'tx/restore', tx });
  assert.equal(s.get().transactions.filter(t => t.id === tx.id).length, 1);
  s.dispatch({ type: 'tx/restore', tx });
  assert.equal(s.get().transactions.filter(t => t.id === tx.id).length, 1, 'no duplica');
});
