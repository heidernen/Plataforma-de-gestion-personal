import { h } from './dom.js';
export const EVERY = { daily: 'cada día', weekly: 'cada semana', monthly: 'cada mes' };
/** Selector de repetición compartido por movimientos, tareas y eventos. */
export const repeatSelect = (label = 'Repetir') => h('select', { 'aria-label': label }, h('option', { value: '' }, 'No repetir'), ...Object.entries(EVERY).map(([k, v]) => h('option', { value: k }, `Repetir ${v}`)));
