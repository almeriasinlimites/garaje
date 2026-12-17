import { describe, expect, it } from 'vitest';
import type { MaintenanceTask, ServiceLog } from '../types';
import { addMonths, diffDays } from './dates';
import { computeTaskDue, kmPerDay, lastDone } from './due';
import { buildICS, logsToCSV } from './io';
import { nextItvDate } from './itv';

const task = (p: Partial<MaintenanceTask> = {}): MaintenanceTask => ({
  id: 't1', createdAt: '', updatedAt: '', vehicleId: 'v1', name: 'Aceite', category: 'motor',
  intervalKm: 10000, intervalMonths: 12, baselineKm: null, baselineDate: null, active: true, sort: 0, ...p,
});
const log = (p: Partial<ServiceLog> = {}): ServiceLog => ({
  id: 'l1', createdAt: '', updatedAt: '', vehicleId: 'v1', date: '2026-01-10', km: 50000, taskIds: ['t1'],
  title: 'Aceite', cost: 80, diy: false, attachments: [], ...p,
});

describe('fechas', () => {
  it('suma meses respetando fin de mes', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
  });
  it('diferencia de días sin errores por cambio de hora', () => {
    expect(diffDays('2026-03-30', '2026-03-28')).toBe(2);
    expect(diffDays('2026-10-26', '2026-10-24')).toBe(2);
  });
});

describe('vencimientos', () => {
  it('sin registro → unknown', () => {
    expect(computeTaskDue(task(), [], 60000, null, '2026-06-01').status).toBe('unknown');
  });
  it('al día, pronto y vencido por km', () => {
    const logs = [log()];
    expect(computeTaskDue(task(), logs, 55000, null, '2026-03-01').status).toBe('ok');
    expect(computeTaskDue(task(), logs, 59500, null, '2026-03-01').status).toBe('soon');
    const d = computeTaskDue(task(), logs, 60200, null, '2026-03-01');
    expect(d.status).toBe('overdue');
    expect(d.remainingKm).toBe(-200);
  });
  it('vence por fecha aunque haya pocos km (lo que llegue antes)', () => {
    const d = computeTaskDue(task(), [log()], 51000, null, '2027-01-11');
    expect(d.status).toBe('overdue');
    expect(d.nextDate).toBe('2027-01-10');
  });
  it('predice la fecha por ritmo de uso', () => {
    const d = computeTaskDue(task({ intervalMonths: null }), [log()], 55000, 50, '2026-03-01');
    expect(d.predictedDate).toBe('2026-06-09'); // 5.000 km / 50 km/día = 100 días
    expect(d.daysLeft).toBe(100);
  });
  it('usa el dato manual si es más reciente que el historial', () => {
    const t = task({ baselineKm: 58000, baselineDate: '2026-02-01' });
    expect(lastDone(t, [log()])).toMatchObject({ km: 58000, date: '2026-02-01' });
  });
  it('ignora registros borrados', () => {
    expect(lastDone(task(), [log({ deletedAt: '2026-01-11' })])).toBeNull();
  });
  it('km/día con lecturas', () => {
    expect(kmPerDay([{ date: '2026-01-01', km: 1000 }, { date: '2026-01-31', km: 1600 }], '2026-02-01')).toBe(20);
    expect(kmPerDay([{ date: '2026-01-01', km: 1000 }], '2026-02-01')).toBeNull();
  });
});

describe('ITV', () => {
  it('turismo 2020: cada 2 años desde los 4', () => {
    expect(nextItvDate('2020-06-15', 'M1', null, '2026-12-17')).toBe('2028-06-15');
    expect(nextItvDate('2020-06-15', 'M1', '2024-06-01', '2026-12-17')).toBe('2026-06-15');
  });
  it('turismo de más de 10 años: anual', () => {
    expect(nextItvDate('2010-03-01', 'M1', '2026-02-20', '2026-12-17')).toBe('2027-03-01');
  });
  it('moto 2024: primera a los 4 años', () => {
    expect(nextItvDate('2024-04-10', 'L', null, '2026-12-17')).toBe('2028-04-10');
  });
  it('furgoneta N1 de 7 años: anual', () => {
    expect(nextItvDate('2019-05-01', 'N1', '2026-04-20', '2026-12-17')).toBe('2027-05-01');
  });
});

describe('exportación', () => {
  it('CSV con ; y escapes', () => {
    const csv = logsToCSV([log({ notes: 'cambio; "urgente"' })], [{ id: 'v1', name: 'Berlingo' } as never], [task()]);
    expect(csv).toContain('2026-01-10;Berlingo;50000;Aceite;Aceite;80;;no;;"cambio; ""urgente"""');
  });
  it('ICS válido', () => {
    const ics = buildICS([{ uid: 'a', date: '2027-01-02', title: 'ITV, Berlingo' }]);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270102');
    expect(ics).toContain('SUMMARY:ITV\\, Berlingo');
  });
});
