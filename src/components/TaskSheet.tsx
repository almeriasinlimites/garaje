import { useState } from 'react';
import { deleteTask, saveLog, saveTask } from '../data/repo';
import { CATEGORY_LABEL } from '../data/templates';
import { fmtDate, fmtKm, todayISO } from '../lib/dates';
import { describeDue, type TaskDue } from '../lib/due';
import { go } from '../router';
import type { TaskCategory, Vehicle } from '../types';
import { Field, Modal, num, StatusChip } from './ui';

interface Props {
  due: TaskDue | null; // null = nueva tarea
  vehicle: Vehicle;
  nextSort?: number;
  onClose: () => void;
}

export default function TaskSheet({ due, vehicle, nextSort = 0, onClose }: Props) {
  const task = due?.task;
  const [mode, setMode] = useState<'view' | 'edit' | 'baseline'>(task ? 'view' : 'edit');

  if (mode === 'edit') return <TaskEdit due={due} vehicle={vehicle} nextSort={nextSort} onClose={onClose} onBack={task ? () => setMode('view') : onClose} />;
  if (mode === 'baseline' && due) return <BaselineEdit due={due} vehicle={vehicle} onDone={() => setMode('view')} onClose={onClose} />;
  if (!task || !due) return null;

  const doneToday = async () => {
    const id = await saveLog({
      vehicleId: vehicle.id,
      date: todayISO(),
      km: vehicle.odometerKm,
      taskIds: [task.id],
      title: task.name,
      cost: null,
      workshop: '',
      diy: false,
      parts: '',
      notes: '',
      attachments: [],
    });
    onClose();
    go(`/v/${vehicle.id}/registro/${id}?recien=1`);
  };

  return (
    <Modal title={task.name} onClose={onClose}>
      <div className="task-summary">
        <StatusChip status={due.status} />
        <span className="muted small">{CATEGORY_LABEL[task.category]}</span>
      </div>
      <p>{describeDue(due)}</p>
      <dl className="facts">
        <dt>Intervalo</dt>
        <dd>{[task.intervalKm && `cada ${fmtKm(task.intervalKm)}`, task.intervalMonths && `cada ${task.intervalMonths} meses`].filter(Boolean).join(' o ') || 'Sin intervalo'}</dd>
        <dt>Última vez</dt>
        <dd>
          {due.lastDate || due.lastKm != null ? [due.lastDate && fmtDate(due.lastDate), due.lastKm != null && fmtKm(due.lastKm)].filter(Boolean).join(' · ') : '—'}
          {due.lastLogId && (
            <>
              {' '}
              <a href={`#/v/${vehicle.id}/registro/${due.lastLogId}`} onClick={onClose}>
                ver
              </a>
            </>
          )}
        </dd>
        {(due.nextKm != null || due.nextDate) && (
          <>
            <dt>Próxima</dt>
            <dd>{[due.nextDate && `antes del ${fmtDate(due.nextDate)}`, due.nextKm != null && `a los ${fmtKm(due.nextKm)}`].filter(Boolean).join(' o ')}</dd>
          </>
        )}
      </dl>
      {task.notes && <p className="note">{task.notes}</p>}
      <div className="form">
        <button className="btn btn-primary btn-lg" onClick={doneToday}>
          ✓ Hecho hoy ({fmtKm(vehicle.odometerKm)})
        </button>
        <a className="btn" href={`#/v/${vehicle.id}/registro?tarea=${task.id}`} onClick={onClose}>
          Registrar con fecha, coste y taller
        </a>
        <button className="btn btn-ghost" onClick={() => setMode('baseline')}>
          Indicar la última vez (sin registro)
        </button>
        <button className="btn btn-ghost" onClick={() => setMode('edit')}>
          Editar intervalos
        </button>
      </div>
    </Modal>
  );
}

function TaskEdit({ due, vehicle, nextSort, onClose, onBack }: { due: TaskDue | null; vehicle: Vehicle; nextSort: number; onClose: () => void; onBack: () => void }) {
  const t = due?.task;
  const [name, setName] = useState(t?.name ?? '');
  const [category, setCategory] = useState<TaskCategory>(t?.category ?? 'otros');
  const [km, setKm] = useState(t?.intervalKm != null ? String(t.intervalKm) : '');
  const [months, setMonths] = useState(t?.intervalMonths != null ? String(t.intervalMonths) : '');
  const [notes, setNotes] = useState(t?.notes ?? '');
  const [active, setActive] = useState(t?.active ?? true);
  const valid = name.trim() && (num(km) || num(months));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    await saveTask(
      {
        vehicleId: vehicle.id,
        name: name.trim(),
        category,
        intervalKm: num(km),
        intervalMonths: num(months),
        baselineKm: t?.baselineKm ?? null,
        baselineDate: t?.baselineDate ?? null,
        notes,
        active,
        sort: t?.sort ?? nextSort,
      },
      t?.id,
    );
    t ? onBack() : onClose();
  };

  const remove = async () => {
    if (t && confirm(`¿Borrar la tarea "${t.name}"? El historial se conserva.`)) {
      await deleteTask(t.id);
      onClose();
    }
  };

  return (
    <Modal title={t ? 'Editar tarea' : 'Nueva tarea'} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <Field label="Nombre">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Cambio de aceite" autoFocus={!t} />
        </Field>
        <Field label="Categoría">
          <select value={category} onChange={(e) => setCategory(e.target.value as TaskCategory)}>
            {Object.entries(CATEGORY_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid2">
          <Field label="Cada (km)">
            <input type="number" inputMode="numeric" min={0} value={km} onChange={(e) => setKm(e.target.value)} placeholder="—" />
          </Field>
          <Field label="Cada (meses)">
            <input type="number" inputMode="numeric" min={0} value={months} onChange={(e) => setMonths(e.target.value)} placeholder="—" />
          </Field>
        </div>
        <p className="muted small">Lo que llegue antes. Deja uno vacío si solo cuenta el otro.</p>
        <Field label="Notas">
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tipo de aceite, referencia del filtro…" />
        </Field>
        <label className="check">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Activa (recibir avisos)
        </label>
        <button className="btn btn-primary btn-lg" disabled={!valid}>
          Guardar
        </button>
        {t && (
          <button type="button" className="btn btn-danger" onClick={remove}>
            Borrar tarea
          </button>
        )}
      </form>
    </Modal>
  );
}

function BaselineEdit({ due, vehicle, onDone, onClose }: { due: TaskDue; vehicle: Vehicle; onDone: () => void; onClose: () => void }) {
  const t = due.task;
  const [km, setKm] = useState(t.baselineKm != null ? String(t.baselineKm) : '');
  const [date, setDate] = useState(t.baselineDate ?? '');
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveTask({ ...t, baselineKm: num(km), baselineDate: date || null }, t.id);
    onDone();
  };
  return (
    <Modal title={t.name} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <p className="muted">¿Cuándo se hizo por última vez? Con un dato aproximado basta: el que sepas (km, fecha o los dos).</p>
        <div className="grid2">
          <Field label="A los km">
            <input type="number" inputMode="numeric" min={0} max={vehicle.odometerKm} value={km} onChange={(e) => setKm(e.target.value)} />
          </Field>
          <Field label="Fecha">
            <input type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <button className="btn btn-primary btn-lg">Guardar</button>
      </form>
    </Modal>
  );
}
