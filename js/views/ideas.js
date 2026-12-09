import { h } from '../ui/dom.js';
import { stagger } from '../ui/motion.js';
import { areaGlyph } from '../areas.js';
import { fmtLong } from '../dates.js';
import { newId } from '../store.js';

export function render(ctx) {
  const { store } = ctx;
  const state = store.get();
  const text = h('input', { id: 'new-idea', type: 'text', placeholder: 'Anota una idea antes de que se escape', maxlength: 400, 'aria-label': 'Nueva idea', style: { flex: '1 1 280px' } });
  const tags = h('input', { type: 'text', placeholder: 'etiquetas, separadas por coma', maxlength: 60, 'aria-label': 'Etiquetas' });
  const head = h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Ideas'), h('p', {}, 'Captura rápido, decide después: cada idea puede volverse proyecto o tarea.')),
    h('form', { class: 'inline', style: { width: 'min(100%, 640px)' }, onsubmit: e => { e.preventDefault(); const t = text.value.trim(); if (!t) { text.focus(); return; } store.dispatch({ type: 'idea/add', text: t, tags: tags.value.split(',').map(x => x.trim()).filter(Boolean).slice(0, 5) }); } }, text, tags, h('button', { class: 'btn', type: 'submit' }, 'Guardar idea')));

  const inbox = state.ideas.filter(i => i.status === 'inbox').sort((a, b) => b.createdOn.localeCompare(a.createdOn));
  const rest = state.ideas.filter(i => i.status !== 'inbox').sort((a, b) => b.createdOn.localeCompare(a.createdOn));
  const projOf = id => state.projects.find(p => p.id === id), taskOf = id => state.tasks.find(t => t.id === id);

  const card = i => {
    const sel = h('select', { 'aria-label': 'Proyecto de la tarea' }, h('option', { value: '' }, 'Sin proyecto'), ...state.projects.filter(p => p.status !== 'done').map(p => h('option', { value: p.id }, p.name)));
    return h('li', { style: { alignItems: 'flex-start', flexWrap: 'wrap' } },
      areaGlyph('ideas', { size: 16 }),
      h('div', { class: 'grow', style: { minWidth: '220px' } }, h('div', { style: { overflowWrap: 'anywhere' } }, i.text), h('div', { class: 'row label', style: { marginTop: '4px' } }, fmtLong(i.createdOn), ...i.tags.map(t => h('span', { class: 'chip' }, `#${t}`)))),
      h('div', { class: 'row' },
        h('button', { class: 'btn small', onclick: () => { const id = newId('p'); store.dispatch({ type: 'project/add', id, name: i.text.slice(0, 60) }); store.dispatch({ type: 'idea/promote', id: i.id, to: { kind: 'project', id } }); } }, 'Convertir en proyecto'),
        sel, h('button', { class: 'btn ghost small', onclick: () => { const id = newId('k'); store.dispatch({ type: 'task/add', id, title: i.text.slice(0, 140), projectId: sel.value || null, due: ctx.today }); store.dispatch({ type: 'idea/promote', id: i.id, to: { kind: 'task', id } }); } }, 'Convertir en tarea'),
        h('button', { class: 'btn ghost small', onclick: () => store.dispatch({ type: 'idea/archive', id: i.id }) }, 'Archivar')));
  };
  const old = i => {
    const to = i.promotedTo, link = to && (to.kind === 'project' ? projOf(to.id) : taskOf(to.id));
    return h('li', {}, h('span', { class: 'grow clip', title: i.text }, i.text),
      i.status === 'promoted' ? h('a', { class: 'chip good', href: to?.kind === 'project' || (link && link.projectId) ? '#/proyectos' : '#/hoy' }, link ? `${to.kind === 'project' ? 'Proyecto' : 'Tarea'}: ${(link.name || link.title).slice(0, 30)}` : 'Promovida') : h('span', { class: 'chip' }, 'Archivada'),
      h('button', { class: 'btn ghost small', 'aria-label': `Eliminar idea ${i.text.slice(0, 30)}`, onclick: () => store.dispatch({ type: 'idea/remove', id: i.id }) }, '✕'));
  };

  const root = h('div', { class: 'stack' }, head,
    h('section', { class: 'card', 'aria-labelledby': 'h-in' }, h('div', { class: 'card-head' }, h('h2', { id: 'h-in' }, 'Bandeja'), h('span', { class: 'label num' }, `${inbox.length} por procesar`)),
      inbox.length ? h('ul', { class: 'list' }, ...inbox.map(card)) : h('div', { class: 'empty' }, h('strong', {}, 'Bandeja vacía'), 'Anota una idea arriba; procesarla es convertirla en algo o archivarla.')),
    rest.length ? h('section', { class: 'card quiet', 'aria-labelledby': 'h-old' }, h('h2', { id: 'h-old' }, 'Procesadas'), h('ul', { class: 'list' }, ...rest.map(old))) : null);
  if (ctx.animate) stagger(root);
  return root;
}
