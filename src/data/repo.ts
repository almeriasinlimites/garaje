import { db, fresh, nowISO } from '../db';
import { addMonths, todayISO } from '../lib/dates';
import { nextItvDate } from '../lib/itv';
import type { Deadline, MaintenanceTask, OdometerReading, ServiceLog, Vehicle } from '../types';
import { templateById } from './templates';

type NewVehicle = Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;

export async function createVehicle(data: NewVehicle, templateId: string | null): Promise<string> {
  const vehicle = fresh(data);
  const items = templateId ? (templateById(templateId)?.items ?? []) : [];
  const tasks = items.map((it, i) =>
    fresh<Omit<MaintenanceTask, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>>({
      vehicleId: vehicle.id,
      name: it.name,
      category: it.category,
      intervalKm: it.intervalKm,
      intervalMonths: it.intervalMonths,
      baselineKm: null,
      baselineDate: null,
      notes: it.notes ?? '',
      active: true,
      sort: i,
    }),
  );
  const deadlines: Deadline[] = [];
  if (data.registrationDate) {
    const itv = nextItvDate(data.registrationDate, data.itvCategory, null);
    if (itv)
      deadlines.push(
        fresh({ vehicleId: vehicle.id, kind: 'itv' as const, title: 'ITV', dueDate: itv, amount: null, recurrenceMonths: null, notes: 'Fecha sugerida según la antigüedad. Compruébala en tu tarjeta ITV.' }),
      );
  }
  await db.transaction('rw', [db.vehicles, db.tasks, db.readings, db.deadlines], async () => {
    await db.vehicles.add(vehicle);
    await db.tasks.bulkAdd(tasks);
    await db.deadlines.bulkAdd(deadlines);
    await db.readings.add(fresh({ vehicleId: vehicle.id, date: data.odometerDate, km: data.odometerKm }));
  });
  return vehicle.id;
}

export async function updateVehicle(id: string, patch: Partial<Vehicle>) {
  await db.vehicles.update(id, { ...patch, updatedAt: nowISO() });
}

export async function deleteVehicle(id: string) {
  const ts = nowISO();
  const mark = { deletedAt: ts, updatedAt: ts };
  await db.transaction('rw', [db.vehicles, db.tasks, db.logs, db.deadlines, db.readings], async () => {
    await db.vehicles.update(id, mark);
    for (const table of [db.tasks, db.logs, db.deadlines, db.readings] as const)
      await (table as typeof db.tasks).where('vehicleId').equals(id).modify(mark);
  });
}

/** Registra una lectura de km. Solo sube el cuentakilómetros "actual" si es la más reciente. */
export async function recordOdometer(vehicleId: string, km: number, date = todayISO()) {
  const v = await db.vehicles.get(vehicleId);
  if (!v) return;
  await db.readings.add(fresh<Omit<OdometerReading, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>>({ vehicleId, date, km }));
  if (km >= v.odometerKm || date > v.odometerDate) await updateVehicle(vehicleId, { odometerKm: Math.max(km, v.odometerKm), odometerDate: date > v.odometerDate ? date : v.odometerDate });
}

export type LogInput = Omit<ServiceLog, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;

export async function saveLog(input: LogInput, id?: string): Promise<string> {
  let logId = id;
  if (id) await db.logs.update(id, { ...input, updatedAt: nowISO() });
  else {
    const log = fresh(input);
    await db.logs.add(log);
    logId = log.id;
  }
  const v = await db.vehicles.get(input.vehicleId);
  if (v && input.km > v.odometerKm) await recordOdometer(input.vehicleId, input.km, input.date);
  return logId!;
}

export async function deleteLog(id: string) {
  const ts = nowISO();
  await db.logs.update(id, { deletedAt: ts, updatedAt: ts });
}

export type TaskInput = Omit<MaintenanceTask, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;

export async function saveTask(input: TaskInput, id?: string) {
  if (id) await db.tasks.update(id, { ...input, updatedAt: nowISO() });
  else await db.tasks.add(fresh(input));
}

export async function deleteTask(id: string) {
  const ts = nowISO();
  await db.tasks.update(id, { deletedAt: ts, updatedAt: ts });
}

export type DeadlineInput = Omit<Deadline, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>;

export async function saveDeadline(input: DeadlineInput, id?: string) {
  if (id) await db.deadlines.update(id, { ...input, updatedAt: nowISO() });
  else await db.deadlines.add(fresh(input));
}

export async function deleteDeadline(id: string) {
  const ts = nowISO();
  await db.deadlines.update(id, { deletedAt: ts, updatedAt: ts });
}

/** Siguiente vencimiento de un plazo ya renovado/pagado, o null si no se repite. */
export function nextDueAfterRenewal(dl: Deadline, vehicle: Vehicle, today = todayISO()): string | null {
  if (dl.kind === 'itv' && !dl.recurrenceMonths) {
    if (vehicle.registrationDate) return nextItvDate(vehicle.registrationDate, vehicle.itvCategory, today, today);
    return addMonths(dl.dueDate, 24);
  }
  return dl.recurrenceMonths ? addMonths(dl.dueDate, dl.recurrenceMonths) : null;
}

/** Marca un plazo como renovado: apunta el gasto en el historial y mueve (o cierra) el plazo. */
export async function renewDeadline(dl: Deadline, vehicle: Vehicle, paid: number | null, nextDue: string | null) {
  await saveLog({
    vehicleId: vehicle.id,
    date: todayISO(),
    km: vehicle.odometerKm,
    taskIds: [],
    title: `${dl.title} (renovado)`,
    cost: paid,
    workshop: '',
    diy: false,
    parts: '',
    notes: '',
    attachments: [],
  });
  if (nextDue) await saveDeadline({ ...dl, dueDate: nextDue, amount: paid ?? dl.amount }, dl.id);
  else await deleteDeadline(dl.id);
}
