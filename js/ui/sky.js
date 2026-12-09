import { reduced } from './motion.js';

const GLOW = { tiempo: '47,168,208', proyectos: '194,150,40', ideas: '143,92,232', finanzas: '54,179,126', habitos: '229,96,79' };

export function startSky(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, raf = 0, stars = [], mx = 0, my = 0, glow = null, running = true;
  const still = reduced();

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1); w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(180, (w * h) / 9000));
    stars = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + .25, d: Math.random() * .9 + .1, p: Math.random() * 6.28, sp: Math.random() * 1.4 + .3 }));
    draw(0);
  }
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    if (glow) { const g = ctx.createRadialGradient(w * .7, h * .2, 0, w * .7, h * .2, Math.max(w, h) * .6); g.addColorStop(0, `rgba(${glow},.16)`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    for (const s of stars) {
      const a = still ? .7 : .45 + .45 * Math.sin(t / 1000 * s.sp + s.p);
      const x = s.x + (still ? 0 : mx * 14 * s.d), y = s.y + (still ? 0 : my * 14 * s.d);
      ctx.globalAlpha = Math.max(.08, a); ctx.fillStyle = s.r > 1.1 ? '#F4E3B0' : '#CFD3FF';
      ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function loop(t) { if (!running) return; draw(t); raf = requestAnimationFrame(loop); }
  const onMove = e => { mx = e.clientX / w - .5; my = e.clientY / h - .5; };
  const onVis = () => { running = !document.hidden && !still; cancelAnimationFrame(raf); if (running) raf = requestAnimationFrame(loop); };

  addEventListener('resize', resize); document.addEventListener('visibilitychange', onVis);
  if (!still) addEventListener('pointermove', onMove, { passive: true });
  resize(); running = !still; if (running) raf = requestAnimationFrame(loop);
  return {
    stop() { running = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis); },
    setGlow(areaId) { glow = GLOW[areaId] || null; if (still) draw(0); }
  };
}
