import { useState } from 'react';
import { saveTask } from '../data/repo';
import { todayISO } from '../lib/dates';
import type { GarageData } from '../lib/garage';
import { lastDone } from '../lib/due';
import type { Vehicle } from '../types';
import { Modal, num } from './ui';

/** "Poner al día": indicar de golpe cuándo se hizo cada tarea por última vez. */
export default function BaselineSheet({ data, vehicle, onClose }: { data: GarageData; vehicle: Vehicle; onClose: () => void }) {
  const logs = data.logs.filter((l) => l.vehicleId === vehicle.id);
  const tasks = data.tasks
    .filter((t) => t.vehicleId === vehicle.id && t.active && !lastDone(t, logs))
    .sort((a, b) => a.sort - b.sort);
  const [values, setValues] = useState<Record<string, { km: string; date: string }>>({});
  const set = (id: string, k: 'km' | 'date', v: string) => setValues((s) => ({ ...s, [id]: { ...{ km: '', date: '' }, ...s[id], [k]: v } }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const t of tasks) {
      const v = values[t.id];
      if (!v || (!v.km && !v.date)) continue;
      await saveTask({ ...t, baselineKm: num(v.km), baselineDate: v.date || null }, t.id);
    }
    onClose();
  };

  return (
    <Modal title="Poner al día" onClose={onClose}>
      <form className="form" onSubmit={save}>
        <p className="muted">
          Indica, para lo que sepas, cuándo se hizo por última vez (km, fecha o ambos). Lo que dejes vacío seguirá como "sin datos". Puedes hacerlo luego desde cada
          tarea.
        </p>
        {tasks.length === 0 && <p>Todas las tareas tienen ya un dato de partida. 👍</p>}
        {tasks.map((t) => (
          <fieldset key={t.id} className="baseline-row">
            <legend>{t.name}</legend>
            <input
              type="number"
              inputMode="numeric"
              placeholder="km"
              aria-label={`${t.name}: km`}
              min={0}
              max={vehicle.odometerKm}
              value={values[t.id]?.km ?? ''}
              onChange={(e) => set(t.id, 'km', e.target.value)}
            />
            <input type="date" aria-label={`${t.name}: fecha`} max={todayISO()} value={values[t.id]?.date ?? ''} onChange={(e) => set(t.id, 'date', e.target.value)} />
          </fieldset>
        ))}
        <button className="btn btn-primary btn-lg">Guardar</button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Más tarde
        </button>
      </form>
    </Modal>
  );
}
