import { useState } from 'react';
import { BlobImg, Field, num } from '../components/ui';
import { deleteLog, saveLog } from '../data/repo';
import { fmtKm, todayISO } from '../lib/dates';
import type { GarageData } from '../lib/garage';
import { resizeImage } from '../lib/image';
import { back, go, useRoute } from '../router';
import type { Vehicle } from '../types';

interface Props {
  data: GarageData;
  vehicle: Vehicle;
  logId?: string;
  preselect: string | null;
}

export default function LogForm({ data, vehicle, logId, preselect }: Props) {
  const { query } = useRoute();
  const existing = logId ? data.logs.find((l) => l.id === logId) : undefined;
  const tasks = data.tasks.filter((t) => t.vehicleId === vehicle.id && (t.active || existing?.taskIds.includes(t.id))).sort((a, b) => a.sort - b.sort);
  const [taskIds, setTaskIds] = useState<string[]>(existing?.taskIds ?? (preselect ? [preselect] : []));
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [km, setKm] = useState(String(existing?.km ?? vehicle.odometerKm));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [cost, setCost] = useState(existing?.cost != null ? String(existing.cost) : '');
  const [diy, setDiy] = useState(existing?.diy ?? false);
  const [workshop, setWorkshop] = useState(existing?.workshop ?? '');
  const [parts, setParts] = useState(existing?.parts ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [attachments, setAttachments] = useState<Blob[]>(existing?.attachments ?? []);
  const [busy, setBusy] = useState(false);

  const workshops = [...new Set(data.logs.map((l) => l.workshop).filter((w): w is string => !!w))];
  const autoTitle = tasks
    .filter((t) => taskIds.includes(t.id))
    .map((t) => t.name)
    .join(' + ');
  const kmNum = num(km);
  const valid = kmNum != null && kmNum >= 0 && date && (title.trim() || autoTitle);

  const toggle = (id: string) => setTaskIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const addFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    const blobs = await Promise.all(files.map((f) => resizeImage(f)));
    setAttachments((s) => [...s, ...blobs]);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    await saveLog(
      {
        vehicleId: vehicle.id,
        date,
        km: kmNum!,
        taskIds,
        title: title.trim() || autoTitle,
        cost: num(cost),
        diy,
        workshop: diy ? '' : workshop.trim(),
        parts,
        notes,
        attachments,
      },
      existing?.id,
    );
    go(`/v/${vehicle.id}/historial`);
  };

  const remove = async () => {
    if (existing && confirm('¿Borrar este registro?')) {
      await deleteLog(existing.id);
      back(`#/v/${vehicle.id}/historial`);
    }
  };

  return (
    <form className="form page" onSubmit={save}>
      <h1>{existing ? 'Registro de mantenimiento' : 'Registrar mantenimiento'}</h1>
      <p className="muted">{vehicle.name}</p>
      {query.get('recien') && <div className="card banner static">✓ Guardado. Si quieres, añade coste, taller o fotos del ticket.</div>}

      <div className="grid2">
        <Field label="Fecha">
          <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label="Km" hint={kmNum != null && kmNum > vehicle.odometerKm ? 'Se actualizarán los km del vehículo' : `Actual: ${fmtKm(vehicle.odometerKm)}`}>
          <input type="number" inputMode="numeric" min={0} value={km} onChange={(e) => setKm(e.target.value)} required />
        </Field>
      </div>

      {tasks.length > 0 && (
        <fieldset className="task-picker">
          <legend>¿Qué se hizo?</legend>
          {tasks.map((t) => (
            <label key={t.id} className={`pill ${taskIds.includes(t.id) ? 'on' : ''}`}>
              <input type="checkbox" checked={taskIds.includes(t.id)} onChange={() => toggle(t.id)} />
              {t.name}
            </label>
          ))}
        </fieldset>
      )}

      <Field label="Descripción" hint={autoTitle && !title ? `Si lo dejas vacío: "${autoTitle}"` : undefined}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={autoTitle || 'Revisión de los 30.000 km'} />
      </Field>
      <div className="grid2">
        <Field label="Coste (€)">
          <input type="text" inputMode="decimal" pattern="[0-9]*[.,]?[0-9]*" value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
        <label className="check align-end">
          <input type="checkbox" checked={diy} onChange={(e) => setDiy(e.target.checked)} /> Lo hice yo
        </label>
      </div>
      {!diy && (
        <Field label="Taller">
          <input value={workshop} onChange={(e) => setWorkshop(e.target.value)} list="workshops" />
          <datalist id="workshops">
            {workshops.map((w) => (
              <option key={w} value={w} />
            ))}
          </datalist>
        </Field>
      )}
      <Field label="Piezas y referencias" hint="Ej.: Aceite Total Quartz 0W-30 4,25 l · Filtro Purflux L358">
        <textarea rows={2} value={parts} onChange={(e) => setParts(e.target.value)} />
      </Field>
      <Field label="Notas">
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      <div className="attachments">
        {attachments.map((b, i) => (
          <div key={i} className="thumb">
            <BlobImg blob={b} alt={`Adjunto ${i + 1}`} />
            <button type="button" className="icon-btn" aria-label="Quitar" onClick={() => setAttachments((s) => s.filter((_, j) => j !== i))}>
              ✕
            </button>
          </div>
        ))}
        <label className="thumb add">
          📎 Foto / ticket
          <input type="file" accept="image/*" multiple onChange={addFiles} hidden />
        </label>
      </div>

      <div className="actions">
        <button className="btn btn-primary btn-lg" disabled={!valid || busy}>
          Guardar
        </button>
        {existing && (
          <button type="button" className="btn btn-danger" onClick={remove}>
            Borrar registro
          </button>
        )}
      </div>
    </form>
  );
}
