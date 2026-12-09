import { addDays, range, dow, monthStart } from './dates.js';

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function emptyState() {
  return { version: 1, settings: { currency: '$', monthlyBudget: 2000, name: '' }, projects: [], tasks: [], events: [], ideas: [], habits: [], habitLogs: [], transactions: [], upcoming: [], reviews: [], rules: [] };
}

export function makeSeed(todayIso) {
  const r = rng(20261209);
  const s = emptyState();
  s.settings = { currency: '$', monthlyBudget: 2400, name: 'Viajero', categoryBudgets: { comida: 350, ocio: 200, hogar: 400 }, lastExport: null };
  s.projects = [
    { id: 'p1', name: 'Lanzar mi portafolio', area: 'proyectos', color: '#E9C46A', status: 'active' },
    { id: 'p2', name: 'Curso de inglés', area: 'proyectos', color: '#6EC6E6', status: 'active' },
    { id: 'p3', name: 'Mudanza de primavera', area: 'proyectos', color: '#C77DFF', status: 'active' },
    { id: 'p4', name: 'Fondo de emergencia', area: 'finanzas', color: '#7BD389', status: 'active' }
  ];
  s.habits = [
    { id: 'h1', name: 'Ejercicio', icon: 'pulse', target: 5 },
    { id: 'h2', name: 'Lectura', icon: 'book', target: 'daily' },
    { id: 'h3', name: 'Meditar', icon: 'moon', target: 4 }
  ];
  const days = range(addDays(todayIso, -89), todayIso);
  const adh = { h1: 0.55, h2: 0.7, h3: 0.4 };
  const did = new Set();
  for (const d of days) for (const h of s.habits) if (r() < adh[h.id]) { s.habitLogs.push({ habitId: h.id, date: d }); did.add(h.id + d); }

  let n = 0; const id = p => `${p}${++n}`;
  const cats = { comida: [8, 28], transporte: [2, 12], hogar: [10, 40], salud: [8, 30] };
  for (const d of days) {
    const ex = did.has('h1' + d); const weekend = dow(d) >= 5;
    for (const [c, [lo, hi]] of Object.entries(cats)) if (r() < 0.45) s.transactions.push({ id: id('t'), date: d, amount: Math.round(lo + r() * (hi - lo)), type: 'expense', category: c, note: '', projectId: null, recurring: false });
    // correlación plantada: sin ejercicio → más gasto de ocio
    const ocio = ex ? (r() < 0.25 ? 10 + r() * 14 : 0) : (r() < 0.8 ? 32 + r() * 38 : 0) + (weekend ? 8 : 0);
    if (ocio > 0) s.transactions.push({ id: id('t'), date: d, amount: Math.round(ocio), type: 'expense', category: 'ocio', note: '', projectId: null, recurring: false });
    if (d.endsWith('-01') || d.endsWith('-15')) s.transactions.push({ id: id('t'), date: d, amount: d.endsWith('-01') ? 2200 : 900, type: 'income', category: 'salario', note: 'Ingreso', projectId: null, recurring: true });
    if (r() < 0.06) s.transactions.push({ id: id('t'), date: d, amount: Math.round(20 + r() * 60), type: 'expense', category: 'proyecto', note: 'Material', projectId: r() < 0.5 ? 'p1' : 'p3', recurring: false });
  }
  const T = todayIso;
  const task = (title, projectId, due, done, priority, estMin, doneOn = null, habitId = null) => s.tasks.push({ id: id('k'), title, projectId, due, done, doneOn: done ? (doneOn || due) : null, estMin, priority, habitId });
  task('Escribir la página "Sobre mí"', 'p1', T, false, 1, 45);
  task('Pagar renta del mes', 'p4', T, false, 1, 10);
  task('Revisar presupuesto de la semana', 'p4', T, false, 2, 20);
  task('Lección 12 de inglés', 'p2', T, false, 2, 30);
  task('Cotizar camión de mudanza', 'p3', addDays(T, -2), false, 1, 25);
  task('Subir fotos del proyecto', 'p1', addDays(T, -1), false, 3, 35);
  task('Empacar cocina', 'p3', addDays(T, 3), false, 2, 90);
  task('Elegir dominio', 'p1', addDays(T, 2), false, 3, 15);
  for (let i = 1; i <= 40; i++) task(`Tarea completada ${i}`, ['p1', 'p2', 'p3', 'p4'][i % 4], addDays(T, -i * 2), true, 2, 30, addDays(T, -i * 2));
  const ev = (title, date, start, end, kind, projectId = null) => s.events.push({ id: id('e'), title, date, start, end, kind, projectId });
  for (const d of days) { if (dow(d) < 5) { ev('Bloque de foco', d, '09:00', '11:00', 'focus', 'p1'); if (r() < 0.4) ev('Reunión', d, '15:00', '16:00', 'meeting'); } }
  for (let i = 0; i <= 6; i++) { const d = addDays(T, i); if (dow(d) < 5 && i > 0) { ev('Bloque de foco', d, '09:00', '11:00', 'focus', 'p1'); } }
  ev('Clase de inglés', T, '18:30', '19:30', 'personal', 'p2');
  for (const [t, a, i] of [['Plataforma de metas con constelaciones', -3, ['proyecto']], ['Probar ayuno intermitente', -8, ['salud']], ['Newsletter mensual', -15, ['escritura']], ['Idea vieja procesada', -30, []]]) s.ideas.push({ id: id('i'), text: t, createdOn: addDays(T, a), tags: i, status: a === -30 ? 'archived' : 'inbox' });
  s.upcoming = [
    { id: id('u'), title: 'Renta', amount: 850, due: addDays(T, 2) },
    { id: id('u'), title: 'Internet', amount: 35, due: addDays(T, 5) },
    { id: id('u'), title: 'Suscripción de música', amount: 9, due: addDays(T, 9) },
    { id: id('u'), title: 'Seguro', amount: 120, due: addDays(T, 14) }
  ];
  s.reviews = [];
  void monthStart;
  return s;
}
