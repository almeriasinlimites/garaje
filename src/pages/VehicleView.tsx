import { useMemo, useState } from 'react';
import BaselineSheet from '../components/BaselineSheet';
import DeadlineSheet from '../components/DeadlineSheet';
import KmDialog from '../components/KmDialog';
import TaskSheet from '../components/TaskSheet';
import { BlobImg, Empty, Progress, StatusChip } from '../components/ui';
import { CATEGORY_LABEL, KIND_ICON } from '../data/templates';
import { diffDays, fmtDate, fmtKm, fmtMoney, humanDays, todayISO } from '../lib/dates';
import { deadlineStatus, describeDeadline, describeDue, type TaskDue } from '../lib/due';
import { vehicleDues, vehicleKmPerDay, type GarageData } from '../lib/garage';
import { go, useRoute } from '../router';
import type { Deadline, Vehicle } from '../types';

const TABS = [
  ['mantenimiento', 'Mantenimiento'],
  ['historial', 'Historial'],
  ['documentos', 'Documentos'],
] as const;

interface Props {
  data: GarageData;
  vehicle: Vehicle;
  tab: string;
  openTask: string | null;
  openDeadline: string | null;
}

export default function VehicleView({ data, vehicle: v, tab, openTask, openDeadline }: Props) {
  const today = todayISO();
  const { query } = useRoute();
  const [kmOpen, setKmOpen] = useState(false);
  const [baselineOpen, setBaselineOpen] = useState(query.get('nuevo') === '1');
  const kmDay = vehicleKmPerDay(v, data, today);
  const age = diffDays(today, v.odometerDate);
  const base = `/v/${v.id}`;

  return (
    <div className="page">
      <div className="card vehicle-header">
        <div className="vehicle-thumb big">{v.photo ? <BlobImg blob={v.photo} alt="" /> : <span>{KIND_ICON[v.kind]}</span>}</div>
        <div className="row-main">
          <h1>{v.name}</h1>
          <span className="muted small">
            {[v.make, v.model, v.engine, v.year].filter(Boolean).join(' · ')}
            {v.plate && ` · ${v.plate}`}
          </span>
          <span className="odometer">{fmtKm(v.odometerKm)}</span>
          <span className={`small ${age > 30 ? 'warn' : 'muted'}`}>
            Actualizado {age === 0 ? 'hoy' : `hace ${humanDays(age)}`}
            {kmDay && ` · ~${fmtKm(kmDay * 30)}/mes`}
          </span>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => setKmOpen(true)}>
            Actualizar km
          </button>
          <a className="btn btn-ghost btn-small" href={`#${base}/editar`}>
            Editar
          </a>
        </div>
      </div>

      <nav className="tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <a key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} href={`#${base}${id === 'mantenimiento' ? '' : '/' + id}`}>
            {label}
          </a>
        ))}
      </nav>

      {tab === 'historial' ? (
        <History data={data} vehicle={v} />
      ) : tab === 'documentos' ? (
        <Documents data={data} vehicle={v} openId={openDeadline} />
      ) : (
        <Maintenance data={data} vehicle={v} openId={openTask} onBaseline={() => setBaselineOpen(true)} />
      )}

      {kmOpen && <KmDialog vehicle={v} onClose={() => setKmOpen(false)} />}
      {baselineOpen && (
        <BaselineSheet
          data={data}
          vehicle={v}
          onClose={() => {
            setBaselineOpen(false);
            if (query.get('nuevo')) go(base);
          }}
        />
      )}
    </div>
  );
}

function Maintenance({ data, vehicle, openId, onBaseline }: { data: GarageData; vehicle: Vehicle; openId: string | null; onBaseline: () => void }) {
  const today = todayISO();
  const dues = useMemo(() => vehicleDues(vehicle, data, today), [vehicle, data, today]);
  const inactive = data.tasks.filter((t) => t.vehicleId === vehicle.id && !t.active);
  const [selected, setSelected] = useState<string | null>(openId);
  const [creating, setCreating] = useState(false);
  const unknown = dues.filter((d) => d.status === 'unknown').length;
  const sel: TaskDue | undefined =
    dues.find((d) => d.task.id === selected) ??
    (() => {
      const t = inactive.find((x) => x.id === selected);
      return t ? ({ task: t, status: 'unknown', progress: null } as TaskDue) : undefined;
    })();

  return (
    <>
      {unknown > 0 && (
        <button className="card banner" onClick={onBaseline}>
          <strong>
            {unknown} tarea{unknown > 1 && 's'} sin datos
          </strong>
          <span className="small">Indica cuándo se hizo cada una por última vez para que los avisos funcionen. →</span>
        </button>
      )}
      {dues.length === 0 ? (
        <Empty>Este vehículo no tiene tareas de mantenimiento. Añade la primera.</Empty>
      ) : (
        <ul className="list card">
          {dues.map((d) => (
            <li key={d.task.id}>
              <button className="row" onClick={() => setSelected(d.task.id)}>
                <span className="row-main">
                  <strong>{d.task.name}</strong>
                  <span className="muted small">{describeDue(d)}</span>
                  <Progress value={d.progress} status={d.status} />
                </span>
                <StatusChip status={d.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="actions-row">
        <a className="btn btn-primary" href={`#/v/${vehicle.id}/registro`}>
          + Registrar mantenimiento
        </a>
        <button className="btn btn-ghost" onClick={() => setCreating(true)}>
          + Nueva tarea
        </button>
      </div>
      {inactive.length > 0 && (
        <details className="card pad">
          <summary className="muted">Tareas desactivadas ({inactive.length})</summary>
          <ul className="plain">
            {inactive.map((t) => (
              <li key={t.id}>
                <button className="link" onClick={() => setSelected(t.id)}>
                  {t.name} <span className="muted small">· {CATEGORY_LABEL[t.category]}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="disclaimer">Los intervalos de partida son orientativos. Ajústalos con el libro de mantenimiento de tu vehículo.</p>
      {sel && <TaskSheet due={sel} vehicle={vehicle} onClose={() => setSelected(null)} />}
      {creating && <TaskSheet due={null} vehicle={vehicle} nextSort={dues.length + inactive.length} onClose={() => setCreating(false)} />}
    </>
  );
}

function History({ data, vehicle }: { data: GarageData; vehicle: Vehicle }) {
  const logs = data.logs.filter((l) => l.vehicleId === vehicle.id).sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km);
  const taskName = new Map(data.tasks.map((t) => [t.id, t.name]));
  const year = todayISO().slice(0, 4);
  const total = logs.reduce((s, l) => s + (l.cost ?? 0), 0);
  const thisYear = logs.filter((l) => l.date.startsWith(year)).reduce((s, l) => s + (l.cost ?? 0), 0);

  return (
    <>
      <div className="stats">
        <div className="card stat">
          <span className="muted small">Gastado en {year}</span>
          <strong>{fmtMoney(thisYear)}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">Total registrado</span>
          <strong>{fmtMoney(total)}</strong>
        </div>
      </div>
      <a className="btn btn-primary" href={`#/v/${vehicle.id}/registro`}>
        + Registrar mantenimiento
      </a>
      {logs.length === 0 ? (
        <Empty>Aún no hay nada en el historial.</Empty>
      ) : (
        <ul className="list card">
          {logs.map((l) => (
            <li key={l.id}>
              <a className="row" href={`#/v/${vehicle.id}/registro/${l.id}`}>
                <span className="row-date">
                  <strong>{fmtDate(l.date)}</strong>
                  <span className="muted small">{fmtKm(l.km)}</span>
                </span>
                <span className="row-main">
                  <strong>{l.title}</strong>
                  <span className="muted small">
                    {[l.taskIds.map((id) => taskName.get(id)).filter(Boolean).join(', '), l.diy ? 'Lo hice yo' : l.workshop].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className="row-end">
                  {l.cost != null && <strong>{fmtMoney(l.cost)}</strong>}
                  {l.attachments.length > 0 && <span className="muted small">📎 {l.attachments.length}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Documents({ data, vehicle, openId }: { data: GarageData; vehicle: Vehicle; openId: string | null }) {
  const today = todayISO();
  const items = data.deadlines.filter((d) => d.vehicleId === vehicle.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const [selected, setSelected] = useState<string | null>(openId);
  const [creating, setCreating] = useState(false);
  const sel: Deadline | undefined = items.find((d) => d.id === selected);
  const kinds = new Set(items.map((i) => i.kind));
  const missing = (['itv', 'seguro', 'ivtm'] as const).filter((k) => !kinds.has(k));

  return (
    <>
      {items.length === 0 ? (
        <Empty>Añade la ITV, el seguro y el impuesto de circulación para recibir avisos antes de que venzan.</Empty>
      ) : (
        <ul className="list card">
          {items.map((d) => {
            const { status, days } = deadlineStatus(d, today);
            return (
              <li key={d.id}>
                <button className="row" onClick={() => setSelected(d.id)}>
                  <span className="row-icon">{d.kind === 'itv' ? '🔧' : d.kind === 'seguro' ? '🛡️' : d.kind === 'ivtm' ? '🏛️' : '📄'}</span>
                  <span className="row-main">
                    <strong>{d.title}</strong>
                    <span className="muted small">
                      {fmtDate(d.dueDate)} · {describeDeadline(days)}
                      {d.amount != null && ` · ${fmtMoney(d.amount)}`}
                    </span>
                  </span>
                  <StatusChip status={status} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="actions-row">
        <button className="btn btn-primary" onClick={() => setCreating(true)}>
          + Añadir vencimiento
        </button>
      </div>
      {missing.length > 0 && items.length > 0 && <p className="muted small">Te falta por añadir: {missing.map((m) => ({ itv: 'ITV', seguro: 'seguro', ivtm: 'impuesto de circulación' })[m]).join(', ')}.</p>}
      {sel && <DeadlineSheet deadline={sel} vehicle={vehicle} onClose={() => setSelected(null)} />}
      {creating && <DeadlineSheet deadline={null} vehicle={vehicle} suggestKind={missing[0]} onClose={() => setCreating(false)} />}
    </>
  );
}
