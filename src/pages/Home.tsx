import { useState } from 'react';
import KmDialog from '../components/KmDialog';
import { BlobImg, StatusChip } from '../components/ui';
import { KIND_ICON } from '../data/templates';
import { diffDays, fmtKm, humanDays, todayISO } from '../lib/dates';
import type { Alert, GarageData } from '../lib/garage';
import type { Vehicle } from '../types';

export default function Home({ data, alerts }: { data: GarageData; alerts: Alert[] }) {
  const [kmFor, setKmFor] = useState<Vehicle | null>(null);
  const today = todayISO();

  if (!data.vehicles.length)
    return (
      <div className="welcome">
        <h1>Tu garaje, al día</h1>
        <p>
          Apunta el mantenimiento de tu coche y tus motos, y te avisamos de lo que toca por kilómetros o por fecha: lo que llegue antes. También de la ITV, el seguro
          y el impuesto de circulación.
        </p>
        <p className="muted">Los datos se guardan solo en este dispositivo. Haz copias desde Ajustes.</p>
        <a className="btn btn-primary btn-lg" href="#/nuevo">
          Añadir mi primer vehículo
        </a>
        <a className="btn btn-ghost" href="#/ajustes">
          Restaurar una copia
        </a>
      </div>
    );

  return (
    <>
      <section>
        <h2 className="section-title">Pendiente</h2>
        {alerts.length === 0 ? (
          <div className="card all-good">✅ Todo al día. Mantén los km actualizados para que los avisos sean fiables.</div>
        ) : (
          <ul className="list card">
            {alerts.slice(0, 8).map((a) => (
              <li key={a.kind + a.refId}>
                <a className="row" href={a.kind === 'task' ? `#/v/${a.vehicle.id}?tarea=${a.refId}` : `#/v/${a.vehicle.id}/documentos?plazo=${a.refId}`}>
                  <span className="row-icon">{a.kind === 'task' ? KIND_ICON[a.vehicle.kind] : '📄'}</span>
                  <span className="row-main">
                    <strong>{a.title}</strong>
                    <span className="muted small">
                      {a.vehicle.name} · {a.detail}
                    </span>
                  </span>
                  <StatusChip status={a.status} />
                </a>
              </li>
            ))}
            {alerts.length > 8 && <li className="muted small pad">y {alerts.length - 8} más…</li>}
          </ul>
        )}
      </section>

      <section>
        <h2 className="section-title">Vehículos</h2>
        <div className="vehicle-grid">
          {data.vehicles.map((v) => {
            const mine = alerts.filter((a) => a.vehicle.id === v.id);
            const overdue = mine.filter((a) => a.status === 'overdue').length;
            const soon = mine.filter((a) => a.status === 'soon').length;
            const age = diffDays(today, v.odometerDate);
            return (
              <div className="card vehicle-card" key={v.id}>
                <a href={`#/v/${v.id}`} className="vehicle-link">
                  <div className="vehicle-thumb">{v.photo ? <BlobImg blob={v.photo} alt="" /> : <span>{KIND_ICON[v.kind]}</span>}</div>
                  <div className="row-main">
                    <strong>{v.name}</strong>
                    <span className="muted small">
                      {[v.make, v.model, v.year].filter(Boolean).join(' ')} {v.plate && `· ${v.plate}`}
                    </span>
                    <span className="small">
                      {fmtKm(v.odometerKm)} <span className={age > 30 ? 'warn' : 'muted'}>· {age === 0 ? 'hoy' : `hace ${humanDays(age)}`}</span>
                    </span>
                    <span className="chips">
                      {overdue > 0 && <span className="chip chip-overdue">{overdue} vencido{overdue > 1 && 's'}</span>}
                      {soon > 0 && <span className="chip chip-soon">{soon} pronto</span>}
                      {!overdue && !soon && <span className="chip chip-ok">Al día</span>}
                    </span>
                  </div>
                </a>
                <button className="btn btn-small" onClick={() => setKmFor(v)}>
                  Actualizar km
                </button>
              </div>
            );
          })}
        </div>
        <a className="btn btn-ghost add-vehicle" href="#/nuevo">
          + Añadir vehículo
        </a>
      </section>
      {kmFor && <KmDialog vehicle={kmFor} onClose={() => setKmFor(null)} />}
    </>
  );
}
