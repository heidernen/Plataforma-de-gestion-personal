import { h, toast } from '../ui/dom.js';
import { stagger } from '../ui/motion.js';
import { requestPersist, isPersisted } from '../persist.js';

let confirming = null; // 'blank' | 'demo' | null
let pendingImport = null; // texto del JSON a importar, a la espera de confirmar

export function render(ctx) {
  const host = h('div', {});
  const refresh = id => { host.replaceChildren(build({ ...ctx, animate: false, state: ctx.store.get() }, refresh)); if (id) document.getElementById(id)?.focus(); };
  host.append(build(ctx, refresh));
  return host;
}

function build(ctx, refresh) {
  const { store, state, today } = ctx;
  const err = h('div', { class: 'err', role: 'alert', id: 'import-err' });
  const name = h('input', { id: 'set-name', type: 'text', value: state.settings.name, maxlength: 40, 'aria-label': 'Tu nombre' });
  const cur = h('input', { type: 'text', value: state.settings.currency, maxlength: 4, style: { width: '5rem' }, 'aria-label': 'Símbolo de moneda' });
  const bud = h('input', { type: 'number', min: '0', step: '10', value: state.settings.monthlyBudget, style: { width: '9rem' }, 'aria-label': 'Presupuesto mensual' });

  const prefs = h('section', { class: 'card', 'aria-labelledby': 'h-pref' }, h('h2', { id: 'h-pref' }, 'Preferencias'),
    h('form', { class: 'inline', onsubmit: e => { e.preventDefault(); const b = Number(bud.value); store.dispatch({ type: 'settings/update', patch: { name: name.value.trim(), currency: cur.value.trim() || '$', monthlyBudget: Number.isFinite(b) && b >= 0 ? b : state.settings.monthlyBudget } }); toast('Preferencias guardadas'); } },
      h('label', { class: 'field' }, 'Nombre', name), h('label', { class: 'field' }, 'Moneda', cur), h('label', { class: 'field' }, 'Presupuesto mensual', bud), h('button', { class: 'btn', type: 'submit' }, 'Guardar')));

  const file = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'import-file', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    pendingImport = await f.text(); err.textContent = ''; e.target.value = ''; refresh('import-yes');
  } });
  const importAsk = () => pendingImport === null ? null : h('div', { class: 'row', style: { marginTop: 'var(--s2)' } }, h('span', { class: 'err' }, 'Esto reemplaza tus datos actuales (se guarda una copia de respaldo).'),
    h('button', { id: 'import-yes', class: 'btn danger small', onclick: () => { const r = store.importJson(pendingImport); pendingImport = null; if (r.ok) toast('Datos importados'); else { err.textContent = r.error; refresh(); } } }, 'Sí, reemplazar'),
    h('button', { class: 'btn ghost small', onclick: () => { pendingImport = null; refresh(); } }, 'Cancelar'));
  const data = h('section', { class: 'card', 'aria-labelledby': 'h-data' }, h('h2', { id: 'h-data' }, 'Tus datos'),
    h('p', { class: 'muted', style: { marginBottom: 'var(--s3)' } }, 'Todo vive en este navegador. Exporta una copia para respaldarla o moverla a otro dispositivo.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => { const url = URL.createObjectURL(new Blob([store.exportJson()], { type: 'application/json' })); const a = h('a', { href: url, download: `astrolabio-${today}.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); store.dispatch({ type: 'settings/update', patch: { lastExport: today } }); toast('Copia exportada'); } }, 'Exportar copia (JSON)'),
      h('label', { class: 'btn ghost', for: 'import-file', tabindex: 0, role: 'button', onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } } }, 'Importar copia'), file),
    importAsk(), err);

  const askBtn = (kind, label, danger) => confirming === kind
    ? h('span', { class: 'row' }, h('span', { class: 'err' }, 'Esto reemplaza tus datos actuales.'), h('button', { id: 'confirm-yes', class: 'btn danger small', onclick: () => { confirming = null; store.reset({ empty: kind === 'blank' }); toast(kind === 'blank' ? 'Empezaste en blanco' : 'Datos de ejemplo restablecidos'); } }, 'Sí, continuar'), h('button', { class: 'btn ghost small', onclick: () => { confirming = null; refresh(); } }, 'Cancelar'))
    : h('button', { class: danger ? 'btn danger' : 'btn ghost', onclick: () => { confirming = kind; refresh('confirm-yes'); } }, label);
  const reset = h('section', { class: 'card', 'aria-labelledby': 'h-reset' }, h('h2', { id: 'h-reset' }, 'Empezar de nuevo'),
    h('p', { class: 'muted', style: { marginBottom: 'var(--s3)' } }, 'Los datos de ejemplo te dejan explorar los análisis. Cuando quieras, empieza con tu propia información.'),
    h('div', { class: 'stack' }, h('div', {}, askBtn('demo', 'Restablecer datos de ejemplo', false)), h('div', {}, askBtn('blank', 'Empezar en blanco', true))));

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const persistMsg = h('p', { class: 'label', role: 'status', style: { marginTop: 'var(--s2)' } });
  isPersisted().then(p => { persistMsg.textContent = p ? '🔒 El navegador protege tus datos contra borrado automático.' : 'Tus datos aún no están protegidos contra borrado automático del navegador.'; });
  const canPrompt = !!(window.__install && window.__install.prompt);
  const install = h('section', { class: 'card', 'aria-labelledby': 'h-install' }, h('h2', { id: 'h-install' }, 'Instalar en tu teléfono'),
    standalone ? h('p', { class: 'muted' }, '✅ Estás usando Astrolabio como app instalada.')
      : h('div', { class: 'stack' },
        h('p', { class: 'muted' }, 'Instálala para abrirla desde la pantalla de inicio, a pantalla completa y con soporte sin conexión.'),
        canPrompt ? h('div', {}, h('button', { class: 'btn', onclick: async () => { const e = window.__install.prompt; window.__install.prompt = null; e.prompt(); await e.userChoice; refresh(); } }, 'Instalar app')) : null,
        h('ol', { class: 'muted', style: { margin: 0, paddingLeft: '1.2rem' } },
          h('li', {}, 'Android (Chrome): menú ⋮ → «Instalar app» o «Añadir a la pantalla de inicio».'),
          h('li', {}, 'iPhone (Safari): botón Compartir → «Añadir a pantalla de inicio».'),
          h('li', {}, 'Necesita abrirse desde una dirección https (por ejemplo, donde publiques la app).'))),
    h('div', { class: 'row', style: { marginTop: 'var(--s3)' } }, h('button', { class: 'btn ghost small', onclick: async () => { const ok = await requestPersist(); persistMsg.textContent = ok ? '🔒 Almacenamiento protegido.' : 'El navegador no concedió protección (suele pasar al usarla instalada o con más uso).'; } }, 'Proteger mis datos')), persistMsg);

  const root = h('div', { class: 'stack' }, h('header', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Ajustes'), h('p', {}, 'Tu observatorio, a tu medida.'))), prefs, install, data, reset);
  if (ctx.animate) stagger(root);
  return root;
}
