import type { ItvCategory } from '../types';
import { addMonths, todayISO } from './dates';

/**
 * Periodicidad de la ITV en España (RD 920/2017), en meses de antigüedad
 * desde la primera matriculación:
 *  - M1 turismo:        exento 4 años, bienal hasta 10, anual después.
 *  - N1 furgoneta:      exento 2 años, bienal hasta 6, anual hasta 10, semestral después.
 *  - L  motocicleta:    exenta 4 años, bienal después.
 *  - L1 ciclomotor:     exento 3 años, bienal después.
 * Es una ayuda: la fecha real es la de la tarjeta ITV / pegatina.
 */
export const ITV_LABELS: Record<ItvCategory, string> = {
  M1: 'Turismo (M1)',
  N1: 'Furgoneta / mixto (N1)',
  L: 'Motocicleta (L3e)',
  L1: 'Ciclomotor (L1e)',
};

export function itvScheduleMonths(cat: ItvCategory, maxYears = 40): number[] {
  const out: number[] = [];
  switch (cat) {
    case 'M1':
      for (let y = 4; y < 10; y += 2) out.push(y * 12);
      for (let y = 10; y <= maxYears; y++) out.push(y * 12);
      break;
    case 'N1':
      for (let y = 2; y <= 6; y += 2) out.push(y * 12);
      for (let y = 7; y <= 10; y++) out.push(y * 12);
      for (let m = 126; m <= maxYears * 12; m += 6) out.push(m);
      break;
    case 'L':
      for (let y = 4; y <= maxYears; y += 2) out.push(y * 12);
      break;
    case 'L1':
      for (let y = 3; y <= maxYears; y += 2) out.push(y * 12);
      break;
  }
  return out;
}

/**
 * Próxima ITV sugerida.
 * - Con `lastItv`: la primera fecha del calendario posterior a esa inspección
 *   (se admite pasarla hasta un mes antes sin perder la fecha de aniversario).
 * - Sin `lastItv`: la primera fecha del calendario a partir de hoy (se asume que está al día).
 */
export function nextItvDate(
  registrationDate: string,
  cat: ItvCategory,
  lastItv: string | null,
  today = todayISO(),
): string | null {
  const dates = itvScheduleMonths(cat).map((m) => addMonths(registrationDate, m));
  const threshold = lastItv ? addMonths(lastItv, 1) : today;
  return dates.find((d) => (lastItv ? d > threshold : d >= threshold)) ?? null;
}
