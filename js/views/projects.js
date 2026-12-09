import { h } from '../ui/dom.js';
import { stagger } from '../ui/motion.js';
import { ring } from '../ui/charts.js';
import { fmtLong } from '../dates.js';
import { money, hours } from '../format.js';
import { projectStats } from '../analytics/projects.js';
import { newId } from '../store.js';

let selected = null;
const PRI = { 1: 'alta', 2: 'media', 3: 'baja' };

export function render(ctx) {
  const { store, today } = ctx;
  const host = h('div', { class: 'stack' });
  let first = ctx.animate;
  const update = () => { host.replaceChildren(...build()); if (first) { stagger(host); first = false; } };

  function build() {
    const state = store.get(), c = state.settings.currency;
    const nameIn = h('input', { id: 'new-project', type: 'text', placeholder: 'Nombre del proyecto', maxlength: 80, 'aria-label': 'Nombre del proyecto' });
    const head = h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Proyectos'), h('p', {}, 'Cada tarea, hora y gasto suma al avance de un proyecto.')),
      h('form', { class: 'inline', onsubmit: e => { e.preventDefault(); const n = nameIn.value.trim(); if (!n) { nameIn.focus(); return; } const id = newId('p'); selected = id; store.dispatch({ type: 'project/add', id, name: n, color: ['#E9C46A', '#6EC6E6', '#C77DFF', '#7BD389', '#FF8A7A'][state.projects.length % 5] }); } }, nameIn, h('button', { class: 'btn', type: 'submit' }, 'Crear proyecto')));

    const active = state.projects.filter(p => p.status !== 'done');
    const cards = active.length ? h('div', { class: 'grid three' }, ...active.map(p => {
      const st = projectStats(state, p, today);
      return h('button', { class: `card proj-card${selected === p.id ? ' sel' : ''}`, 'aria-pressed': selected === p.id, onclick: () => { selected = selected === p.id ? null : p.id; update(); } },
        h('div', { class: 'row spread' }, h('div', { class: 'grow' }, h('h3', { class: 'clip', title: p.name }, p.name), h('div', { class: 'row label', style: { marginTop: '4px' } }, h('i', { class: 'dot', style: { background: p.color } }), p.status === 'paused' ? 'En pausa' : 'Activo')), ring(st.progress === null ? 0 : st.progress * 100, { size: 64, title: `Avance de ${p.name}` })),
        h('div', { class: 'proj-stats label num' }, h('span', {}, `${st.open} abiertas`), h('span', {}, `${hours(st.plannedMin)} planificadas`), h('span', {}, `${money(st.spent, c)} gastados`)),
        st.idleDays !== null && h('span', { class: `chip ${st.idleDays >= 10 ? 'warn' : ''}` }, st.idleDays === 0 ? 'Actividad hoy' : `${st.idleDays} d sin actividad`));
    })) : h('div', { class: 'card empty' }, h('strong', {}, 'Aún no hay proyectos'), 'Crea uno arriba o convierte una idea en proyecto.');

    const sel = state.projects.find(p => p.id === selected && p.status !== 'done');
    const finished = state.projects.filter(p => p.status === 'done');
    const doneSec = finished.length ? h('section', { class: 'card quiet', 'aria-labelledby': 'h-done' }, h('h2', { id: 'h-done' }, 'Terminados'),
      h('ul', { class: 'list' }, ...finished.map(p => h('li', {}, h('i', { class: 'dot', style: { background: p.color } }), h('span', { class: 'grow clip', title: p.name }, p.name),
        h('button', { class: 'btn ghost small', onclick: () => store.dispatch({ type: 'project/update', id: p.id, patch: { status: 'active' } }) }, 'Reabrir'))))) : null;
    return [head, cards, sel && detail(sel, state, c), doneSec].filter(Boolean);
  }

  function detail(p, state, c) {
    const tasks = state.tasks.filter(t => t.projectId === p.id).sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9').localeCompare(b.due || '9'));
    const title = h('input', { id: 'new-task', type: 'text', placeholder: 'Nueva tarea', maxlength: 140, 'aria-label': 'Título de la tarea', style: { flex: '1 1 200px' } });
    const due = h('input', { type: 'date', 'aria-label': 'Fecha límite' }), est = h('input', { type: 'number', min: '5', step: '5', value: 30, 'aria-label': 'Minutos estimados', style: { width: '5.5rem' } });
    const pri = h('select', { 'aria-label': 'Prioridad' }, ...[1, 2, 3].map(n => h('option', { value: n, selected: n === 2 }, `Prioridad ${PRI[n]}`)));
    const st = projectStats(state, p, ctx.today);
    return h('section', { class: 'card hero', 'aria-labelledby': 'h-det' },
      h('div', { class: 'card-head' }, h('h2', { id: 'h-det' }, p.name), h('div', { class: 'row' }, h('span', { class: 'label num' }, `${st.done} de ${st.done + st.open} hechas`),
        h('button', { class: 'btn ghost small', onclick: () => store.dispatch({ type: 'project/update', id: p.id, patch: { status: p.status === 'paused' ? 'active' : 'paused' } }) }, p.status === 'paused' ? 'Reanudar' : 'Pausar'),
        h('button', { class: 'btn ghost small', onclick: () => { selected = null; store.dispatch({ type: 'project/update', id: p.id, patch: { status: 'done' } }); } }, 'Marcar terminado'))),
      h('form', { class: 'inline', onsubmit: e => { e.preventDefault(); if (!title.value.trim()) { title.focus(); return; } store.dispatch({ type: 'task/add', title: title.value.trim(), projectId: p.id, due: due.value || null, estMin: Math.max(5, Number(est.value) || 30), priority: Number(pri.value) }); } }, title, due, est, pri, h('button', { class: 'btn', type: 'submit' }, 'Añadir')),
      tasks.length ? h('ul', { class: 'list', style: { marginTop: 'var(--s3)' } }, ...tasks.map(t => h('li', {},
        h('input', { id: `pt-${t.id}`, type: 'checkbox', class: 'check', checked: t.done, 'aria-label': `${t.done ? 'Reabrir' : 'Completar'}: ${t.title}`, onchange: () => store.dispatch({ type: 'task/toggle', id: t.id }) }),
        h('div', { class: 'grow' }, h('div', { class: t.done ? 'done-text clip' : 'clip', title: t.title }, t.title), h('div', { class: 'label' }, `${t.estMin} min · ${t.due ? fmtLong(t.due) : 'sin fecha'}`)),
        h('select', { 'aria-label': 'Prioridad de la tarea', onchange: e => store.dispatch({ type: 'task/update', id: t.id, patch: { priority: Number(e.target.value) } }) }, ...[1, 2, 3].map(n => h('option', { value: n, selected: n === t.priority }, PRI[n]))),
        h('button', { class: 'btn ghost small', 'aria-label': `Eliminar tarea ${t.title}`, onclick: () => store.dispatch({ type: 'task/remove', id: t.id }) }, '✕'))))
        : h('div', { class: 'empty' }, h('strong', {}, 'Proyecto sin tareas'), 'Añade la primera tarea para empezar a medir el avance.'),
      h('p', { class: 'label', style: { marginTop: 'var(--s3)' } }, `Gasto asociado: ${money(st.spent, c)}. Registra gastos del proyecto desde Finanzas.`));
  }
  update();
  return host;
}
