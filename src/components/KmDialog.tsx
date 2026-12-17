import { useState } from 'react';
import { recordOdometer } from '../data/repo';
import { fmtKm, todayISO } from '../lib/dates';
import type { Vehicle } from '../types';
import { Field, Modal, num } from './ui';

export default function KmDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const [km, setKm] = useState(String(vehicle.odometerKm));
  const [date, setDate] = useState(todayISO());
  const value = num(km);
  const tooLow = value != null && value < vehicle.odometerKm && date >= vehicle.odometerDate;
  const valid = value != null && value >= 0 && !tooLow;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    await recordOdometer(vehicle.id, value!, date);
    onClose();
  };

  return (
    <Modal title={`Km de ${vehicle.name}`} onClose={onClose}>
      <form onSubmit={save} className="form">
        <Field label="Kilómetros del cuentakilómetros" hint={`Último dato: ${fmtKm(vehicle.odometerKm)}`}>
          <input type="number" inputMode="numeric" min={0} value={km} onChange={(e) => setKm(e.target.value)} autoFocus onFocus={(e) => e.target.select()} />
        </Field>
        <Field label="Fecha">
          <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {tooLow && <p className="error">Es menos que el último dato. Si te equivocaste antes, corrígelo editando el vehículo.</p>}
        <button className="btn btn-primary btn-lg" disabled={!valid}>
          Guardar
        </button>
      </form>
    </Modal>
  );
}
