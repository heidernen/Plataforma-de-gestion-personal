import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, parseAmount, importTransactions } from '../js/analytics/csv.js';

test('parseCsv: comillas, separador ; y saltos', () => assert.deepEqual(parseCsv('a;b\n"x;y";2\r\n'), [['a', 'b'], ['x;y', '2']]));
test('parseCsv: separador coma y comillas escapadas', () => assert.deepEqual(parseCsv('a,"he said ""hi"""\n1,2'), [['a', 'he said "hi"'], ['1', '2']]));
test('parseAmount entiende formatos comunes', () => {
  assert.equal(parseAmount('1,234.50'), 1234.5); assert.equal(parseAmount('1.234,50'), 1234.5); assert.equal(parseAmount('-12,5'), -12.5);
  assert.equal(parseAmount('$12.50'), 12.5); assert.equal(parseAmount('(12.50)'), -12.5); assert.equal(parseAmount('abc'), null);
});
const RULES = [{ kw: 'uber', category: 'transporte' }];
test('importTransactions: fechas dd/mm/aaaa, signo, categorías por regla', () => {
  const r = importTransactions('Fecha,Descripción,Monto\n05/12/2026,UBER TRIP,-12.50\n06/12/2026,Nómina,2000\n', { existing: [], rules: RULES });
  assert.deepEqual(r.items.map(t => [t.date, t.amount, t.type, t.category, t.note]), [['2026-12-05', 12.5, 'expense', 'transporte', 'UBER TRIP'], ['2026-12-06', 2000, 'income', 'ingresos', 'Nómina']]);
});
test('importTransactions: columnas cargo/abono y fecha ISO', () => {
  const r = importTransactions('date;description;debit;credit\n2026-12-01;Super;45,30;\n2026-12-02;Reembolso;;10', { existing: [], rules: [] });
  assert.deepEqual(r.items.map(t => [t.type, t.amount]), [['expense', 45.3], ['income', 10]]);
});
test('importTransactions: omite duplicados y reporta filas inválidas', () => {
  const ex = [{ date: '2026-12-05', amount: 12.5, note: 'UBER TRIP' }];
  const r = importTransactions('Fecha,Descripción,Monto\n05/12/2026,UBER TRIP,-12.50\nno-fecha,X,5\n07/12/2026,Café,-3', { existing: ex, rules: [] });
  assert.equal(r.items.length, 1); assert.equal(r.skipped, 1); assert.equal(r.errors.length, 1);
});
test('importTransactions: sin columnas reconocibles da error claro', () => assert.match(importTransactions('x,y\n1,2', { existing: [], rules: [] }).error, /columnas/i));
