const MIN = 7;

export function slope(values) {
  const n = values.length; if (n < MIN) return null;
  const mx = (n - 1) / 2, my = values.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (i - mx) * (values[i] - my); den += (i - mx) ** 2; }
  return num / den;
}

export function pearson(a, b) {
  const n = Math.min(a.length, b.length); if (n < MIN) return null;
  const x = a.slice(0, n), y = b.slice(0, n);
  const mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  if (sxx === 0 || syy === 0) return null;
  return sxy / Math.sqrt(sxx * syy);
}

export function movingAvg(values, window) {
  return values.map((_, i) => { const s = values.slice(Math.max(0, i - window + 1), i + 1); return s.reduce((a, b) => a + b, 0) / s.length; });
}

export const pctChange = (prev, curr) => (prev === 0 ? null : (curr - prev) / prev);
