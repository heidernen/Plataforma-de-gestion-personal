const RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const minutesBetween = (a, b) => toMin(b) - toMin(a);

export function eventError(e) {
  if (!e.title || !e.title.trim()) return 'Escribe un título para el evento.';
  if (!e.date) return 'Elige una fecha.';
  if (!RE.test(e.start || '') || !RE.test(e.end || '')) return 'Usa horas válidas (HH:MM).';
  if (minutesBetween(e.start, e.end) <= 0) return 'La hora de fin debe ser posterior al inicio.';
  return null;
}

const inRange = (e, a, b) => e.date >= a && e.date <= b;

export function timeByKind(state, startIso, endIso) {
  const out = { focus: 0, meeting: 0, personal: 0 };
  for (const e of state.events.filter(e => inRange(e, startIso, endIso))) out[e.kind] = (out[e.kind] || 0) + Math.max(0, minutesBetween(e.start, e.end));
  return out;
}

export function timeByProject(state, startIso, endIso) {
  const m = {};
  for (const e of state.events.filter(e => e.projectId && inRange(e, startIso, endIso))) m[e.projectId] = (m[e.projectId] || 0) + Math.max(0, minutesBetween(e.start, e.end));
  return Object.entries(m).map(([projectId, minutes]) => ({ projectId, minutes })).sort((a, b) => b.minutes - a.minutes);
}
