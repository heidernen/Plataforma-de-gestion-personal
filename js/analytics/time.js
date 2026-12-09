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

/** Geometría de un día: posición en px, altura mínima táctil y columnas para eventos que se solapan (visualmente). */
export function layoutEvents(evs, { px, h0, h1, minH }) {
  const items = [];
  for (const e of evs) {
    const a = Math.max(h0 * 60, minutesBetween('00:00', e.start)), b = Math.min(h1 * 60, minutesBetween('00:00', e.end));
    if (b <= a) continue; // fuera del horario visible
    const top = ((a - h0 * 60) / 60) * px, height = Math.max(minH, ((b - a) / 60) * px - 2);
    items.push({ id: e.id, top, height, bottom: top + height, col: 0, cols: 1 });
  }
  items.sort((x, y) => x.top - y.top || y.bottom - x.bottom);
  let cluster = [], clusterEnd = -Infinity, colEnds = [];
  const close = () => { for (const it of cluster) it.cols = colEnds.length; cluster = []; colEnds = []; };
  for (const it of items) {
    if (it.top >= clusterEnd) { close(); clusterEnd = -Infinity; }
    let c = colEnds.findIndex(end => end <= it.top); if (c < 0) { c = colEnds.length; colEnds.push(0); }
    colEnds[c] = it.bottom; it.col = c; cluster.push(it); clusterEnd = Math.max(clusterEnd, it.bottom);
  }
  close();
  return items.map(({ bottom, ...rest }) => rest);
}
