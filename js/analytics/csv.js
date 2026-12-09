// Importación de movimientos desde CSV de banco (coma, punto y coma o tabulador; fechas ISO o dd/mm/aaaa).

export function parseCsv(text) {
  const first = text.split(/\r?\n/, 1)[0] || '';
  const delim = [',', ';', '\t'].map(c => [c, (first.match(new RegExp(c === '\t' ? '\t' : `\\${c}`, 'g')) || []).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x.trim() !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some(x => x.trim() !== '')) rows.push(row);
  return rows.map(r => r.map(x => x.trim()));
}

export function parseAmount(raw) {
  let s = String(raw ?? '').trim(); if (!s) return null;
  const neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /-$/.test(s);
  s = s.replace(/[^\d.,]/g, ''); if (!/\d/.test(s)) return null;
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc >= 0) s = /,\d{1,2}$/.test(s) && s.indexOf(',') === lc ? s.replace(',', '.') : s.replace(/,/g, '');
  const n = Number(s); return Number.isFinite(n) ? (neg ? -n : n) : null;
}

const norm = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const COLS = { date: /^(fecha|date|dia|fecha de operacion|fecha operacion)$/, desc: /^(descripcion|concepto|description|detalle|memo|referencia|payee|note|nota|movimiento)$/, amount: /^(monto|importe|amount|valor|cantidad)$/, debit: /^(cargo|cargos|debito|debit|retiro|retiros|egreso|egresos)$/, credit: /^(abono|abonos|credito|credit|deposito|depositos|ingreso|ingresos)$/ };

function parseDate(v) {
  let y, m, d, x;
  if ((x = /^(\d{4})-(\d{2})-(\d{2})/.exec(v))) [y, m, d] = [x[1], x[2], x[3]].map(Number);
  else if ((x = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v))) [d, m, y] = [x[1], x[2], x[3]].map(Number);
  else return null;
  const dt = new Date(y, m - 1, d); if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export const DEFAULT_RULES = [['uber', 'transporte'], ['didi', 'transporte'], ['gasolin', 'transporte'], ['metro', 'transporte'], ['super', 'comida'], ['walmart', 'comida'], ['restaurante', 'comida'], ['cafe', 'comida'], ['starbucks', 'comida'], ['netflix', 'ocio'], ['spotify', 'ocio'], ['cine', 'ocio'], ['farmacia', 'salud'], ['renta', 'hogar'], ['luz', 'hogar'], ['internet', 'hogar'], ['nomina', 'ingresos'], ['salario', 'ingresos']].map(([kw, category]) => ({ kw, category }));

/** @returns {{items, skipped, errors}|{error}} */
export function importTransactions(text, { existing = [], rules = [] } = {}) {
  const rows = parseCsv(String(text || '')); if (rows.length < 2) return { error: 'El archivo no tiene filas para importar.' };
  const head = rows[0].map(norm), find = re => head.findIndex(h => re.test(h));
  const ix = { date: find(COLS.date), desc: find(COLS.desc), amount: find(COLS.amount), debit: find(COLS.debit), credit: find(COLS.credit) };
  if (ix.date < 0 || (ix.amount < 0 && ix.debit < 0 && ix.credit < 0)) return { error: 'No encontramos columnas de fecha y monto (o cargo/abono) en la primera fila.' };
  const have = new Set(existing.map(t => `${t.date}|${t.amount}|${(t.note || '').trim()}`)), items = [], errors = []; let skipped = 0;
  const kws = [...rules, ...DEFAULT_RULES].map(r => ({ kw: norm(r.kw), category: r.category }));
  rows.slice(1).forEach((r, i) => {
    const date = parseDate((r[ix.date] || '').trim());
    if (!date) { errors.push({ row: i + 2, reason: 'fecha no válida' }); return; }
    let signed = null;
    if (ix.amount >= 0) signed = parseAmount(r[ix.amount]);
    else { const d = parseAmount(r[ix.debit]), c = parseAmount(r[ix.credit]); signed = d ? -Math.abs(d) : c ? Math.abs(c) : null; }
    if (signed === null || signed === 0) { errors.push({ row: i + 2, reason: 'monto no válido' }); return; }
    const note = (ix.desc >= 0 ? r[ix.desc] || '' : '').slice(0, 120), type = signed < 0 ? 'expense' : 'income', amount = Math.round(Math.abs(signed) * 100) / 100;
    if (have.has(`${date}|${amount}|${note.trim()}`)) { skipped++; return; }
    const hit = kws.find(k => k.kw && norm(note).includes(k.kw));
    items.push({ date, amount, type, category: hit ? hit.category : type === 'income' ? 'ingresos' : 'otros', note });
  });
  return { items, skipped, errors };
}
