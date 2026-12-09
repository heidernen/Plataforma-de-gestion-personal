import { AREA_IDS, AREAS } from '../areas.js';
import { areaScores } from './scores.js';
import { buildInsights } from './insights.js';

/** Modelo del grafo de interconexiones: nodos (áreas, proyectos, hábitos) y aristas reales o de cruce. */
export function buildGraph(state, todayIso) {
  const scores = areaScores(state, todayIso);
  const nodes = AREA_IDS.map(id => ({ id, kind: 'area', label: AREAS[id].label, area: id, score: scores[id] }));
  const edges = [];
  const link = (from, to, weight, kind = 'real', label = '') => { if (weight > 0) edges.push({ from, to, weight, kind, label }); };

  for (const p of state.projects.filter(p => p.status !== 'done')) {
    const id = `project:${p.id}`; nodes.push({ id, kind: 'project', label: p.name, area: 'proyectos', color: p.color });
    link(id, 'proyectos', 1, 'parent');
    link(id, 'finanzas', state.transactions.filter(t => t.projectId === p.id).length, 'real', 'gastos del proyecto');
    link(id, 'tiempo', state.events.filter(e => e.projectId === p.id).length, 'real', 'bloques de tiempo');
    link(id, 'ideas', state.ideas.filter(i => i.promotedTo && i.promotedTo.kind === 'project' && i.promotedTo.id === p.id).length, 'real', 'idea de origen');
  }
  for (const hb of state.habits) {
    const id = `habit:${hb.id}`; nodes.push({ id, kind: 'habit', label: hb.name, area: 'habitos' });
    link(id, 'habitos', 1, 'parent');
    const projs = {}; for (const t of state.tasks.filter(t => t.habitId === hb.id && t.projectId)) projs[t.projectId] = (projs[t.projectId] || 0) + 1;
    for (const [pid, n] of Object.entries(projs)) link(id, `project:${pid}`, n, 'real', 'tareas ligadas');
  }
  for (const ins of buildInsights(state, todayIso).filter(i => i.area === 'cruce')) {
    const hid = `habit:${ins.id.replace('cruce-', '')}`;
    if (nodes.some(n => n.id === hid)) link(hid, 'finanzas', ins.strength, 'cruce', ins.title);
  }
  return { nodes, edges: edges.filter(e => nodes.some(n => n.id === e.from) && nodes.some(n => n.id === e.to)) };
}
