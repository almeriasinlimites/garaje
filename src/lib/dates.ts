// Fechas como 'YYYY-MM-DD' en hora local: evitan sorpresas de zona horaria.

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const todayISO = () => toISO(new Date());

export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Suma meses respetando fin de mes (31 ene + 1 mes = 28/29 feb). */
export function addMonths(s: string, n: number): string {
  const d = parseISO(s);
  const day = d.getDate();
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, last));
  return toISO(r);
}

export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** a − b en días. */
export function diffDays(a: string, b: string): number {
  return Math.round((parseISO(a).getTime() - parseISO(b).getTime()) / 86_400_000);
}

const nf = new Intl.NumberFormat('es-ES');
const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export const fmtKm = (n: number) => `${nf.format(Math.round(n))} km`;
export const fmtNum = (n: number) => nf.format(n);
export const fmtMoney = (n: number) => money.format(n);

export function fmtDate(s: string): string {
  return parseISO(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function humanDays(days: number): string {
  const d = Math.abs(days);
  if (d < 45) return d === 1 ? '1 día' : `${d} días`;
  const months = Math.round(d / 30.44);
  if (months < 18) return months === 1 ? '1 mes' : `${months} meses`;
  const years = Math.round((d / 365.25) * 10) / 10;
  return `${nf.format(years)} años`;
}
