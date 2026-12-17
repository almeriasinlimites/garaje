-- Esquema propuesto para la v0.2 (cuentas + sincronización). NO aplicado todavía.
-- Refleja src/types.ts. Las fotos van a Storage; aquí solo se guardan las rutas.

create table vehicles (
  id uuid primary key,
  owner_id uuid not null references auth.users on delete cascade default auth.uid(),
  kind text not null check (kind in ('car','motorcycle','scooter')),
  name text not null, make text, model text, engine text, year int, plate text, vin text,
  itv_category text not null default 'M1',
  registration_date date,
  odometer_km int not null default 0, odometer_date date not null default current_date,
  photo_path text, notes text, preset_id text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

-- Compartir vehículos (familia): el dueño siempre tiene acceso; los miembros, según su rol
create table vehicle_members (
  vehicle_id uuid references vehicles on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role text not null default 'editor' check (role in ('editor','viewer')),
  primary key (vehicle_id, user_id)
);

create table maintenance_tasks (
  id uuid primary key, vehicle_id uuid not null references vehicles on delete cascade,
  name text not null, category text not null,
  interval_km int, interval_months int, baseline_km int, baseline_date date,
  notes text, active boolean not null default true, sort int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table service_logs (
  id uuid primary key, vehicle_id uuid not null references vehicles on delete cascade,
  date date not null, km int not null, task_ids uuid[] not null default '{}',
  title text not null, cost numeric(10,2), workshop text, diy boolean not null default false,
  parts text, notes text, attachment_paths text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table deadlines (
  id uuid primary key, vehicle_id uuid not null references vehicles on delete cascade,
  kind text not null, title text not null, due_date date not null,
  amount numeric(10,2), recurrence_months int, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table odometer_readings (
  id uuid primary key, vehicle_id uuid not null references vehicles on delete cascade,
  date date not null, km int not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

-- Acceso: dueño o miembro del vehículo
create function can_access(v uuid) returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from vehicles where id = v and owner_id = auth.uid())
      or exists (select 1 from vehicle_members where vehicle_id = v and user_id = auth.uid());
$$;

alter table vehicles enable row level security;
alter table vehicle_members enable row level security;
alter table maintenance_tasks enable row level security;
alter table service_logs enable row level security;
alter table deadlines enable row level security;
alter table odometer_readings enable row level security;

create policy "vehículos accesibles" on vehicles for select using (can_access(id));
create policy "crear mis vehículos" on vehicles for insert with check (owner_id = auth.uid());
create policy "editar vehículos accesibles" on vehicles for update using (can_access(id));
create policy "borrar mis vehículos" on vehicles for delete using (owner_id = auth.uid());
create policy "ver miembros" on vehicle_members for select using (can_access(vehicle_id));
create policy "dueño gestiona miembros" on vehicle_members for all
  using (exists (select 1 from vehicles where id = vehicle_id and owner_id = auth.uid()));

create policy "tareas" on maintenance_tasks for all using (can_access(vehicle_id)) with check (can_access(vehicle_id));
create policy "registros" on service_logs for all using (can_access(vehicle_id)) with check (can_access(vehicle_id));
create policy "plazos" on deadlines for all using (can_access(vehicle_id)) with check (can_access(vehicle_id));
create policy "lecturas" on odometer_readings for all using (can_access(vehicle_id)) with check (can_access(vehicle_id));

create index on maintenance_tasks (vehicle_id, updated_at);
create index on service_logs (vehicle_id, updated_at);
create index on deadlines (vehicle_id, updated_at);
create index on odometer_readings (vehicle_id, updated_at);
