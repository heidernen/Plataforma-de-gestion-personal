import { today as realToday } from './dates.js';
import { makeSeed, emptyState } from './seed.js';

const KEY = 'astrolabio.v1';
const COLLECTIONS = ['projects', 'tasks', 'events', 'ideas', 'habits', 'habitLogs', 'transactions', 'upcoming', 'reviews'];
let counter = 0;
export const newId = p => uid(p);
const uid = p => `${p}${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function valid(x) {
  return !!x && typeof x === 'object' && x.version === 1 && x.settings && typeof x.settings === 'object' && COLLECTIONS.every(k => Array.isArray(x[k]));
}

export function createStore(storage, todayIso = realToday(), opts = {}) {
  let state = null;
  const subs = new Set();
  const save = () => { try { storage.setItem(KEY, JSON.stringify(state)); } catch { /* cuota llena: seguimos en memoria */ } };
  const fresh = () => (opts.empty ? emptyState() : makeSeed(todayIso));

  try { const raw = storage.getItem(KEY); const parsed = raw ? JSON.parse(raw) : null; state = valid(parsed) ? parsed : null; } catch { state = null; }
  if (!state) { state = fresh(); save(); }

  const upd = (key, id, fn) => { state[key] = state[key].map(x => (x.id === id ? fn(x) : x)); };
  const rm = (key, id) => { state[key] = state[key].filter(x => x.id !== id); };

  const reducers = {
    'task/add': a => state.tasks.push({ id: a.id ?? uid('k'), title: a.title, projectId: a.projectId ?? null, due: a.due ?? null, done: false, doneOn: null, estMin: a.estMin ?? 30, priority: a.priority ?? 2, habitId: a.habitId ?? null }),
    'task/toggle': a => upd('tasks', a.id, t => ({ ...t, done: !t.done, doneOn: t.done ? null : todayIso })),
    'task/update': a => upd('tasks', a.id, t => ({ ...t, ...a.patch })),
    'task/remove': a => rm('tasks', a.id),
    'project/add': a => state.projects.push({ id: a.id ?? uid('p'), name: a.name, area: a.area ?? 'proyectos', color: a.color ?? '#E9C46A', status: 'active' }),
    'project/update': a => upd('projects', a.id, p => ({ ...p, ...a.patch })),
    'project/remove': a => { rm('projects', a.id); state.tasks = state.tasks.map(t => (t.projectId === a.id ? { ...t, projectId: null } : t)); },
    'event/add': a => state.events.push({ id: uid('e'), title: a.title, date: a.date, start: a.start, end: a.end, kind: a.kind ?? 'personal', projectId: a.projectId ?? null }),
    'event/update': a => upd('events', a.id, e => ({ ...e, ...a.patch })),
    'event/remove': a => rm('events', a.id),
    'idea/add': a => state.ideas.push({ id: uid('i'), text: a.text, createdOn: todayIso, tags: a.tags ?? [], status: 'inbox' }),
    'idea/promote': a => upd('ideas', a.id, i => ({ ...i, status: 'promoted', promotedTo: a.to ?? null })),
    'idea/archive': a => upd('ideas', a.id, i => ({ ...i, status: 'archived' })),
    'idea/remove': a => rm('ideas', a.id),
    'habit/add': a => state.habits.push({ id: uid('h'), name: a.name, icon: a.icon ?? 'star', target: a.target ?? 'daily' }),
    'habit/toggle': a => { const has = state.habitLogs.some(l => l.habitId === a.habitId && l.date === a.date); state.habitLogs = has ? state.habitLogs.filter(l => !(l.habitId === a.habitId && l.date === a.date)) : [...state.habitLogs, { habitId: a.habitId, date: a.date }]; },
    'tx/add': a => state.transactions.push({ id: uid('t'), date: a.date ?? todayIso, amount: a.amount, type: a.txType ?? 'expense', category: a.category ?? 'otros', note: a.note ?? '', projectId: a.projectId ?? null, recurring: false }),
    'tx/remove': a => rm('transactions', a.id),
    'upcoming/add': a => state.upcoming.push({ id: uid('u'), title: a.title, amount: a.amount, due: a.due }),
    'upcoming/pay': a => { const u = state.upcoming.find(x => x.id === a.id); if (!u) return; rm('upcoming', a.id); state.transactions.push({ id: uid('t'), date: todayIso, amount: u.amount, type: 'expense', category: 'pagos', note: u.title, projectId: null, recurring: false }); },
    'review/add': a => state.reviews.push({ id: uid('r'), period: a.period, start: a.start, answers: a.answers, createdOn: todayIso }),
    'settings/update': a => { state.settings = { ...state.settings, ...a.patch }; }
  };

  const notify = () => subs.forEach(fn => fn(state));
  return {
    get: () => state,
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    dispatch(action) { const f = reducers[action.type]; if (!f) throw new Error(`Acción desconocida: ${action.type}`); f(action); save(); notify(); },
    reset(o = {}) { state = o.empty ? emptyState() : makeSeed(todayIso); save(); notify(); },
    exportJson: () => JSON.stringify(state, null, 2),
    importJson(text) {
      let parsed; try { parsed = JSON.parse(text); } catch { return { ok: false, error: 'El archivo no es un JSON válido.' }; }
      if (!valid(parsed)) return { ok: false, error: 'El archivo no tiene el formato de Astrolabio (versión 1).' };
      state = parsed; save(); notify(); return { ok: true };
    }
  };
}
