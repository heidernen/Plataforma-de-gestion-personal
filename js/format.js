export const money = (n, cur = '$') => {
  const a = Math.abs(n), cents = a < 10000 && Math.abs(a - Math.round(a)) >= 0.005; // centavos solo si importan
  return `${n < 0 && (cents || Math.round(a) > 0) ? '−' : ''}${cur}${(cents ? a : Math.round(a)).toLocaleString('es-MX', cents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {})}`;
};
export const pct = (x, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const hours = min => `${(min / 60).toFixed(1).replace(/\.0$/, '')} h`;
