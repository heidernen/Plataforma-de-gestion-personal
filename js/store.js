import { today as realToday } from './dates.js';
import { makeSeed, emptyState } from './seed.js';
import { sanitizeState } from './sanitize.js';
import { applyRules } from './analytics/rules.js';
import { addDays } from './dates.js';

export const STORAGE_KEY = 'astrolabio.v1';
const KEY = STORAGE_KEY;
let counter = 0;
export const newId = p => uid(p);
const uid = p => `${p}${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export function createStore(storage, today = realToday, opts = {}) {
  const nowIso = typeof today === 'function' ? today : () => today;
  let state = null, notice = null;
  const subs = new Set();
  const save = () => { try { storage.setItem(KEY, JSON.stringify(state)); } catch { /* cuota llena: seguimos en memoria */ } };
  const fresh = () => sanitizeState(opts.empty ? emptyState() : makeSeed(nowIso()));
  const backup = raw => { try { storage.setItem(`${KEY}.bak-${Date.now()}`, raw); } catch { /* sin espacio */ } };

  let raw = null; try { raw = storage.getItem(KEY); } catch { raw = null; }
  if (raw != null) {
    let parsed; try { parsed = JSON.parse(raw); } catch { parsed = undefined; }
    state = parsed === undefined ? null : sanitizeState(parsed);
    if (!state) { backup(raw); notice = 'No pudimos leer tus datos guardados. Conservamos una copia de respaldo y empezamos con datos de ejemplo.'; }
  }
  if (!state) state = fresh();
  applyRules(state, nowIso()); save();

  const upd = (key, id, fn) => { state[key] = state[key].map(x => (x.id === id ? fn(x) : x)); };
  const rm = (key, id) => { state[key] = state[key].filter(x => x.id !== id); };

  const reducers = {
    'task/add': a => state.tasks.push({ id: a.id ?? uid('k'), title: a.title, projectId: a.projectId ?? null, due: a.due ?? null, done: false, doneOn: null, estMin: a.estMin ?? 30, priority: a.priority ?? 2, habitId: a.habitId ?? null }),
    'task/toggle': a => upd('tasks', a.id, t => ({ ...t, done: !t.done, doneOn: t.done ? null : nowIso() })),
    'task/update': a => upd('tasks', a.id, t => ({ ...t, ...a.patch })),
    'task/remove': a => rm('tasks', a.id),
    'project/add': a => state.projects.push({ id: a.id ?? uid('p'), name: a.name, area: a.area ?? 'proyectos', color: a.color ?? '#E9C46A', status: 'active' }),
    'project/update': a => upd('projects', a.id, p => ({ ...p, ...a.patch })),
    'project/remove': a => { rm('projects', a.id); state.tasks = state.tasks.map(t => (t.projectId === a.id ? { ...t, projectId: null } : t)); },
    'event/add': a => state.events.push({ id: uid('e'), title: a.title, date: a.date, start: a.start, end: a.end, kind: a.kind ?? 'personal', projectId: a.projectId ?? null }),
    'event/update': a => upd('events', a.id, e => ({ ...e, ...a.patch })),
    'event/remove': a => rm('events', a.id),
    'idea/add': a => state.ideas.push({ id: uid('i'), text: a.text, createdOn: nowIso(), tags: a.tags ?? [], status: 'inbox' }),
    'idea/promote': a => upd('ideas', a.id, i => ({ ...i, status: 'promoted', promotedTo: a.to ?? null })),
    'idea/archive': a => upd('ideas', a.id, i => ({ ...i, status: 'archived' })),
    'idea/remove': a => rm('ideas', a.id),
    'habit/add': a => state.habits.push({ id: uid('h'), name: a.name, icon: a.icon ?? 'star', target: a.target ?? 'daily', ...(a.goalQty > 0 ? { goalQty: a.goalQty, unit: a.unit ?? '' } : {}), pauses: [] }),
    'habit/toggle': a => { const has = state.habitLogs.some(l => l.habitId === a.habitId && l.date === a.date); state.habitLogs = has ? state.habitLogs.filter(l => !(l.habitId === a.habitId && l.date === a.date)) : [...state.habitLogs, { habitId: a.habitId, date: a.date }]; },
    'habit/update': a => upd('habits', a.id, x => ({ ...x, ...a.patch })),
    'habit/remove': a => { rm('habits', a.id); state.habitLogs = state.habitLogs.filter(l => l.habitId !== a.id); state.tasks = state.tasks.map(t => (t.habitId === a.id ? { ...t, habitId: null } : t)); },
    'tx/add': a => state.transactions.push({ id: uid('t'), date: a.date ?? nowIso(), amount: a.amount, type: a.txType ?? 'expense', category: a.category ?? 'otros', note: a.note ?? '', projectId: a.projectId ?? null, recurring: false }),
    'tx/restore': a => { if (a.tx && !state.transactions.some(t => t.id === a.tx.id)) state.transactions.push({ ...a.tx }); },
    'tx/remove': a => rm('transactions', a.id),
    'upcoming/add': a => state.upcoming.push({ id: uid('u'), title: a.title, amount: a.amount, due: a.due }),
    'upcoming/pay': a => { const u = state.upcoming.find(x => x.id === a.id); if (!u) return; rm('upcoming', a.id); state.transactions.push({ id: uid('t'), date: nowIso(), amount: u.amount, type: 'expense', category: 'pagos', note: u.title, projectId: null, recurring: false }); },
    'review/add': a => state.reviews.push({ id: uid('r'), period: a.period, start: a.start, answers: a.answers, createdOn: nowIso() }),
    'rule/add': a => { state.rules.push({ id: uid('r'), kind: a.rule.kind, every: a.rule.every, startOn: a.rule.startOn, until: a.rule.until ?? null, lastGen: null, template: a.rule.template }); applyRules(state, nowIso()); },
    'rule/remove': a => rm('rules', a.id),
    'rules/run': () => applyRules(state, nowIso()),
    'tx/addMany': a => { for (const t of a.items) state.transactions.push({ id: uid('t'), date: t.date, amount: t.amount, type: t.type, category: t.category, note: t.note ?? '', projectId: null, recurring: false }); },
    'event/addMany': a => { for (const e of a.events) state.events.push({ id: uid('e'), title: e.title, date: e.date, start: e.start, end: e.end, kind: e.kind ?? 'personal', projectId: null }); },
    'habit/log': a => { state.habitLogs = state.habitLogs.filter(l => !(l.habitId === a.habitId && l.date === a.date)); if (a.qty > 0) state.habitLogs.push({ habitId: a.habitId, date: a.date, qty: a.qty }); },
    'habit/pause': a => upd('habits', a.id, x => ({ ...x, pauses: [...(x.pauses || []), { from: nowIso(), to: addDays(nowIso(), a.days - 1) }] })),
    'habit/resume': a => upd('habits', a.id, x => ({ ...x, pauses: (x.pauses || []).map(p => (p.to >= nowIso() ? { ...p, to: addDays(nowIso(), -1) } : p)).filter(p => p.from <= p.to) })),
    'budget/set': a => { const b = { ...(state.settings.categoryBudgets || {}) }; if (a.amount > 0) b[a.category] = a.amount; else delete b[a.category]; state.settings = { ...state.settings, categoryBudgets: b }; },
    'settings/update': a => { state.settings = { ...state.settings, ...a.patch }; }
  };

  const notify = () => subs.forEach(fn => fn(state));
  return {
    notice,
    get: () => state,
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    dispatch(action) { const f = reducers[action.type]; if (!f) throw new Error(`Acción desconocida: ${action.type}`); f(action); save(); notify(); },
    reset(o = {}) { try { storage.setItem(`${KEY}.prev`, JSON.stringify(state)); } catch { /* sin espacio */ } state = sanitizeState(o.empty ? emptyState() : makeSeed(nowIso())); save(); notify(); },
    exportJson: () => JSON.stringify(state, null, 2),
    importJson(text) {
      let parsed; try { parsed = JSON.parse(text); } catch { return { ok: false, error: 'El archivo no es un JSON válido.' }; }
      const clean = sanitizeState(parsed);
      if (!clean) return { ok: false, error: 'El archivo no tiene el formato de Astrolabio (versión 1).' };
      try { storage.setItem(`${KEY}.prev`, JSON.stringify(state)); } catch { /* sin espacio */ }
      state = clean; save(); notify(); return { ok: true };
    }
  };
}
