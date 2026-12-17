import Dexie, { type EntityTable } from 'dexie';
import type { Deadline, MaintenanceTask, OdometerReading, ServiceLog, Synced, Vehicle } from './types';

class GarajeDB extends Dexie {
  vehicles!: EntityTable<Vehicle, 'id'>;
  tasks!: EntityTable<MaintenanceTask, 'id'>;
  logs!: EntityTable<ServiceLog, 'id'>;
  deadlines!: EntityTable<Deadline, 'id'>;
  readings!: EntityTable<OdometerReading, 'id'>;

  constructor() {
    super('garaje');
    this.version(1).stores({
      vehicles: 'id, updatedAt',
      tasks: 'id, vehicleId, updatedAt',
      logs: 'id, vehicleId, date, updatedAt',
      deadlines: 'id, vehicleId, dueDate, updatedAt',
      readings: 'id, vehicleId, date, updatedAt',
    });
  }
}

export const db = new GarajeDB();

export const uid = () => crypto.randomUUID();
export const nowISO = () => new Date().toISOString();

/** Rellena id y marcas de tiempo de una entidad nueva. */
export function fresh<T extends object>(data: T): T & Synced {
  const now = nowISO();
  return { ...data, id: uid(), createdAt: now, updatedAt: now, deletedAt: null };
}
