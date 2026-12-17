import { useState } from 'react';
import { buildICS, download, exportBackup, importBackup, logsToCSV, stampedName, type Backup, type CalEvent } from '../lib/io';
import { todayISO } from '../lib/dates';
import { vehicleDues, type GarageData } from '../lib/garage';
import { notificationsSupported, requestNotifications } from '../lib/notify';

export default function Settings({ data }: { data: GarageData }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [perm, setPerm] = useState(notificationsSupported() ? Notification.permission : 'denied');

  const doExport = async () => {
    const backup = await exportBackup();
    download(stampedName('garaje-copia', 'json'), JSON.stringify(backup), 'application/json');
    localStorage.setItem('garaje:lastBackup', todayISO());
    setMsg('Copia descargada. Guárdala en tu nube o envíatela por correo.');
  };

  const doImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (data.vehicles.length && !confirm('Se sustituirán TODOS los datos actuales por los de la copia. ¿Continuar?')) return;
    try {
      await importBackup(JSON.parse(await file.text()) as Backup);
      setMsg('Copia restaurada.');
    } catch (err) {
      setMsg(`No se pudo importar: ${(err as Error).message}`);
    }
  };

  const doCSV = () => download(stampedName('garaje-historial', 'csv'), logsToCSV(data.logs, data.vehicles, data.tasks), 'text/csv;charset=utf-8');

  const doICS = () => {
    const today = todayISO();
    const events: CalEvent[] = [];
    for (const v of data.vehicles) {
      for (const dl of data.deadlines.filter((d) => d.vehicleId === v.id && d.dueDate >= today))
        events.push({ uid: `dl-${dl.id}-${dl.dueDate}`, date: dl.dueDate, title: `${v.name}: ${dl.title}`, description: dl.notes });
      for (const d of vehicleDues(v, data, today)) {
        const date = [d.nextDate, d.predictedDate].filter((x): x is string => !!x).sort()[0];
        if (date && date >= today) events.push({ uid: `t-${d.task.id}-${date}`, date, title: `${v.name}: ${d.task.name}`, description: 'Fecha estimada. Revisa los km en la app.' });
      }
    }
    download('garaje.ics', buildICS(events), 'text/calendar');
    setMsg(`${events.length} eventos exportados. Ábrelo para añadirlos a tu calendario (con aviso 7 días antes).`);
  };

  const enableNotif = async () => setPerm(await requestNotifications());
  const lastBackup = localStorage.getItem('garaje:lastBackup');

  return (
    <div className="page">
      <h1>Ajustes</h1>
      {msg && <div className="card banner static">{msg}</div>}

      <section className="card pad">
        <h2>Copia de seguridad</h2>
        <p className="muted small">
          Ahora mismo los datos viven solo en este dispositivo. Haz una copia de vez en cuando.
          {lastBackup ? ` Última copia: ${lastBackup}.` : ' Aún no has hecho ninguna.'}
        </p>
        <div className="actions-row">
          <button className="btn btn-primary" onClick={doExport} disabled={!data.vehicles.length}>
            Descargar copia (.json)
          </button>
          <label className="btn">
            Restaurar copia
            <input type="file" accept="application/json,.json" onChange={doImport} hidden />
          </label>
        </div>
      </section>

      <section className="card pad">
        <h2>Exportar</h2>
        <div className="actions-row">
          <button className="btn" onClick={doCSV} disabled={!data.logs.length}>
            Historial a Excel (.csv)
          </button>
          <button className="btn" onClick={doICS} disabled={!data.vehicles.length}>
            Vencimientos al calendario (.ics)
          </button>
        </div>
      </section>

      <section className="card pad">
        <h2>Avisos</h2>
        {!notificationsSupported() ? (
          <p className="muted small">Este navegador no admite notificaciones. En iPhone, instala la app en la pantalla de inicio (Compartir → Añadir a pantalla de inicio).</p>
        ) : perm === 'granted' ? (
          <p className="small">✅ Activados. Te avisaremos al abrir la app (una vez al día) si algo vence pronto.</p>
        ) : (
          <>
            <p className="muted small">Recibe un aviso al abrir la app cuando algo esté vencido o a punto. Para avisos con la app cerrada, exporta el calendario.</p>
            <button className="btn" onClick={enableNotif} disabled={perm === 'denied'}>
              {perm === 'denied' ? 'Bloqueados en el navegador' : 'Activar avisos'}
            </button>
          </>
        )}
      </section>

      <section className="card pad">
        <h2>Acerca de</h2>
        <p className="muted small">
          Garaje v0.1 · Los planes de mantenimiento incluidos son orientativos y no sustituyen al libro del fabricante. La fecha de ITV se calcula según el RD
          920/2017 como ayuda; la válida es la de tu tarjeta ITV.
        </p>
        <p className="muted small">Próximamente: cuenta y sincronización entre dispositivos, compartir vehículos, repostajes y estadísticas.</p>
      </section>
    </div>
  );
}
