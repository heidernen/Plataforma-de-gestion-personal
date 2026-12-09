// Fechas como cadenas ISO locales YYYY-MM-DD. Nunca usar toISOString() para días.
const pad = n => String(n).padStart(2, '0');
const parse = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = dt => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;

export const today = () => fmt(new Date());
export const addDays = (iso, n) => { const d = parse(iso); d.setDate(d.getDate() + n); return fmt(d); };
export const range = (a, b) => { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };
export const weekStart = iso => { const d = parse(iso); return addDays(iso, -((d.getDay() + 6) % 7)); };
export const monthStart = iso => iso.slice(0, 8) + '01';
export const daysInMonth = iso => { const [y, m] = iso.split('-').map(Number); return new Date(y, m, 0).getDate(); };
export const dow = iso => (parse(iso).getDay() + 6) % 7; // 0 = lunes
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fmtLong = iso => { const d = parse(iso); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
export const monthName = iso => MESES[parse(iso).getMonth()];
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
