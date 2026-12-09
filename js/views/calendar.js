import { h, toast } from '../ui/dom.js';
import { toIcs, parseIcs } from '../analytics/ics.js';
import { repeatSelect } from '../ui/repeat.js';
import { stagger } from '../ui/motion.js';
import { ring, bars } from '../ui/charts.js';
import { addDays, weekStart, monthStart, daysInMonth, dow, fmtLong, monthName, range } from '../dates.js';
import { hours } from '../format.js';
import { eventError, timeByKind, timeByProject, minutesBetween, layoutEvents } from '../analytics/time.js';
import { areaScores } from '../analytics/scores.js';
import { newId } from '../store.js';

let mode = 'semana', anchor = null, selected = null, icsPreview = null;
const KIND = { focus: ['foco', 'var(--a-tiempo)'], meeting: ['reunión', 'var(--mist)'], personal: ['personal', 'var(--brass)'] };
const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
const H0 = 6, H1 = 22, PX = 40;

export function render(ctx) {
  const { store, today } = ctx;
  anchor ??= today;
  const host = h('div', { class: 'stack' });
  let first = ctx.animate;
  const update = () => { host.replaceChildren(...build()); if (first) { stagger(host); first = false; } };
  const shift = n => { anchor = mode === 'semana' ? addDays(anchor, 7 * n) : addDays(monthStart(anchor), n < 0 ? -1 : daysInMonth(anchor)); selected = null; update(); };

  function build() {
    const state = store.get(); const proj = id => state.projects.find(p => p.id === id);
    const ws = weekStart(anchor), we = addDays(ws, 6), ms = monthStart(anchor), me = addDays(ms, daysInMonth(anchor) - 1);
    const [rs, re] = mode === 'semana' ? [ws, we] : [ms, me];
    const label = mode === 'semana' ? `${fmtLong(ws)} – ${fmtLong(we)}` : `${monthName(ms)} ${ms.slice(0, 4)}`;

    const head = h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Calendario'), h('p', { class: 'num first-cap' }, label)),
      h('div', { class: 'row' }, h('div', { class: 'tabs', role: 'group', 'aria-label': 'Vista' }, ...['semana', 'mes'].map(m => h('button', { 'aria-pressed': mode === m, onclick: () => { mode = m; selected = null; update(); } }, m === 'semana' ? 'Semana' : 'Mes'))),
        h('button', { class: 'btn ghost small', 'aria-label': 'Anterior', onclick: () => shift(-1) }, '‹'), h('button', { class: 'btn ghost small', onclick: () => { anchor = today; update(); } }, 'Hoy'), h('button', { class: 'btn ghost small', 'aria-label': 'Siguiente', onclick: () => shift(1) }, '›')));

    const mobile = matchMedia('(max-width: 640px)').matches;
    const grid = mode === 'semana' ? (mobile ? dayView(state, ws) : weekGrid(state, ws)) : monthGrid(state, ms);
    const sel = state.events.find(e => e.id === selected);
    const detail = sel && h('section', { class: 'card hero' }, h('div', { class: 'row spread' }, h('div', {}, h('h3', {}, sel.title), h('p', { class: 'muted' }, `${fmtLong(sel.date)} · ${sel.start}–${sel.end} · ${KIND[sel.kind][0]}${proj(sel.projectId) ? ` · ${proj(sel.projectId).name}` : ''}`)),
      h('button', { class: 'btn danger small', onclick: () => { selected = null; store.dispatch({ type: 'event/remove', id: sel.id }); } }, 'Eliminar evento')));

    const kind = timeByKind(state, rs, re), byProj = timeByProject(state, rs, re), sc = areaScores(state, mode === 'semana' ? (we > today ? today : we) : me > today ? today : me);
    const side = h('aside', { class: 'card', 'aria-labelledby': 'h-time' }, h('h2', { id: 'h-time' }, 'Tu tiempo'),
      h('div', { class: 'row', style: { marginBottom: 'var(--s3)' } }, ring(sc.tiempo, { label: 'brillo', size: 84, title: `Brillo de tiempo ${sc.tiempo} de 100` }), h('div', { class: 'label' }, 'Meta: 10 h de foco por semana')),
      bars(Object.entries(kind).map(([k, v]) => ({ label: KIND[k][0], value: v, color: KIND[k][1] })), { unit: ' min', width: 270 }),
      byProj.length ? [h('h3', { style: { margin: 'var(--s4) 0 var(--s2)' } }, 'Por proyecto'), bars(byProj.map(p => ({ label: proj(p.projectId)?.name || 'Sin proyecto', value: p.minutes, color: proj(p.projectId)?.color })), { unit: ' min', width: 270 })] : null,
      h('p', { class: 'label', style: { marginTop: 'var(--s3)' } }, `Total: ${hours(Object.values(kind).reduce((a, b) => a + b, 0))}`));

    // alta
    const err = h('div', { class: 'err', role: 'alert' });
    const f = { title: h('input', { id: 'ev-title', type: 'text', placeholder: 'Título', maxlength: 80, 'aria-label': 'Título del evento' }), date: h('input', { type: 'date', value: anchor, 'aria-label': 'Fecha' }),
      start: h('input', { type: 'time', value: '09:00', 'aria-label': 'Inicio' }), end: h('input', { type: 'time', value: '10:00', 'aria-label': 'Fin' }),
      kind: h('select', { 'aria-label': 'Tipo' }, ...Object.entries(KIND).map(([k, [l]]) => h('option', { value: k }, l))), rep: repeatSelect('Repetición del evento'), proj: h('select', { 'aria-label': 'Proyecto' }, h('option', { value: '' }, 'Sin proyecto'), ...state.projects.map(p => h('option', { value: p.id }, p.name))) };
    const form = h('form', { class: 'inline', novalidate: true, onsubmit: e => { e.preventDefault(); const ev = { title: f.title.value, date: f.date.value, start: f.start.value, end: f.end.value }; const m = eventError(ev); if (m) { err.textContent = m; return; } if (f.rep.value) { store.dispatch({ type: 'rule/add', rule: { kind: 'event', every: f.rep.value, startOn: ev.date, template: { title: ev.title.trim(), start: ev.start, end: ev.end, kind: f.kind.value, projectId: f.proj.value || null } } }); return; } store.dispatch({ type: 'event/add', id: newId('e'), ...ev, title: ev.title.trim(), kind: f.kind.value, projectId: f.proj.value || null }); } },
      f.title, f.date, f.start, f.end, f.kind, f.proj, f.rep, h('button', { class: 'btn', type: 'submit' }, 'Agendar'));
    const icsIn = h('input', { id: 'ics-file', type: 'file', accept: '.ics,text/calendar', class: 'sr-only', onchange: async e => { const fl = e.target.files[0]; if (!fl) return; const r = parseIcs(await fl.text()); const have = new Set(state.events.map(x => `${x.date}|${x.start}|${x.title}`)); icsPreview = { events: r.events.filter(x => !have.has(`${x.date}|${x.start}|${x.title}`)), skipped: r.skipped, dup: r.events.filter(x => have.has(`${x.date}|${x.start}|${x.title}`)).length }; e.target.value = ''; update(); } });
    const exportIcs = () => { const url = URL.createObjectURL(new Blob([toIcs(state.events, today)], { type: 'text/calendar' })); const a = h('a', { href: url, download: `astrolabio-${today}.ics` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Calendario exportado (.ics)'); };
    const icsRow = h('div', { class: 'row', style: { marginTop: 'var(--s3)' } }, h('button', { class: 'btn ghost small', onclick: exportIcs }, 'Exportar .ics'), h('label', { class: 'btn ghost small', for: 'ics-file', tabindex: 0, role: 'button', onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); icsIn.click(); } } }, 'Importar .ics'), icsIn,
      icsPreview && h('span', { role: 'status', class: 'row' }, h('span', { class: 'label' }, `${icsPreview.events.length} eventos nuevos · ${icsPreview.dup} repetidos · ${icsPreview.skipped} omitidos (todo el día o sin hora)`), icsPreview.events.length > 0 && h('button', { id: 'ics-yes', class: 'btn small', onclick: () => { const evs = icsPreview.events; icsPreview = null; store.dispatch({ type: 'event/addMany', events: evs }); toast(`${evs.length} eventos importados`); } }, 'Importar'), h('button', { class: 'btn ghost small', onclick: () => { icsPreview = null; update(); } }, 'Cancelar')));
    const add = h('section', { class: 'card', 'aria-labelledby': 'h-ev' }, h('h2', { id: 'h-ev' }, 'Agendar evento o bloque'), form, err, icsRow);

    return [head, h('div', { class: 'cal-layout' }, h('div', { class: 'stack', style: { minWidth: 0 } }, grid, detail), side), add];
  }

  /** Móvil: tira de 7 días + agenda del día seleccionado (la cuadrícula semanal no cabe en el teléfono). */
  function dayView(state, ws) {
    const days = range(ws, addDays(ws, 6));
    if (!days.includes(anchor)) anchor = ws;
    const evs = state.events.filter(e => e.date === anchor).sort((a, b) => a.start.localeCompare(b.start)), tasks = state.tasks.filter(t => !t.done && t.due === anchor);
    const strip = h('div', { class: 'daystrip', role: 'group', 'aria-label': 'Día de la semana' }, ...days.map((d, i) => {
      const n = state.events.filter(e => e.date === d).length + state.tasks.filter(t => !t.done && t.due === d).length;
      return h('button', { class: `dchip${d === anchor ? ' on' : ''}${d === today ? ' today' : ''}`, 'aria-pressed': d === anchor, 'aria-label': `${fmtLong(d)}${n ? `, ${n} cosas` : ''}`, onclick: () => { anchor = d; selected = null; update(); } }, h('small', {}, DIAS[i]), h('strong', {}, d.slice(8)), h('i', { class: 'pip', style: { opacity: n ? 1 : 0 } }));
    }));
    return h('section', { class: 'card', 'aria-label': 'Agenda del día' }, strip, h('h3', { style: { margin: 'var(--s4) 0 var(--s2)' } }, fmtLong(anchor)),
      evs.length || tasks.length ? h('ul', { class: 'list' },
        ...evs.map(e => { const [kl, kc] = KIND[e.kind] || KIND.personal; return h('li', {}, h('button', { class: `ev-row${selected === e.id ? ' sel' : ''}`, style: { '--k': kc }, onclick: () => { selected = selected === e.id ? null : e.id; update(); } }, h('span', { class: 'num ev-time' }, `${e.start}–${e.end}`), h('span', { class: 'grow clip' }, e.title), h('span', { class: 'chip' }, kl))); }),
        ...tasks.map(t => h('li', {}, h('input', { id: `ct-${t.id}`, type: 'checkbox', class: 'check', 'aria-label': `Completar: ${t.title}`, onchange: () => store.dispatch({ type: 'task/toggle', id: t.id }) }), h('span', { class: 'grow clip' }, t.title), h('span', { class: 'chip' }, 'tarea'))))
        : h('div', { class: 'empty' }, h('strong', {}, 'Día libre'), 'No hay eventos ni tareas para este día.'));
  }

  function weekGrid(state, ws) {
    const days = range(ws, addDays(ws, 6)), now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
    const hourLabels = Array.from({ length: H1 - H0 }, (_, i) => h('div', { class: 'hl', style: { height: `${PX}px` } }, `${String(H0 + i).padStart(2, '0')}:00`));
    const cols = days.map((d, i) => {
      const tasks = state.tasks.filter(t => !t.done && t.due === d);
      const evs = state.events.filter(e => e.date === d);
      return h('div', { class: `day${d === today ? ' today' : ''}` },
        h('div', { class: 'dh' }, h('strong', {}, `${DIAS[i]} ${d.slice(8)}`), tasks.length > 0 && h('span', { class: 'chip', title: tasks.map(t => t.title).join('\n') }, `${tasks.length} tarea${tasks.length > 1 ? 's' : ''}`)),
        h('div', { class: 'dc', style: { height: `${(H1 - H0) * PX}px` } },
          ...(() => { const lay = new Map(layoutEvents(evs, { px: PX, h0: H0, h1: H1, minH: 44 }).map(l => [l.id, l]));
            return evs.filter(e => lay.has(e.id)).map(e => { const l = lay.get(e.id), [kl, kc] = KIND[e.kind] || KIND.personal;
              return h('button', { class: `ev${selected === e.id ? ' sel' : ''}`, style: { top: `${l.top}px`, height: `${l.height}px`, left: `calc(${(l.col / l.cols) * 100}% + 3px)`, right: `calc(${((l.cols - l.col - 1) / l.cols) * 100}% + 3px)`, '--k': kc }, 'aria-label': `${e.title}, ${e.start} a ${e.end}, ${kl}`, onclick: () => { selected = selected === e.id ? null : e.id; update(); } }, h('span', { class: 'clip' }, e.title), h('small', {}, `${e.start}–${e.end}`)); }); })(),
          d === today && nowMin >= H0 * 60 && nowMin <= H1 * 60 && h('div', { class: 'now', style: { top: `${((nowMin - H0 * 60) / 60) * PX}px` }, 'aria-hidden': 'true' })));
    });
    return h('section', { class: 'card week', 'aria-label': 'Semana' }, h('div', { class: 'wk' }, h('div', { class: 'hours' }, h('div', { class: 'dh' }), ...hourLabels), ...cols));
  }

  function monthGrid(state, ms) {
    const lead = dow(ms), total = Math.ceil((lead + daysInMonth(ms)) / 7) * 7;
    const cells = Array.from({ length: total }, (_, i) => {
      const d = addDays(ms, i - lead); const inM = d.startsWith(ms.slice(0, 7));
      const n = state.events.filter(e => e.date === d).length, t = state.tasks.filter(x => !x.done && x.due === d).length;
      return h('button', { class: `mc${inM ? '' : ' out'}${d === today ? ' today' : ''}`, 'aria-label': `${fmtLong(d)}: ${n} eventos, ${t} tareas`, onclick: () => { mode = 'semana'; anchor = d; selected = null; update(); } },
        h('span', { class: 'num' }, d.slice(8)), n > 0 && h('span', { class: 'chip', style: { color: 'var(--a-tiempo)' } }, `${n} ev`), t > 0 && h('span', { class: 'chip' }, `${t} tar`));
    });
    return h('section', { class: 'card', 'aria-label': 'Mes' }, h('div', { class: 'mgrid' }, ...DIAS.map(d => h('div', { class: 'label', style: { textAlign: 'center' } }, d)), ...cells));
  }
  update();
  return host;
}
