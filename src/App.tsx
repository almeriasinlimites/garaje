import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo } from 'react';
import { db } from './db';
import { todayISO } from './lib/dates';
import { garageAlerts, type GarageData } from './lib/garage';
import { notifyIfDue } from './lib/notify';
import Home from './pages/Home';
import LogForm from './pages/LogForm';
import Settings from './pages/Settings';
import VehicleForm from './pages/VehicleForm';
import VehicleView from './pages/VehicleView';
import { useRoute } from './router';

const alive = <T extends { deletedAt?: string | null }>(x: T) => !x.deletedAt;

function useGarage(): GarageData | undefined {
  return useLiveQuery(async () => {
    const [vehicles, tasks, logs, deadlines, readings] = await Promise.all([
      db.vehicles.toArray(),
      db.tasks.toArray(),
      db.logs.toArray(),
      db.deadlines.toArray(),
      db.readings.toArray(),
    ]);
    return {
      vehicles: vehicles.filter(alive).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      tasks: tasks.filter(alive),
      logs: logs.filter(alive),
      deadlines: deadlines.filter(alive),
      readings: readings.filter(alive),
    };
  }, []);
}

export default function App() {
  const { path, query } = useRoute();
  const data = useGarage();
  const today = todayISO();
  const alerts = useMemo(() => (data ? garageAlerts(data, today) : []), [data, today]);

  useEffect(() => {
    if (data) notifyIfDue(alerts);
  }, [data, alerts]);

  if (!data) return <div className="loading">Cargando…</div>;

  const [section, id, sub, subId] = path;
  let page;
  if (section === 'nuevo') page = <VehicleForm data={data} />;
  else if (section === 'ajustes') page = <Settings data={data} />;
  else if (section === 'v' && id) {
    const vehicle = data.vehicles.find((v) => v.id === id);
    if (!vehicle) page = <Home data={data} alerts={alerts} />;
    else if (sub === 'editar') page = <VehicleForm data={data} vehicle={vehicle} />;
    else if (sub === 'registro') page = <LogForm data={data} vehicle={vehicle} logId={subId} preselect={query.get('tarea')} />;
    else page = <VehicleView key={`${vehicle.id}-${query.get('tarea')}-${query.get('plazo')}`} data={data} vehicle={vehicle} tab={sub ?? 'mantenimiento'} openTask={query.get('tarea')} openDeadline={query.get('plazo')} />;
  } else page = <Home data={data} alerts={alerts} />;

  return (
    <>
      <header className="topbar">
        <a href="#/" className="brand">
          <img src="./icon.svg" alt="" width={28} height={28} />
          Garaje
        </a>
        <a href="#/ajustes" className="icon-btn" aria-label="Ajustes">
          ⚙︎
        </a>
      </header>
      <main className="container">{page}</main>
    </>
  );
}
