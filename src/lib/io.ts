import { db } from '../db';
import type { Deadline, MaintenanceTask, OdometerReading, ServiceLog, Vehicle } from '../types';
import { todayISO } from './dates';

// ---------- Copia de seguridad JSON (incluye fotos como dataURL) ----------

const blobToDataURL = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

const dataURLToBlob = async (s: string) => (await fetch(s)).blob();

export interface Backup {
  app: 'garaje';
  version: 1;
  exportedAt: string;
  vehicles: (Omit<Vehicle, 'photo'> & { photo?: string | null })[];
  tasks: MaintenanceTask[];
  logs: (Omit<ServiceLog, 'attachments'> & { attachments: string[] })[];
  deadlines: Deadline[];
  readings: OdometerReading[];
}

export async function exportBackup(): Promise<Backup> {
  const [vehicles, tasks, logs, deadlines, readings] = await Promise.all([
    db.vehicles.toArray(),
    db.tasks.toArray(),
    db.logs.toArray(),
    db.deadlines.toArray(),
    db.readings.toArray(),
  ]);
  return {
    app: 'garaje',
    version: 1,
    exportedAt: new Date().toISOString(),
    vehicles: await Promise.all(vehicles.map(async (v) => ({ ...v, photo: v.photo ? await blobToDataURL(v.photo) : null }))),
    tasks,
    logs: await Promise.all(logs.map(async (l) => ({ ...l, attachments: await Promise.all(l.attachments.map(blobToDataURL)) }))),
    deadlines,
    readings,
  };
}

/** Sustituye todos los datos por los de la copia. */
export async function importBackup(data: Backup) {
  if (data?.app !== 'garaje' || data.version !== 1) throw new Error('El archivo no es una copia de Garaje válida.');
  const vehicles: Vehicle[] = await Promise.all(
    data.vehicles.map(async (v) => ({ ...v, photo: v.photo ? await dataURLToBlob(v.photo) : null })),
  );
  const logs: ServiceLog[] = await Promise.all(
    data.logs.map(async (l) => ({ ...l, attachments: await Promise.all((l.attachments ?? []).map(dataURLToBlob)) })),
  );
  await db.transaction('rw', [db.vehicles, db.tasks, db.logs, db.deadlines, db.readings], async () => {
    await Promise.all([db.vehicles.clear(), db.tasks.clear(), db.logs.clear(), db.deadlines.clear(), db.readings.clear()]);
    await db.vehicles.bulkAdd(vehicles);
    await db.tasks.bulkAdd(data.tasks);
    await db.logs.bulkAdd(logs);
    await db.deadlines.bulkAdd(data.deadlines);
    await db.readings.bulkAdd(data.readings);
  });
}

// ---------- CSV del historial ----------

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function logsToCSV(logs: ServiceLog[], vehicles: Vehicle[], tasks: MaintenanceTask[]): string {
  const vName = new Map(vehicles.map((v) => [v.id, v.name]));
  const tName = new Map(tasks.map((t) => [t.id, t.name]));
  const header = ['Fecha', 'Vehículo', 'Km', 'Trabajo', 'Tareas', 'Coste (€)', 'Taller', 'Lo hice yo', 'Piezas', 'Notas'];
  const rows = [...logs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => [
      l.date,
      vName.get(l.vehicleId) ?? '',
      l.km,
      l.title,
      l.taskIds.map((id) => tName.get(id) ?? '').filter(Boolean).join(' + '),
      l.cost != null ? String(l.cost).replace('.', ',') : '',
      l.workshop ?? '',
      l.diy ? 'sí' : 'no',
      l.parts ?? '',
      l.notes ?? '',
    ]);
  // ';' como separador: Excel en español lo abre directamente
  return '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n');
}

// ---------- Calendario .ics ----------

export interface CalEvent {
  uid: string;
  date: string; // YYYY-MM-DD
  title: string;
  description?: string;
}

const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

export function buildICS(events: CalEvent[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Garaje//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Garaje'];
  for (const e of events) {
    const d = e.date.replace(/-/g, '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@garaje`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${d}`,
      `SUMMARY:${icsEscape(e.title)}`,
      ...(e.description ? [`DESCRIPTION:${icsEscape(e.description)}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscape(e.title)}`,
      'TRIGGER:-P7D',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

// ---------- Descarga ----------

export function download(filename: string, content: string | Blob, type = 'application/octet-stream') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const stampedName = (base: string, ext: string) => `${base}-${todayISO()}.${ext}`;
