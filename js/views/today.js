import { h } from '../ui/dom.js';
import { stagger, countUp } from '../ui/motion.js';
import { ring, sparkline } from '../ui/charts.js';
import { astrolabe } from '../ui/art.js';
import { repeatSelect } from '../ui/repeat.js';
import { toast } from '../ui/dom.js';
import { areaGlyph } from '../areas.js';
import { fmtLong, addDays } from '../dates.js';
import { money, hours } from '../format.js';
import { areaScores } from '../analytics/scores.js';
import { buildInsights } from '../analytics/insights.js';
import { monthSummary, dailySeries, nextPayments } from '../analytics/finance.js';
import { habitDates, pauseDays } from '../analytics/habits.js';
import { habitControl } from '../ui/habitctl.js';
import { habitStreak } from '../analytics/streaks.js';

const greeting = () => { const hr = new Date().getHours(); return hr < 6 ? 'Buenas noches' : hr < 12 ? 'Buenos días' : hr < 20 ? 'Buenas tardes' : 'Buenas noches'; };
const when = d => (d < 0 ? `vencido hace ${-d} d` : d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`);

function pendientes({ store, state, today }) {
  const open = state.tasks.filter(t => !t.done && t.due && t.due <= today).sort((a, b) => (a.due < today ? 0 : 1) - (b.due < today ? 0 : 1) || a.priority - b.priority);
  const doneToday = state.tasks.filter(t => t.done && t.doneOn === today);
  const proj = id => state.projects.find(p => p.id === id);
  const mins = open.reduce((a, t) => a + (t.estMin || 0), 0);
  const item = t => {
    const p = proj(t.projectId);
    const cb = h('input', { id: `t-${t.id}`, type: 'checkbox', class: 'check', checked: t.done, 'aria-label': `${t.done ? 'Reabrir' : 'Completar'}: ${t.title}`,
      onchange: e => { e.target.closest('li').classList.add('pop'); setTimeout(() => store.dispatch({ type: 'task/toggle', id: t.id }), 260); } });
    return h('li', {}, cb,
      h('div', { class: 'grow' }, h('div', { class: t.done ? 'done-text clip' : 'clip', title: t.title }, t.title),
        h('div', { class: 'row label' }, p && h('span', { class: 'proj' }, h('i', { class: 'dot', style: { background: p.color } }), p.name), h('span', {}, `${t.estMin} min`))),
      !t.done && t.due < today && h('span', { class: 'chip bad' }, '⚠️ vencida'));
  };
  const rep = repeatSelect('Repetición del pendiente');
  const input = h('input', { id: 'quick-task', type: 'text', placeholder: 'Nuevo pendiente… (Enter)', style: { flex: '1 1 200px' }, 'aria-label': 'Nuevo pendiente para hoy', maxlength: 140,
    onkeydown: e => { if (e.key === 'Enter' && e.target.value.trim()) { const title = e.target.value.trim();
      if (rep.value) store.dispatch({ type: 'rule/add', rule: { kind: 'task', every: rep.value, startOn: today, template: { title, estMin: 30, priority: 2 } } });
      else store.dispatch({ type: 'task/add', title, due: today }); } } });
  return h('section', { class: 'card', 'aria-labelledby': 'h-pend' },
    h('div', { class: 'card-head' }, h('h2', { id: 'h-pend' }, 'Pendientes de hoy'), h('span', { class: 'label num' }, open.length ? `${open.length} por hacer · ${hours(mins)}` : 'Todo al día')),
    open.length || doneToday.length
      ? h('ul', { class: 'list' }, ...open.map(item), ...doneToday.map(item))
      : h('div', { class: 'empty' }, h('strong', {}, 'Cielo despejado'), 'No tienes pendientes para hoy. Añade el primero abajo.'),
    h('div', { class: 'row', style: { marginTop: 'var(--s3)' } }, input, rep));
}

function finanzas({ state, today }) {
  const m = monthSummary(state, today), c = state.settings.currency;
  const series = dailySeries(state, addDays(today, -13), today).map(d => d.expense);
  const pays = nextPayments(state, today, 3);
  const big = h('div', { class: 'big', 'aria-label': 'Gasto del mes' });
  countUp(big, m.expense, { format: n => money(n, c) });
  const over = m.used !== null && m.used > 1;
  return h('section', { class: 'card hero', 'aria-labelledby': 'h-fin' },
    h('div', { class: 'card-head' }, h('h2', { id: 'h-fin' }, 'Finanzas del mes'), h('span', { class: 'row label' }, areaGlyph('finanzas', { size: 14 }), 'Finanzas')),
    h('div', { class: 'row spread' }, h('div', {}, big, h('div', { class: 'label' }, m.budget > 0 ? `gastado de ${money(m.budget, c)}` : 'gastado este mes')), sparkline(series, { color: 'var(--a-finanzas)', title: 'Gasto de los últimos 14 días', w: 140 })),
    m.used !== null && h('div', { style: { margin: 'var(--s3) 0' } }, h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(m.used * 100), 'aria-label': 'Presupuesto usado' }, h('i', { class: over ? 'over' : '', style: { width: `${Math.min(100, m.used * 100)}%` } })),
      h('div', { class: 'row spread label num' }, h('span', {}, `${Math.round(m.used * 100)}% del presupuesto${over ? ' · excedido' : ''}`), h('span', {}, `hoy ${money(m.spentToday, c)}`))),
    h('div', { class: 'grid', style: { gridTemplateColumns: '1fr 1fr', margin: 'var(--s3) 0' } },
      h('div', {}, h('div', { class: 'label' }, 'Ingresos'), h('div', { class: 'mid' }, money(m.income, c))),
      h('div', {}, h('div', { class: 'label' }, 'Balance del mes'), h('div', { class: 'mid' }, money(m.net, c)))),
    h('h3', { style: { margin: 'var(--s4) 0 var(--s2)' } }, 'Próximos pagos'),
    pays.length ? h('ul', { class: 'list' }, ...pays.map(p => h('li', {}, h('span', { class: 'grow clip' }, p.title), h('span', { class: `chip ${p.daysLeft < 0 ? 'bad' : p.daysLeft <= 3 ? 'warn' : ''}` }, when(p.daysLeft)), h('span', { class: 'num' }, money(p.amount, c))))) : h('p', { class: 'label' }, 'Sin pagos próximos.'),
    h('a', { href: '#/finanzas', class: 'label', style: { display: 'inline-block', marginTop: 'var(--s3)' } }, 'Ver todas las finanzas'));
}

function cierre({ store, state, today }) {
  const doneToday = state.tasks.filter(t => t.done && t.doneOn === today).length, open = state.tasks.filter(t => !t.done && t.due && t.due <= today);
  const habitsDone = state.habits.filter(hb => habitDates(state, hb).includes(today)).length, tomorrow = addDays(today, 1);
  const note = state.reviews.find(r => r.period === 'day' && r.start === today);
  const input = h('input', { id: 'day-note', type: 'text', maxlength: 200, placeholder: '¿Qué salió bien hoy? (opcional)', 'aria-label': 'Nota del día', value: note ? note.answers.note || '' : '', style: { flex: '1 1 240px' } });
  const stale = !state.settings.lastExport || (new Date(today) - new Date(state.settings.lastExport)) / 86400000 > 14;
  return h('section', { class: 'card quiet', 'aria-labelledby': 'h-close' }, h('h2', { id: 'h-close' }, 'Cierre del día'),
    h('p', { class: 'muted' }, `Hoy completaste ${doneToday} pendiente${doneToday === 1 ? '' : 's'} y ${habitsDone} de ${state.habits.length} hábitos.${open.length ? ` Quedan ${open.length} abiertos.` : ' Todo al día.'}`),
    h('div', { class: 'row', style: { marginTop: 'var(--s3)' } }, input,
      h('button', { class: 'btn ghost small', onclick: () => { if (input.value.trim()) { store.dispatch({ type: 'review/add', period: 'day', start: today, answers: { note: input.value.trim().slice(0, 200) } }); toast('Nota del día guardada'); } else input.focus(); } }, 'Guardar nota'),
      open.length > 0 && h('button', { class: 'btn small', onclick: () => { for (const t of open) store.dispatch({ type: 'task/update', id: t.id, patch: { due: tomorrow } }); toast(`${open.length} pendientes pasaron a mañana`); } }, `Pasar ${open.length} a mañana`)),
    stale && h('p', { class: 'label', style: { marginTop: 'var(--s3)' } }, '💾 Hace más de dos semanas que no exportas una copia. ', h('a', { href: '#/ajustes' }, 'Hacer copia ahora')));
}

function agenda({ state, today }) {
  const evs = state.events.filter(e => e.date === today).sort((a, b) => a.start.localeCompare(b.start));
  return h('section', { class: 'card', 'aria-labelledby': 'h-ag' }, h('h2', { id: 'h-ag' }, 'Agenda'),
    evs.length ? h('ul', { class: 'list' }, ...evs.map(e => h('li', {}, h('span', { class: 'num label', style: { minWidth: '5.5rem' } }, `${e.start}–${e.end}`), h('span', { class: 'grow clip', title: e.title }, e.title), h('span', { class: 'chip' }, e.kind === 'focus' ? 'foco' : e.kind === 'meeting' ? 'reunión' : 'personal'))))
      : h('div', { class: 'empty' }, h('strong', {}, 'Sin eventos'), 'Hoy no hay nada agendado.'));
}

function habitos({ store, state, today }) {
  return h('section', { class: 'card', 'aria-labelledby': 'h-hab' }, h('h2', { id: 'h-hab' }, 'Hábitos de hoy'),
    state.habits.filter(hb => !pauseDays(hb).has(today)).length ? h('ul', { class: 'list' }, ...state.habits.filter(hb => !pauseDays(hb).has(today)).map(hb => {
      const dates = habitDates(state, hb), done = dates.includes(today), streak = habitStreak(hb, dates, today).n;
      return h('li', {}, habitControl(store, state, hb, today, `h-${hb.id}`, done),
        areaGlyph('habitos', { size: 14 }), h('span', { class: 'grow clip' }, hb.name), streak > 0 && h('span', { class: 'chip good num' }, `🔥 racha ${streak}`));
    })) : h('div', { class: 'empty' }, h('strong', {}, 'Sin hábitos'), 'Crea tu primer hábito en la sección Hábitos.'));
}

export function render(ctx) {
  const { state, today } = ctx;
  const sc = areaScores(state, today), avg = Math.round(Object.values(sc).reduce((a, b) => a + b, 0) / 5);
  const top = buildInsights(state, today)[0];
  const name = state.settings.name;
  const root = h('div', { class: 'stack' },
    h('header', { class: 'page-head' },
      h('div', {}, h('h1', {}, `${greeting()}${name ? `, ${name}` : ''}`), h('p', {}, fmtLong(today))),
      h('div', { class: 'row hero-art' }, astrolabe({ size: 132 }), h('div', { class: 'label', style: { textAlign: 'right' } }, 'Brillo de tu semana'), ring(avg, { label: '/100', size: 84, title: `Brillo de la semana ${avg} de 100` }))),
    h('div', { class: 'grid two' }, pendientes(ctx), finanzas(ctx)),
    h('div', { class: 'grid two' }, agenda(ctx), habitos(ctx)),
    cierre(ctx),
    top && h('section', { class: 'card quiet' }, h('div', { class: 'row spread' }, h('div', { class: 'grow' }, h('div', { class: 'label' }, 'Lo que notamos'), h('h3', {}, top.title), h('p', { class: 'muted' }, top.detail)), h('a', { class: 'btn ghost small', href: '#/informes' }, 'Ver informe'))));
  if (ctx.animate) stagger(root);
  return root;
}
