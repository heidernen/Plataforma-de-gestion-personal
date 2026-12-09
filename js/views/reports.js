import { h } from '../ui/dom.js';
import { stagger } from '../ui/motion.js';
import { toast } from '../ui/dom.js';
import { areaGlyph } from '../areas.js';
import { fmtLong, addDays } from '../dates.js';
import { buildReport } from '../analytics/report.js';
import { reviewTarget, reviewPending } from '../analytics/reviews.js';

let period = 'week', step = 0, draft = { wins: '', lessons: '', focus: '' };
const STEPS = [
  { key: 'wins', title: '¿Qué salió bien?', hint: 'Logros, avances, decisiones acertadas.' },
  { key: 'lessons', title: '¿Qué aprendiste?', hint: 'Lo que te frenó o lo que harías distinto.' },
  { key: 'focus', title: '¿En qué te enfocas la próxima semana?', hint: 'Una a tres prioridades concretas.' }
];
const PERIODS = [['day', 'Día'], ['week', 'Semana'], ['month', 'Mes']];

const delta = (d, inverse = false) => d === null ? h('span', { class: 'delta flat' }, '— sin periodo previo')
  : h('span', { class: `delta ${d === 0 ? 'flat' : (d > 0) !== inverse ? 'up' : 'down'}` }, `${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${Math.abs(Math.round(d * 100))}% vs. periodo anterior`);

export function render(ctx) {
  const { store, today } = ctx;
  const host = h('div', { class: 'stack' });
  let first = ctx.animate;
  const update = () => { host.replaceChildren(...build()); if (first) { stagger(host); first = false; } };

  function build() {
    const state = store.get(), r = buildReport(state, period, today);
    const head = h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Informes y revisiones'), h('p', {}, 'Lo que dicen tus datos, escrito para que decidas.')),
      h('div', { class: 'row no-print' }, h('div', { class: 'tabs', role: 'group', 'aria-label': 'Periodo' }, ...PERIODS.map(([k, l]) => h('button', { 'aria-pressed': period === k, onclick: () => { period = k; update(); } }, l))),
        h('button', { class: 'btn ghost small', onclick: () => window.print() }, 'Imprimir o guardar PDF')));

    const report = h('section', { class: 'card hero', 'aria-labelledby': 'h-rep' },
      h('p', { class: 'label num' }, r.start === r.end ? fmtLong(r.start) : `${fmtLong(r.start)} – ${fmtLong(r.end)}`), h('h2', { id: 'h-rep', style: { fontSize: '1.8rem', margin: '4px 0 var(--s4)' } }, r.headline),
      r.kpis.length ? h('div', { class: 'grid three kpis' }, ...r.kpis.map(k => h('div', { class: 'kpi' }, h('div', { class: 'label' }, k.label), h('div', { class: 'mid' }, k.value), delta(k.delta, k.label === 'Gasto')))) : h('div', { class: 'empty' }, h('strong', {}, 'Sin datos todavía'), 'Registra tareas, hábitos o movimientos y vuelve: el informe se construye solo.'));

    const parts = [head, report];
    if (r.sections.length) parts.push(h('div', { class: 'grid two' }, ...r.sections.map(sec => h('section', { class: 'card', 'aria-label': sec.title }, h('div', { class: 'card-head' }, h('h3', {}, sec.title), areaGlyph(sec.area, { size: 16 })), h('p', { class: 'muted' }, sec.body)))));
    if (r.insights.length || r.suggestions.length) parts.push(h('div', { class: 'grid two' },
      h('section', { class: 'card', 'aria-labelledby': 'h-ins' }, h('h2', { id: 'h-ins' }, 'Patrones detectados'), r.insights.length ? h('ul', { class: 'list' }, ...r.insights.map(i => h('li', { style: { alignItems: 'flex-start' } }, h('span', { class: `chip ${i.tone === 'positivo' ? 'good' : i.tone === 'atencion' ? 'warn' : ''}` }, i.tone === 'positivo' ? 'a favor' : i.tone === 'atencion' ? 'atención' : 'dato'), h('div', { class: 'grow' }, h('strong', { style: { fontWeight: 600 } }, i.title), h('div', { class: 'label' }, i.detail))))) : h('p', { class: 'label' }, 'Aún no hay patrones claros.')),
      h('section', { class: 'card', 'aria-labelledby': 'h-sug' }, h('h2', { id: 'h-sug' }, 'Qué haría yo'), h('ul', { class: 'list' }, ...r.suggestions.map(t => h('li', {}, h('span', { class: 'grow' }, t)))))));
    parts.push(review(state), history(state));
    return parts;
  }

  function review(state) {
    const target = reviewTarget(today, state), done = state.reviews.some(r => r.period === 'week' && r.start === target), pend = reviewPending(state, today);
    const st = STEPS[step], last = step === STEPS.length - 1;
    const area = h('textarea', { id: 'review-text', rows: 4, maxlength: 600, placeholder: st.hint, 'aria-label': st.title, value: draft[st.key], oninput: e => { draft[st.key] = e.target.value; } });
    const rep = buildReport(state, 'week', addDays(target, 6));
    return h('section', { class: 'card', 'aria-labelledby': 'h-revw' },
      h('div', { class: 'card-head' }, h('h2', { id: 'h-revw' }, 'Revisión semanal guiada'), pend ? h('span', { class: 'chip warn' }, 'pendiente') : done ? h('span', { class: 'chip good' }, 'al día') : h('span', { class: 'chip' }, 'sin actividad que revisar')),
      h('p', { class: 'muted', style: { marginBottom: 'var(--s3)' } }, `Semana del ${fmtLong(target)}. ${rep.kpis.length ? rep.kpis.slice(0, 3).map(k => `${k.label}: ${k.value}`).join(' · ') : 'Aún sin datos.'}`),
      done ? h('p', {}, 'Ya guardaste la revisión de esta semana. Puedes verla en el historial.') : [
        h('p', { class: 'label num' }, `Paso ${step + 1} de ${STEPS.length}`), h('h3', { style: { margin: '2px 0 var(--s2)' } }, st.title), area,
        h('div', { class: 'row', style: { marginTop: 'var(--s3)' } }, step > 0 && h('button', { class: 'btn ghost', onclick: () => { step--; update(); document.getElementById('review-text')?.focus(); } }, 'Atrás'),
          h('button', { class: 'btn', onclick: () => {
            if (!last) { step++; update(); document.getElementById('review-text')?.focus(); return; }
            if (!Object.values(draft).some(v => v.trim())) { toast('Escribe al menos una respuesta.'); return; }
            store.dispatch({ type: 'review/add', period: 'week', start: target, answers: { ...draft } }); draft = { wins: '', lessons: '', focus: '' }; step = 0; toast('Revisión guardada');
          } }, last ? 'Guardar revisión' : 'Siguiente'))]);
  }

  function history(state) {
    const notes = state.reviews.filter(r => r.period === 'day').sort((a, b) => b.start.localeCompare(a.start)).slice(0, 7);
    const list = state.reviews.filter(r => r.period !== 'day').sort((a, b) => b.start.localeCompare(a.start));
    return h('section', { class: 'card quiet', 'aria-labelledby': 'h-hist' }, h('h2', { id: 'h-hist' }, 'Historial de revisiones'),
      list.length ? h('ul', { class: 'list' }, ...list.map(rv => h('li', { style: { display: 'block' } }, h('details', {}, h('summary', { style: { cursor: 'pointer' } }, `Semana del ${fmtLong(rv.start)}`),
        ...STEPS.map(s => h('p', { style: { margin: '6px 0' } }, h('span', { class: 'label' }, `${s.title} `), h('br'), (rv.answers && rv.answers[s.key]) || '—')))))) : h('div', { class: 'empty' }, h('strong', {}, 'Aún no hay revisiones'), 'Tu primera revisión semanal aparecerá aquí.'),
      notes.length > 0 && h('div', { style: { marginTop: 'var(--s4)' } }, h('h3', {}, '📝 Notas del día'), h('ul', { class: 'list' }, ...notes.map(n => h('li', {}, h('span', { class: 'label' }, fmtLong(n.start)), h('span', { class: 'grow' }, (n.answers && n.answers.note) || '—'))))));
  }
  update();
  return host;
}
