import { h, toast } from '../ui/dom.js';
import { stagger, countUp } from '../ui/motion.js';
import { flowRiver, bars } from '../ui/charts.js';
import { addDays, monthStart, daysInMonth, monthName, fmtLong } from '../dates.js';
import { money, pct } from '../format.js';
import { dailySeries, nextPayments } from '../analytics/finance.js';
import { categoryBudgets } from '../analytics/budgets.js';
import { importTransactions } from '../analytics/csv.js';
import { repeatSelect, EVERY } from '../ui/repeat.js';
import { pctChange } from '../analytics/stats.js';

let month = null, catFilter = 'todas', csvPreview = null;
const shiftMonth = (iso, n) => { const [y, m] = iso.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; };
const inMonth = (t, ms) => t.date >= ms && t.date <= addDays(ms, daysInMonth(ms) - 1);
const sum = (list, type) => list.filter(t => t.type === type).reduce((a, t) => a + t.amount, 0);
const when = d => (d < 0 ? `vencido hace ${-d} d` : d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`);

export function render(ctx) {
  const { store, today } = ctx;
  month ??= monthStart(today);
  const host = h('div', { class: 'stack' });
  let first = ctx.animate;
  const update = () => { host.replaceChildren(...build()); if (first) { stagger(host); first = false; } };

  function build() {
    const state = store.get(), c = state.settings.currency;
    const txs = state.transactions.filter(t => inMonth(t, month)), prev = state.transactions.filter(t => inMonth(t, shiftMonth(month, -1)));
    const gasto = sum(txs, 'expense'), ingreso = sum(txs, 'income'), budget = state.settings.monthlyBudget;
    const used = budget > 0 ? gasto / budget : null;
    const endIso = month === monthStart(today) ? today : addDays(month, daysInMonth(month) - 1);

    const kpi = (label, value, fmt) => { const big = h('div', { class: 'mid' }); countUp(big, value, { format: fmt }); return h('div', { class: 'card' }, h('div', { class: 'label' }, h('span', { 'aria-hidden': 'true' }, ({ Ingresos: '💵 ', Gastos: '🧾 ', Ahorro: '🐷 ' })[label] || ''), label), big); };
    const head = h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Finanzas'), h('p', {}, 'Tu dinero, mes a mes, conectado con tus proyectos.')),
      h('div', { class: 'row' }, h('button', { class: 'btn ghost small', 'aria-label': 'Mes anterior', onclick: () => { month = shiftMonth(month, -1); catFilter = 'todas'; update(); } }, '‹'),
        h('strong', { class: 'num', style: { minWidth: '9ch', textAlign: 'center', textTransform: 'capitalize' } }, `${monthName(month)} ${month.slice(0, 4)}`),
        h('button', { class: 'btn ghost small', 'aria-label': 'Mes siguiente', disabled: month >= monthStart(today), onclick: () => { month = shiftMonth(month, 1); catFilter = 'todas'; update(); } }, '›')));

    const kpis = h('div', { class: 'grid three kpis' },
      kpi('Ingresos', ingreso, n => money(n, c)), kpi('Gastos', gasto, n => money(n, c)),
      kpi('Ahorro', ingreso - gasto, n => money(n, c)),
      h('div', { class: 'card' }, h('div', { class: 'label' }, 'Presupuesto usado'), h('div', { class: 'mid' }, used === null ? '—' : pct(used)),
        used !== null && h('div', { class: 'bar', style: { marginTop: '8px' }, role: 'progressbar', 'aria-valuenow': Math.round(used * 100), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Presupuesto usado' }, h('i', { class: used > 1 ? 'over' : '', style: { width: `${Math.min(100, used * 100)}%` } }))));

    const series = dailySeries(state, month, endIso);
    const flow = h('section', { class: 'card', 'aria-labelledby': 'h-flow' }, h('div', { class: 'card-head' }, h('h2', { id: 'h-flow' }, 'Flujo del mes'),
      h('span', { class: 'row label' }, h('span', { class: 'row' }, h('i', { class: 'dot', style: { background: 'var(--a-habitos)' } }), 'Gasto diario'), h('span', { class: 'row' }, h('i', { class: 'dot', style: { background: 'var(--a-finanzas)' } }), 'Ingreso'))),
      flowRiver(series, { currency: c }));

    const cats = {}; for (const t of txs.filter(t => t.type === 'expense')) cats[t.category] = (cats[t.category] || 0) + t.amount;
    const prevCats = {}; for (const t of prev.filter(t => t.type === 'expense')) prevCats[t.category] = (prevCats[t.category] || 0) + t.amount;
    const catList = Object.entries(cats).sort((a, b) => b[1] - a[1]);
    const catCard = h('section', { class: 'card', 'aria-labelledby': 'h-cat' }, h('h2', { id: 'h-cat' }, 'Gasto por categoría'),
      catList.length ? [bars(catList.map(([label, value]) => ({ label, value })), { currency: c }),
        h('ul', { class: 'list', style: { marginTop: 'var(--s3)' } }, ...catList.slice(0, 5).map(([k, v]) => { const ch = pctChange(prevCats[k] || 0, v); return h('li', {}, h('span', { class: 'grow clip' }, k), ch === null ? h('span', { class: 'delta flat' }, '— sin mes previo') : h('span', { class: `delta ${ch > 0 ? 'down' : ch < 0 ? 'up' : 'flat'}` }, `${ch > 0 ? '▲' : ch < 0 ? '▼' : '='} ${Math.abs(Math.round(ch * 100))}% vs. mes anterior`)); }))]
        : h('div', { class: 'empty' }, h('strong', {}, 'Sin gastos este mes'), 'Registra un movimiento para ver tus categorías.'));

    // alta de movimiento
    const err = h('div', { class: 'err', role: 'alert', id: 'tx-err' });
    const f = { amount: h('input', { id: 'tx-amount', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', placeholder: '0.00', 'aria-label': 'Monto' }),
      type: h('select', { 'aria-label': 'Tipo' }, h('option', { value: 'expense' }, 'Gasto'), h('option', { value: 'income' }, 'Ingreso')),
      cat: h('input', { type: 'text', list: 'cats', placeholder: 'Categoría', 'aria-label': 'Categoría', maxlength: 30 }),
      note: h('input', { type: 'text', placeholder: 'Nota (opcional)', 'aria-label': 'Nota', maxlength: 80 }),
      proj: h('select', { 'aria-label': 'Proyecto' }, h('option', { value: '' }, 'Sin proyecto'), ...state.projects.map(p => h('option', { value: p.id }, p.name))), rep: repeatSelect('Repetición del movimiento') };
    const form = h('form', { class: 'inline', novalidate: true, onsubmit: e => {
      e.preventDefault(); const amount = Number(f.amount.value);
      if (!f.amount.value || !Number.isFinite(amount) || amount <= 0) { err.textContent = 'Escribe un monto mayor que 0.'; f.amount.focus(); return; }
      if (f.rep.value) { store.dispatch({ type: 'rule/add', rule: { kind: 'tx', every: f.rep.value, startOn: today, template: { amount, txType: f.type.value, category: f.cat.value.trim() || 'otros', note: f.note.value.trim(), projectId: f.proj.value || null } } }); return; }
      store.dispatch({ type: 'tx/add', amount, txType: f.type.value, category: f.cat.value.trim() || 'otros', note: f.note.value.trim(), projectId: f.proj.value || null, date: month === monthStart(today) ? today : month });
    } }, f.amount, f.type, f.cat, h('datalist', { id: 'cats' }, ...Object.keys({ ...cats, ...prevCats }).map(k => h('option', { value: k }))), f.note, f.proj, f.rep, h('button', { class: 'btn', type: 'submit' }, 'Registrar'));
    const add = h('section', { class: 'card', 'aria-labelledby': 'h-add' }, h('h2', { id: 'h-add' }, 'Registrar movimiento'), form, err);

    // lista con filtro
    const allCats = [...new Set(txs.map(t => t.category))].sort();
    if (catFilter !== 'todas' && !allCats.includes(catFilter)) catFilter = 'todas';
    const shown = txs.filter(t => catFilter === 'todas' || t.category === catFilter).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40);
    const proj = id => state.projects.find(p => p.id === id);
    const list = h('section', { class: 'card', 'aria-labelledby': 'h-list' }, h('div', { class: 'card-head' }, h('h2', { id: 'h-list' }, 'Movimientos'),
      h('select', { 'aria-label': 'Filtrar por categoría', onchange: e => { catFilter = e.target.value; update(); } }, h('option', { value: 'todas' }, 'Todas las categorías'), ...allCats.map(k => h('option', { value: k, selected: k === catFilter }, k)))),
      shown.length ? h('ul', { class: 'list' }, ...shown.map(t => h('li', {}, h('span', { class: 'label num', style: { minWidth: '4.5rem' } }, t.date.slice(5).split('-').reverse().join('/')),
        h('div', { class: 'grow' }, h('div', { class: 'clip', title: t.note || t.category }, t.note || t.category), h('div', { class: 'label clip' }, [t.note ? t.category : null, proj(t.projectId) ? proj(t.projectId).name : null].filter(Boolean).join(' · ') || '\u00a0')),
        h('span', { class: `num ${t.type === 'income' ? 'delta up' : ''}`, style: { whiteSpace: 'nowrap' } }, `${t.type === 'income' ? '+' : '−'}${money(t.amount, c).replace('−', '')}`),
        h('button', { class: 'btn ghost small', 'aria-label': `Eliminar movimiento ${t.note || t.category}`, onclick: () => { store.dispatch({ type: 'tx/remove', id: t.id }); toast('Movimiento eliminado', { label: 'Deshacer', fn: () => store.dispatch({ type: 'tx/restore', tx: t }) }); } }, '✕'))))
        : h('div', { class: 'empty' }, h('strong', {}, 'Sin movimientos'), 'No hay movimientos con este filtro.'));

    // pagos próximos + presupuesto
    const pays = nextPayments(state, today, 10);
    const upT = h('input', { id: 'up-title', type: 'text', placeholder: 'Pago (p. ej. Renta)', maxlength: 60, 'aria-label': 'Nombre del pago', style: { flex: '1 1 140px' } });
    const upA = h('input', { id: 'up-amount', type: 'number', min: '0.01', step: '0.01', placeholder: 'Monto', 'aria-label': 'Monto del pago', style: { width: '7rem' } });
    const upD = h('input', { id: 'up-due', type: 'date', value: addDays(today, 7), 'aria-label': 'Fecha de vencimiento' });
    const upForm = h('form', { class: 'inline', style: { marginBottom: 'var(--s3)' }, onsubmit: e => { e.preventDefault(); const amt = Number(upA.value); if (!upT.value.trim() || !(amt > 0) || !upD.value) { (!upT.value.trim() ? upT : !(amt > 0) ? upA : upD).focus(); return; } store.dispatch({ type: 'upcoming/add', title: upT.value.trim(), amount: amt, due: upD.value }); } }, upT, upA, upD, h('button', { class: 'btn ghost', type: 'submit' }, 'Agregar pago'));
    const payCard = h('section', { class: 'card', 'aria-labelledby': 'h-pay' }, h('h2', { id: 'h-pay' }, 'Pagos próximos'), upForm,
      pays.length ? h('ul', { class: 'list' }, ...pays.map(p => h('li', {}, h('div', { class: 'grow' }, h('div', { class: 'clip' }, p.title), h('div', { class: 'label' }, `${fmtLong(p.due)} · ${when(p.daysLeft)}`)), h('span', { class: 'num' }, money(p.amount, c)), h('button', { class: 'btn small', onclick: () => store.dispatch({ type: 'upcoming/pay', id: p.id }) }, 'Pagar'))))
        : h('div', { class: 'empty' }, h('strong', {}, 'Sin pagos pendientes'), 'Todo pagado por ahora.'));
    const bud = h('input', { type: 'number', min: '0', step: '10', value: budget, 'aria-label': 'Presupuesto mensual', style: { width: '9rem' } });
    const budCard = h('section', { class: 'card', 'aria-labelledby': 'h-bud' }, h('h2', { id: 'h-bud' }, 'Presupuesto mensual'),
      h('form', { class: 'inline', onsubmit: e => { e.preventDefault(); const v = Number(bud.value); if (Number.isFinite(v) && v >= 0) store.dispatch({ type: 'settings/update', patch: { monthlyBudget: v } }); } }, bud, h('button', { class: 'btn ghost', type: 'submit' }, 'Guardar')),
      h('p', { class: 'label', style: { marginTop: 'var(--s2)' } }, 'Con 0 se desactiva la barra de presupuesto.'));

    // presupuestos por categoría
    const cb = categoryBudgets(state, today), catIn = h('input', { type: 'text', list: 'cats', placeholder: 'Categoría', 'aria-label': 'Categoría del presupuesto', maxlength: 30, style: { flex: '1 1 120px' } }), catAmt = h('input', { type: 'number', min: '0', step: '10', placeholder: 'Monto', 'aria-label': 'Monto del presupuesto de la categoría', style: { width: '7rem' } });
    const catBudCard = h('section', { class: 'card', 'aria-labelledby': 'h-cbud' }, h('h2', { id: 'h-cbud' }, 'Presupuesto por categoría'),
      cb.length ? h('ul', { class: 'list' }, ...cb.map(b => h('li', {}, h('div', { class: 'grow' }, h('div', { class: 'row spread' }, h('span', {}, b.category), h('span', { class: `chip num ${b.state === 'over' ? 'bad' : b.state === 'warn' ? 'warn' : ''}` }, `${b.state === 'over' ? '⚠️ ' : ''}${money(b.spent, c)} de ${money(b.budget, c)}`)),
        h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.min(100, Math.round(b.used * 100)), 'aria-label': `Uso del presupuesto de ${b.category}` }, h('i', { style: { width: `${Math.min(100, b.used * 100)}%`, background: b.state === 'over' ? 'var(--bad)' : b.state === 'warn' ? 'var(--warn)' : 'var(--a-finanzas)' } }))),
        h('button', { class: 'btn ghost small', 'aria-label': `Quitar presupuesto de ${b.category}`, onclick: () => store.dispatch({ type: 'budget/set', category: b.category, amount: 0 }) }, '✕'))))
        : h('div', { class: 'empty' }, h('strong', {}, 'Sin presupuestos por categoría'), 'Fija un límite mensual para comida, ocio u otra categoría.'),
      h('form', { class: 'inline', style: { marginTop: 'var(--s3)' }, onsubmit: e => { e.preventDefault(); const v = Number(catAmt.value), k = catIn.value.trim(); if (!k || !(v > 0)) { (!k ? catIn : catAmt).focus(); return; } store.dispatch({ type: 'budget/set', category: k, amount: v }); } }, catIn, catAmt, h('button', { class: 'btn ghost', type: 'submit' }, 'Fijar')));
    // movimientos recurrentes
    const txRules = state.rules.filter(r => r.kind === 'tx');
    const recCard = txRules.length ? h('section', { class: 'card', 'aria-labelledby': 'h-rec' }, h('h2', { id: 'h-rec' }, 'Movimientos recurrentes'), h('ul', { class: 'list' }, ...txRules.map(r => h('li', {}, h('div', { class: 'grow' }, h('div', { class: 'clip' }, r.template.note || r.template.category), h('div', { class: 'label' }, `${EVERY[r.every]} desde ${fmtLong(r.startOn)}`)),
      h('span', { class: 'num' }, `${r.template.txType === 'income' ? '+' : '−'}${money(r.template.amount, c).replace('−', '')}`), h('button', { class: 'btn ghost small', 'aria-label': `Detener ${r.template.note || r.template.category}`, onclick: () => store.dispatch({ type: 'rule/remove', id: r.id }) }, 'Detener'))))) : null;
    // importar CSV
    const csvIn = h('input', { id: 'csv-file', type: 'file', accept: '.csv,text/csv,text/plain', class: 'sr-only', onchange: async e => { const fl = e.target.files[0]; if (!fl) return; csvPreview = importTransactions(await fl.text(), { existing: state.transactions }); e.target.value = ''; update(); } });
    const csvCard = h('section', { class: 'card', 'aria-labelledby': 'h-csv' }, h('h2', { id: 'h-csv' }, 'Importar del banco (CSV)'),
      h('p', { class: 'muted' }, 'Sube el estado de cuenta en CSV: se detectan fecha, descripción y monto (o cargo/abono), se asignan categorías y se omiten los duplicados.'),
      h('div', { class: 'row', style: { marginTop: 'var(--s3)' } }, h('label', { class: 'btn ghost', for: 'csv-file', tabindex: 0, role: 'button', onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); csvIn.click(); } } }, 'Elegir archivo CSV'), csvIn),
      csvPreview && (csvPreview.error ? h('div', { class: 'err', role: 'alert', style: { marginTop: 'var(--s2)' } }, csvPreview.error)
        : h('div', { style: { marginTop: 'var(--s3)' }, role: 'status' }, h('p', {}, `${csvPreview.items.length} movimientos nuevos · ${csvPreview.skipped} duplicados omitidos · ${csvPreview.errors.length} filas con problemas${csvPreview.errors.length ? ` (p. ej. fila ${csvPreview.errors[0].row}: ${csvPreview.errors[0].reason})` : ''}`),
          h('div', { class: 'row', style: { marginTop: 'var(--s2)' } }, csvPreview.items.length > 0 && h('button', { id: 'csv-yes', class: 'btn', onclick: () => { const items = csvPreview.items; csvPreview = null; store.dispatch({ type: 'tx/addMany', items }); toast(`${items.length} movimientos importados`); } }, `Importar ${csvPreview.items.length}`), h('button', { class: 'btn ghost', onclick: () => { csvPreview = null; update(); } }, 'Cancelar')))));
    return [head, kpis, h('div', { class: 'grid two' }, flow, catCard), h('div', { class: 'grid two' }, add, h('div', { class: 'stack' }, payCard, budCard, catBudCard)), recCard, csvCard, list].filter(Boolean);
  }
  update();
  return host;
}
