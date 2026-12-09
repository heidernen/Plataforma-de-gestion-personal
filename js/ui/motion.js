export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function countUp(el, to, { format = n => Math.round(n).toLocaleString('es-MX'), ms = 900 } = {}) {
  if (reduced() || !Number.isFinite(to)) { el.textContent = format(to); return; }
  const t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / ms); const e = 1 - Math.pow(1 - p, 4);
    el.textContent = format(to * e);
    if (p < 1) requestAnimationFrame(step); else el.textContent = format(to);
  };
  el.textContent = format(0); requestAnimationFrame(step);
}

export function stagger(container) {
  if (reduced()) return;
  container.classList.add('enter');
  [...container.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 10)));
}
