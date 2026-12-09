export const money = (n, cur = '$') => `${n < 0 ? '−' : ''}${cur}${Math.abs(Math.round(n)).toLocaleString('es-MX')}`;
export const pct = (x, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const hours = min => `${(min / 60).toFixed(1).replace(/\.0$/, '')} h`;
