// Todas las entidades llevan id uuid + marcas de tiempo + borrado lógico,
// para poder sincronizarlas más adelante con Supabase sin migrar datos.
export interface Synced {
  id: string;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
  deletedAt?: string | null;
}

export type VehicleKind = 'car' | 'motorcycle' | 'scooter';

/** Categoría a efectos de ITV en España (RD 920/2017). */
export type ItvCategory = 'M1' | 'N1' | 'L' | 'L1';

export type TaskCategory =
  | 'motor'
  | 'transmision'
  | 'frenos'
  | 'neumaticos'
  | 'filtros'
  | 'liquidos'
  | 'electrico'
  | 'chasis'
  | 'otros';

export interface Vehicle extends Synced {
  kind: VehicleKind;
  name: string; // apodo visible ("La Berlingo")
  make: string;
  model: string;
  engine?: string;
  year: number | null;
  plate?: string;
  vin?: string;
  itvCategory: ItvCategory;
  registrationDate: string | null; // YYYY-MM-DD, fecha de primera matriculación
  odometerKm: number;
  odometerDate: string; // YYYY-MM-DD
  photo?: Blob | null;
  notes?: string;
  presetId?: string | null;
}

export interface MaintenanceTask extends Synced {
  vehicleId: string;
  name: string;
  category: TaskCategory;
  intervalKm: number | null;
  intervalMonths: number | null;
  /** "Última vez" introducida a mano cuando no hay registro en el historial. */
  baselineKm: number | null;
  baselineDate: string | null;
  notes?: string;
  active: boolean;
  sort: number;
}

export interface ServiceLog extends Synced {
  vehicleId: string;
  date: string; // YYYY-MM-DD
  km: number;
  taskIds: string[];
  title: string;
  cost: number | null;
  workshop?: string;
  diy: boolean;
  parts?: string;
  notes?: string;
  attachments: Blob[];
}

export type DeadlineKind = 'itv' | 'seguro' | 'ivtm' | 'garantia' | 'otro';

export interface Deadline extends Synced {
  vehicleId: string;
  kind: DeadlineKind;
  title: string;
  dueDate: string; // YYYY-MM-DD
  amount: number | null;
  /** null en ITV = se calcula según la antigüedad del vehículo. */
  recurrenceMonths: number | null;
  notes?: string;
}

export interface OdometerReading extends Synced {
  vehicleId: string;
  date: string;
  km: number;
}
