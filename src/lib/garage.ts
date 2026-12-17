import type { Deadline, MaintenanceTask, OdometerReading, ServiceLog, Vehicle } from '../types';
import { compareDue, computeTaskDue, deadlineStatus, describeDeadline, describeDue, kmPerDay, STATUS_RANK, type Status, type TaskDue } from './due';

export interface GarageData {
  vehicles: Vehicle[];
  tasks: MaintenanceTask[];
  logs: ServiceLog[];
  deadlines: Deadline[];
  readings: OdometerReading[];
}

export function vehicleKmPerDay(v: Vehicle, data: GarageData, today: string) {
  const pts = [
    ...data.readings.filter((r) => r.vehicleId === v.id),
    ...data.logs.filter((l) => l.vehicleId === v.id),
    { date: v.odometerDate, km: v.odometerKm },
  ];
  return kmPerDay(pts, today);
}

export function vehicleDues(v: Vehicle, data: GarageData, today: string): TaskDue[] {
  const kmDay = vehicleKmPerDay(v, data, today);
  const logs = data.logs.filter((l) => l.vehicleId === v.id);
  return data.tasks
    .filter((t) => t.vehicleId === v.id && t.active)
    .map((t) => computeTaskDue(t, logs, v.odometerKm, kmDay, today))
    .sort(compareDue);
}

export interface Alert {
  vehicle: Vehicle;
  kind: 'task' | 'deadline';
  refId: string;
  title: string;
  status: Status;
  detail: string;
  progress: number;
}

export function garageAlerts(data: GarageData, today: string): Alert[] {
  const out: Alert[] = [];
  for (const v of data.vehicles) {
    for (const d of vehicleDues(v, data, today)) {
      if (d.status === 'overdue' || d.status === 'soon')
        out.push({ vehicle: v, kind: 'task', refId: d.task.id, title: d.task.name, status: d.status, detail: describeDue(d), progress: d.progress ?? 0 });
    }
    for (const dl of data.deadlines.filter((x) => x.vehicleId === v.id)) {
      const { status, days } = deadlineStatus(dl, today);
      if (status !== 'ok')
        out.push({ vehicle: v, kind: 'deadline', refId: dl.id, title: dl.title, status, detail: describeDeadline(days), progress: 1 - days / 30 });
    }
  }
  return out.sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.progress - a.progress);
}
