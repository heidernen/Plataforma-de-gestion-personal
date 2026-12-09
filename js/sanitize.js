// Saneado de estado cargado o importado: descarta lo irrecuperable y normaliza el resto,
// de modo que ninguna vista reciba nulos, NaN ni valores de CSS arbitrarios.
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/, RE_TIME = /^([01]\d|2[0-3]):[0-5]\d$/, RE_HEX = /^#[0-9a-f]{3,8}$/i;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, d = '') => (typeof v === 'string' ? v : d);
const idOf = v => (typeof v === 'string' && v ? v : null);
const date = v => (typeof v === 'string' && RE_DATE.test(v) ? v : null);
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const money = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1e12 ? v : null);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const orNull = v => (typeof v === 'string' && v ? v : null);

const CLEAN = {
  projects: p => { const id = idOf(p.id), name = str(p.name).trim(); return id && name ? { id, name, area: str(p.area, 'proyectos'), color: RE_HEX.test(str(p.color)) ? p.color : '#E9C46A', status: oneOf(p.status, ['active', 'paused', 'done'], 'active') } : null; },
  tasks: t => { const id = idOf(t.id), title = str(t.title).trim(); return id && title ? { id, title, projectId: orNull(t.projectId), due: date(t.due), done: t.done === true, doneOn: t.done === true ? date(t.doneOn) : null, estMin: num(t.estMin, 0) > 0 ? t.estMin : 30, priority: oneOf(t.priority, [1, 2, 3], 2), habitId: orNull(t.habitId) } : null; },
  events: e => { const id = idOf(e.id), d = date(e.date); return id && d && RE_TIME.test(str(e.start)) && RE_TIME.test(str(e.end)) ? { id, title: str(e.title, 'Evento'), date: d, start: e.start, end: e.end, kind: oneOf(e.kind, ['focus', 'meeting', 'personal'], 'personal'), projectId: orNull(e.projectId) } : null; },
  ideas: i => { const id = idOf(i.id), text = str(i.text).trim(); if (!id || !text) return null; const o = { id, text, createdOn: date(i.createdOn) || '2000-01-01', tags: Array.isArray(i.tags) ? i.tags.filter(x => typeof x === 'string').slice(0, 5) : [], status: oneOf(i.status, ['inbox', 'promoted', 'archived'], 'inbox') }; if (isObj(i.promotedTo) && idOf(i.promotedTo.id) && ['project', 'task'].includes(i.promotedTo.kind)) o.promotedTo = { kind: i.promotedTo.kind, id: i.promotedTo.id }; return o; },
  habits: h => { const id = idOf(h.id), name = str(h.name).trim(); return id && name ? { id, name, icon: str(h.icon, 'star'), target: h.target === 'daily' || (typeof h.target === 'number' && h.target >= 1 && h.target <= 7) ? h.target : 'daily' } : null; },
  habitLogs: l => (idOf(l.habitId) && date(l.date) ? { habitId: l.habitId, date: l.date } : null),
  transactions: t => { const id = idOf(t.id), d = date(t.date), amount = money(t.amount); return id && d && amount ? { id, date: d, amount, type: oneOf(t.type, ['expense', 'income'], 'expense'), category: str(t.category, 'otros') || 'otros', note: str(t.note), projectId: orNull(t.projectId), recurring: t.recurring === true } : null; },
  upcoming: u => { const id = idOf(u.id), d = date(u.due), amount = money(u.amount); return id && d && amount ? { id, title: str(u.title, 'Pago'), amount, due: d } : null; },
  reviews: r => { const id = idOf(r.id), s = date(r.start); return id && s ? { id, period: oneOf(r.period, ['week', 'month'], 'week'), start: s, answers: isObj(r.answers) ? Object.fromEntries(Object.entries(r.answers).filter(([, v]) => typeof v === 'string')) : {}, createdOn: date(r.createdOn) || s } : null; }
};
export const COLLECTIONS = Object.keys(CLEAN);

/** Devuelve un estado válido o null si no es un estado de la versión 1. */
export function sanitizeState(x) {
  if (!isObj(x) || x.version !== 1) return null;
  const s = isObj(x.settings) ? x.settings : {};
  const out = { version: 1, settings: { currency: str(s.currency, '$').slice(0, 4) || '$', monthlyBudget: num(s.monthlyBudget, 0) >= 0 ? num(s.monthlyBudget, 0) : 0, name: str(s.name).slice(0, 40) } };
  for (const k of COLLECTIONS) out[k] = (Array.isArray(x[k]) ? x[k] : []).filter(isObj).map(CLEAN[k]).filter(Boolean);
  return out;
}
