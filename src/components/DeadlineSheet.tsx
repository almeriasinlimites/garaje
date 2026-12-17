import { useState } from 'react';
import { deleteDeadline, nextDueAfterRenewal, renewDeadline, saveDeadline } from '../data/repo';
import { fmtDate, fmtMoney, todayISO } from '../lib/dates';
import { nextItvDate } from '../lib/itv';
import type { Deadline, DeadlineKind, Vehicle } from '../types';
import { Field, Modal, num } from './ui';

const KIND: Record<DeadlineKind, { label: string; recurrence: number | null }> = {
  itv: { label: 'ITV', recurrence: null },
  seguro: { label: 'Seguro', recurrence: 12 },
  ivtm: { label: 'Impuesto de circulación (IVTM)', recurrence: 12 },
  garantia: { label: 'Fin de garantía', recurrence: null },
  otro: { label: 'Otro', recurrence: null },
};

interface Props {
  deadline: Deadline | null;
  vehicle: Vehicle;
  suggestKind?: DeadlineKind;
  onClose: () => void;
}

export default function DeadlineSheet({ deadline: d, vehicle, suggestKind, onClose }: Props) {
  const [mode, setMode] = useState<'view' | 'edit' | 'renew'>(d ? 'view' : 'edit');
  const [kind, setKind] = useState<DeadlineKind>(d?.kind ?? suggestKind ?? 'seguro');
  const [title, setTitle] = useState(d?.title ?? KIND[kind].label);
  const [dueDate, setDueDate] = useState(d?.dueDate ?? '');
  const [amount, setAmount] = useState(d?.amount != null ? String(d.amount) : '');
  const [recurrence, setRecurrence] = useState(d ? (d.recurrenceMonths != null ? String(d.recurrenceMonths) : '') : String(KIND[kind].recurrence ?? ''));
  const [notes, setNotes] = useState(d?.notes ?? '');
  const [paid, setPaid] = useState(d?.amount != null ? String(d.amount) : '');
  const [nextDue, setNextDue] = useState(d ? (nextDueAfterRenewal(d, vehicle) ?? '') : '');

  const changeKind = (k: DeadlineKind) => {
    if (title === KIND[kind].label || !title) setTitle(KIND[k].label);
    setRecurrence(String(KIND[k].recurrence ?? ''));
    setKind(k);
  };

  const suggestItv = vehicle.registrationDate ? nextItvDate(vehicle.registrationDate, vehicle.itvCategory, null) : null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dueDate || !title.trim()) return;
    await saveDeadline({ vehicleId: vehicle.id, kind, title: title.trim(), dueDate, amount: num(amount), recurrenceMonths: num(recurrence), notes }, d?.id);
    onClose();
  };

  if (d && mode === 'view')
    return (
      <Modal title={d.title} onClose={onClose}>
        <dl className="facts">
          <dt>Vence</dt>
          <dd>{fmtDate(d.dueDate)}</dd>
          {d.amount != null && (
            <>
              <dt>Importe</dt>
              <dd>{fmtMoney(d.amount)}</dd>
            </>
          )}
          <dt>Se repite</dt>
          <dd>{d.recurrenceMonths ? `cada ${d.recurrenceMonths} meses` : d.kind === 'itv' ? 'según la antigüedad del vehículo' : 'no'}</dd>
        </dl>
        {d.notes && <p className="note">{d.notes}</p>}
        <div className="form">
          <button className="btn btn-primary btn-lg" onClick={() => setMode('renew')}>
            ✓ Renovado / pagado
          </button>
          <button className="btn btn-ghost" onClick={() => setMode('edit')}>
            Editar
          </button>
        </div>
      </Modal>
    );

  if (d && mode === 'renew')
    return (
      <Modal title={`Renovar: ${d.title}`} onClose={onClose}>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            await renewDeadline(d, vehicle, num(paid), nextDue || null);
            onClose();
          }}
        >
          <p className="muted small">Se apunta en el historial con el importe y la fecha de hoy.</p>
          <Field label="Importe pagado (€)">
            <input type="text" inputMode="decimal" pattern="[0-9]*[.,]?[0-9]*" value={paid} onChange={(e) => setPaid(e.target.value)} />
          </Field>
          <Field label="Próximo vencimiento" hint={d.kind === 'itv' ? 'Comprueba la fecha en la pegatina o la tarjeta ITV.' : 'Déjalo vacío si no se repite.'}>
            <input type="date" value={nextDue} min={todayISO()} onChange={(e) => setNextDue(e.target.value)} />
          </Field>
          <button className="btn btn-primary btn-lg">Guardar</button>
        </form>
      </Modal>
    );

  return (
    <Modal title={d ? 'Editar vencimiento' : 'Nuevo vencimiento'} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <Field label="Tipo">
          <select value={kind} onChange={(e) => changeKind(e.target.value as DeadlineKind)}>
            {Object.entries(KIND).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nombre">
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Fecha de vencimiento">
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
        </Field>
        {kind === 'itv' && suggestItv && !dueDate && (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setDueDate(suggestItv)}>
            Usar fecha sugerida: {fmtDate(suggestItv)}
          </button>
        )}
        <div className="grid2">
          <Field label="Importe (€)">
            <input type="text" inputMode="decimal" pattern="[0-9]*[.,]?[0-9]*" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field label="Se repite cada (meses)" hint={kind === 'itv' ? 'Vacío: según antigüedad' : undefined}>
            <input type="number" inputMode="numeric" min={0} value={recurrence} onChange={(e) => setRecurrence(e.target.value)} />
          </Field>
        </div>
        <Field label="Notas" hint="Compañía, nº de póliza, teléfono de asistencia…">
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <button className="btn btn-primary btn-lg" disabled={!dueDate || !title.trim()}>
          Guardar
        </button>
        {d && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={async () => {
              if (confirm(`¿Borrar "${d.title}"?`)) {
                await deleteDeadline(d.id);
                onClose();
              }
            }}
          >
            Borrar
          </button>
        )}
      </form>
    </Modal>
  );
}
