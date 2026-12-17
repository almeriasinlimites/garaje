import { useState } from 'react';
import { BlobImg, Field, num } from '../components/ui';
import { createVehicle, deleteVehicle, updateVehicle } from '../data/repo';
import { KIND_LABEL, PRESETS, TEMPLATES } from '../data/templates';
import { todayISO } from '../lib/dates';
import type { GarageData } from '../lib/garage';
import { resizeImage } from '../lib/image';
import { ITV_LABELS } from '../lib/itv';
import { back, go } from '../router';
import type { ItvCategory, Vehicle, VehicleKind } from '../types';

export default function VehicleForm({ vehicle }: { data: GarageData; vehicle?: Vehicle }) {
  const editing = !!vehicle;
  const [presetId, setPresetId] = useState('');
  const [templateId, setTemplateId] = useState<string>('');
  const [f, setF] = useState({
    name: vehicle?.name ?? '',
    kind: (vehicle?.kind ?? 'car') as VehicleKind,
    make: vehicle?.make ?? '',
    model: vehicle?.model ?? '',
    engine: vehicle?.engine ?? '',
    year: vehicle?.year != null ? String(vehicle.year) : '',
    plate: vehicle?.plate ?? '',
    vin: vehicle?.vin ?? '',
    itvCategory: (vehicle?.itvCategory ?? 'M1') as ItvCategory,
    registrationDate: vehicle?.registrationDate ?? '',
    odometerKm: vehicle ? String(vehicle.odometerKm) : '',
    notes: vehicle?.notes ?? '',
  });
  const [photo, setPhoto] = useState<Blob | null>(vehicle?.photo ?? null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  const applyPreset = (id: string) => {
    setPresetId(id);
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setTemplateId(p.templateId);
    setF((s) => ({
      ...s,
      kind: p.kind,
      make: p.make || s.make,
      model: p.model || s.model,
      engine: p.engine ?? s.engine,
      itvCategory: p.itvCategory,
      name: s.name || p.model,
    }));
  };

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setPhoto(await resizeImage(file, 900));
  };

  const km = num(f.odometerKm);
  const valid = f.name.trim() && km != null && km >= 0;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    const payload = {
      kind: f.kind,
      name: f.name.trim(),
      make: f.make.trim(),
      model: f.model.trim(),
      engine: f.engine.trim(),
      year: num(f.year),
      plate: f.plate.trim().toUpperCase(),
      vin: f.vin.trim().toUpperCase(),
      itvCategory: f.itvCategory,
      registrationDate: f.registrationDate || null,
      notes: f.notes,
      photo,
    };
    if (editing) {
      const kmChanged = km !== vehicle.odometerKm;
      await updateVehicle(vehicle.id, { ...payload, ...(kmChanged ? { odometerKm: km!, odometerDate: todayISO() } : {}) });
      back(`#/v/${vehicle.id}`);
    } else {
      const id = await createVehicle({ ...payload, odometerKm: km!, odometerDate: todayISO(), presetId: presetId || null }, templateId || null);
      go(`/v/${id}?nuevo=1`);
    }
  };

  const remove = async () => {
    if (!vehicle || !confirm(`¿Borrar ${vehicle.name} y todo su historial? No se puede deshacer.`)) return;
    await deleteVehicle(vehicle.id);
    go('/');
  };

  return (
    <form className="form page" onSubmit={save}>
      <h1>{editing ? `Editar ${vehicle.name}` : 'Nuevo vehículo'}</h1>

      {!editing && (
        <div className="card pad">
          <Field label="Modelo predefinido" hint="Carga un plan de mantenimiento de partida. Podrás ajustar cada intervalo.">
            <select value={presetId} onChange={(e) => applyPreset(e.target.value)}>
              <option value="">— Elige uno —</option>
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Plan de mantenimiento">
            <select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              <option value="">Vacío (lo creo yo)</option>
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} · {t.items.length} tareas
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}

      <div className="photo-picker">
        <label className="vehicle-thumb big">
          {photo ? <BlobImg blob={photo} alt="Foto del vehículo" /> : <span>📷</span>}
          <input type="file" accept="image/*" onChange={onPhoto} hidden />
        </label>
        {photo && (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setPhoto(null)}>
            Quitar foto
          </button>
        )}
      </div>

      <Field label="Nombre o apodo *">
        <input value={f.name} onChange={set('name')} placeholder="La Berlingo" required />
      </Field>
      <div className="grid2">
        <Field label="Tipo">
          <select value={f.kind} onChange={set('kind')}>
            {Object.entries(KIND_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Año">
          <input type="number" inputMode="numeric" value={f.year} onChange={set('year')} placeholder="2020" />
        </Field>
        <Field label="Marca">
          <input value={f.make} onChange={set('make')} />
        </Field>
        <Field label="Modelo">
          <input value={f.model} onChange={set('model')} />
        </Field>
        <Field label="Motor">
          <input value={f.engine} onChange={set('engine')} />
        </Field>
        <Field label="Matrícula">
          <input value={f.plate} onChange={set('plate')} autoCapitalize="characters" />
        </Field>
      </div>
      <Field label="Kilómetros actuales *">
        <input type="number" inputMode="numeric" min={0} value={f.odometerKm} onChange={set('odometerKm')} required />
      </Field>
      <div className="grid2">
        <Field label="1.ª matriculación" hint="Para calcular la ITV">
          <input type="date" value={f.registrationDate} onChange={set('registrationDate')} />
        </Field>
        <Field label="Categoría ITV">
          <select value={f.itvCategory} onChange={set('itvCategory')}>
            {Object.entries(ITV_LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Nº de bastidor (VIN)">
        <input value={f.vin} onChange={set('vin')} autoCapitalize="characters" />
      </Field>
      <Field label="Notas" hint="Medidas de neumáticos, tipo de aceite, referencias de filtros…">
        <textarea rows={3} value={f.notes} onChange={set('notes')} />
      </Field>

      <div className="actions">
        <button className="btn btn-primary btn-lg" disabled={!valid || busy}>
          {editing ? 'Guardar cambios' : 'Crear vehículo'}
        </button>
        {editing && (
          <button type="button" className="btn btn-danger" onClick={remove}>
            Borrar vehículo
          </button>
        )}
      </div>
    </form>
  );
}
