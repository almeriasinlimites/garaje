import type { Deadline, MaintenanceTask, ServiceLog } from '../types';
import { addDays, addMonths, diffDays, fmtDate, fmtKm, humanDays } from './dates';

export type Status = 'overdue' | 'soon' | 'ok' | 'unknown';
export const SOON_DAYS = 30;
export const STATUS_RANK: Record<Status, number> = { overdue: 0, soon: 1, unknown: 2, ok: 3 };

export interface TaskDue {
  task: MaintenanceTask;
  lastKm: number | null;
  lastDate: string | null;
  lastLogId: string | null;
  nextKm: number | null;
  nextDate: string | null;
  remainingKm: number | null;
  remainingDays: number | null;
  /** Fecha estimada en la que se alcanzarán los km, según el ritmo de uso. */
  predictedDate: string | null;
  /** Días hasta lo que llegue antes (fecha o km estimados). */
  daysLeft: number | null;
  status: Status;
  /** Fracción del intervalo consumida (1 = toca ya). */
  progress: number | null;
}

/** Ritmo de uso (km/día) a partir de lecturas de cuentakilómetros, priorizando el último año. */
export function kmPerDay(points: { date: string; km: number }[], today: string): number | null {
  const recent = points.filter((r) => diffDays(today, r.date) <= 365);
  const pool = recent.length >= 2 ? recent : points;
  if (pool.length < 2) return null;
  const sorted = [...pool].sort((a, b) => a.date.localeCompare(b.date) || a.km - b.km);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const days = diffDays(last.date, first.date);
  if (days < 7 || last.km <= first.km) return null;
  return (last.km - first.km) / days;
}

export function lastDone(
  task: MaintenanceTask,
  logs: ServiceLog[],
): { km: number | null; date: string | null; logId: string | null } | null {
  let best: ServiceLog | null = null;
  for (const l of logs) {
    if (l.deletedAt || !l.taskIds.includes(task.id)) continue;
    if (!best || l.date > best.date || (l.date === best.date && l.km > best.km)) best = l;
  }
  const fromLog = best ? { km: best.km, date: best.date, logId: best.id } : null;
  const hasBase = task.baselineDate != null || task.baselineKm != null;
  const base = hasBase ? { km: task.baselineKm, date: task.baselineDate, logId: null } : null;
  if (fromLog && base) {
    if (base.date && base.date > fromLog.date) return base;
    if (!base.date && base.km != null && base.km > fromLog.km) return base;
    return fromLog;
  }
  return fromLog ?? base;
}

export function computeTaskDue(
  task: MaintenanceTask,
  logs: ServiceLog[],
  odometerKm: number,
  kmDay: number | null,
  today: string,
): TaskDue {
  const last = lastDone(task, logs);
  const res: TaskDue = {
    task,
    lastKm: last?.km ?? null,
    lastDate: last?.date ?? null,
    lastLogId: last?.logId ?? null,
    nextKm: null,
    nextDate: null,
    remainingKm: null,
    remainingDays: null,
    predictedDate: null,
    daysLeft: null,
    status: 'unknown',
    progress: null,
  };
  if (!last) return res;

  const fracs: number[] = [];
  if (task.intervalKm && last.km != null) {
    res.nextKm = last.km + task.intervalKm;
    res.remainingKm = res.nextKm - odometerKm;
    fracs.push((odometerKm - last.km) / task.intervalKm);
    if (kmDay && res.remainingKm > 0) res.predictedDate = addDays(today, Math.round(res.remainingKm / kmDay));
  }
  if (task.intervalMonths && last.date) {
    res.nextDate = addMonths(last.date, task.intervalMonths);
    res.remainingDays = diffDays(res.nextDate, today);
    const total = diffDays(res.nextDate, last.date);
    fracs.push(total > 0 ? diffDays(today, last.date) / total : 1);
  }
  if (!fracs.length) return res; // faltan km o fecha para el intervalo configurado

  const candidates: number[] = [];
  if (res.remainingDays != null) candidates.push(res.remainingDays);
  if (res.predictedDate) candidates.push(diffDays(res.predictedDate, today));
  res.daysLeft = candidates.length ? Math.min(...candidates) : null;
  res.progress = Math.max(...fracs);

  const overdue =
    (res.remainingKm != null && res.remainingKm <= 0) || (res.remainingDays != null && res.remainingDays <= 0);
  const soonKm = task.intervalKm ? Math.max(task.intervalKm * 0.1, 200) : 0;
  const soon =
    (res.remainingKm != null && res.remainingKm <= soonKm) || (res.daysLeft != null && res.daysLeft <= SOON_DAYS);
  res.status = overdue ? 'overdue' : soon ? 'soon' : 'ok';
  return res;
}

export function compareDue(a: TaskDue, b: TaskDue): number {
  return (
    STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
    (b.progress ?? -1) - (a.progress ?? -1) ||
    a.task.sort - b.task.sort
  );
}

export function describeDue(d: TaskDue): string {
  if (d.status === 'unknown') {
    if (d.lastKm == null && d.lastDate == null) return 'Sin registro: indica cuándo se hizo por última vez';
    return 'Faltan datos (km o fecha) de la última vez';
  }
  const parts: string[] = [];
  if (d.remainingKm != null)
    parts.push(d.remainingKm <= 0 ? `pasado por ${fmtKm(-d.remainingKm)}` : `faltan ${fmtKm(d.remainingKm)}`);
  if (d.remainingDays != null)
    parts.push(d.remainingDays <= 0 ? `vencido hace ${humanDays(d.remainingDays)}` : `en ${humanDays(d.remainingDays)}`);
  let s = parts.join(' · ');
  if (d.predictedDate && d.status !== 'overdue' && (d.remainingDays == null || d.predictedDate < (d.nextDate ?? '9999')))
    s += ` (≈ ${fmtDate(d.predictedDate)} a tu ritmo)`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function deadlineStatus(dl: Deadline, today: string): { status: Status; days: number } {
  const days = diffDays(dl.dueDate, today);
  return { status: days < 0 ? 'overdue' : days <= SOON_DAYS ? 'soon' : 'ok', days };
}

export function describeDeadline(days: number): string {
  if (days < 0) return `Vencido hace ${humanDays(days)}`;
  if (days === 0) return 'Vence hoy';
  return `Vence en ${humanDays(days)}`;
}
