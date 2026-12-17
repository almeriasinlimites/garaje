import type { ItvCategory, TaskCategory, VehicleKind } from '../types';

export interface TemplateItem {
  name: string;
  category: TaskCategory;
  intervalKm: number | null;
  intervalMonths: number | null;
  notes?: string;
}

export interface Template {
  id: string;
  label: string;
  items: TemplateItem[];
}

const t = (
  name: string,
  category: TaskCategory,
  intervalKm: number | null,
  intervalMonths: number | null,
  notes?: string,
): TemplateItem => ({ name, category, intervalKm, intervalMonths, notes });

// IMPORTANTE: son valores de partida orientativos. Cada usuario debe ajustarlos
// con el libro de mantenimiento de su vehículo (la app lo recuerda en la UI).

const carCommon: TemplateItem[] = [
  t('Filtro de habitáculo (polen)', 'filtros', 25000, 12),
  t('Líquido de frenos', 'liquidos', null, 24, 'Higroscópico: se cambia por tiempo.'),
  t('Revisión pastillas y discos de freno', 'frenos', 20000, 12),
  t('Neumáticos: desgaste, presión y fecha', 'neumaticos', 10000, 6, 'Cambiar si dibujo < 1,6 mm (mejor < 3 mm) o con más de 5–6 años.'),
  t('Batería 12 V', 'electrico', null, 60, 'Revisar a partir del 4.º año; cambiar si arranca con dificultad.'),
  t('Escobillas limpiaparabrisas', 'chasis', null, 12),
  t('Aire acondicionado (revisión/carga)', 'otros', null, 24),
];

const scooterCommon: TemplateItem[] = [
  t('Líquido de frenos', 'liquidos', null, 24),
  t('Revisión pastillas de freno', 'frenos', 6000, 12),
  t('Neumáticos: desgaste, presión y fecha', 'neumaticos', 3000, 6),
  t('Batería', 'electrico', null, 48, 'Mantenedor si pasa semanas parada.'),
];

export const TEMPLATES: Template[] = [
  {
    id: 'psa-bluehdi',
    label: 'Diésel PSA 1.5 BlueHDi (Berlingo, Partner, Rifter, 308…)',
    items: [
      t('Aceite motor y filtro', 'motor', 20000, 12, 'Plan oficial: hasta 25.000 km/1 año. Con uso urbano o remolque, 15.000 km. Aceite PSA B71 2312 / 0W-30.'),
      t('Filtro de aire', 'filtros', 40000, 48),
      t('Filtro de gasoil', 'filtros', 60000, 48),
      t('Correa de distribución + bomba de agua', 'motor', 175000, 120, 'Verifica en tu libro: depende de versión y año.'),
      t('Correa de accesorios', 'motor', 120000, 96),
      t('Líquido refrigerante', 'liquidos', 120000, 60),
      t('AdBlue (nivel)', 'liquidos', 10000, null, 'El cuadro avisa con ~2.400 km de autonomía; repostar a tiempo evita bloqueo de arranque.'),
      ...carCommon,
    ],
  },
  {
    id: 'psa-puretech',
    label: 'Gasolina PSA 1.2 PureTech (correa en aceite)',
    items: [
      t('Aceite motor y filtro', 'motor', 15000, 12, 'Usar SOLO aceite homologado PSA B71 2290 / 2010 (0W-30 / 0W-20). Comprobar nivel cada 1.000–2.000 km.'),
      t('Correa de distribución (bañada en aceite)', 'motor', 100000, 72, 'Stellantis acortó el intervalo en 2023. Revisar estado de la correa en cada cambio de aceite.'),
      t('Bujías', 'motor', 60000, 72),
      t('Filtro de aire', 'filtros', 60000, 48),
      t('Correa de accesorios', 'motor', 100000, 72),
      t('Líquido refrigerante', 'liquidos', 120000, 60),
      ...carCommon,
    ],
  },
  {
    id: 'car-gasoline',
    label: 'Coche gasolina (genérico)',
    items: [
      t('Aceite motor y filtro', 'motor', 15000, 12),
      t('Filtro de aire', 'filtros', 30000, 24),
      t('Bujías', 'motor', 60000, 72),
      t('Correa / cadena de distribución', 'motor', 120000, 96, 'Si es cadena, solo revisar ruidos.'),
      t('Líquido refrigerante', 'liquidos', 100000, 60),
      ...carCommon,
    ],
  },
  {
    id: 'car-diesel',
    label: 'Coche diésel (genérico)',
    items: [
      t('Aceite motor y filtro', 'motor', 15000, 12),
      t('Filtro de aire', 'filtros', 30000, 24),
      t('Filtro de gasoil', 'filtros', 40000, 36),
      t('Correa de distribución + bomba de agua', 'motor', 120000, 96),
      t('Líquido refrigerante', 'liquidos', 100000, 60),
      ...carCommon,
    ],
  },
  {
    id: 'honda-pcx125',
    label: 'Honda PCX 125 (2018–2020, eSP)',
    items: [
      t('Aceite motor', 'motor', 6000, 12, '10W-30 JASO MB, ~0,8 l. Limpiar la malla del filtro en cada cambio.'),
      t('Aceite de transmisión final (grupo)', 'transmision', 12000, 24, '~0,12 l SAE 10W-30.'),
      t('Correa de transmisión (CVT)', 'transmision', 24000, 48, 'Revisar desgaste cada 12.000 km.'),
      t('Rodillos y deslizadores del variador', 'transmision', 18000, null),
      t('Zapatas y campana de embrague', 'transmision', 24000, null, 'Revisar; cambiar si patina o vibra al arrancar.'),
      t('Filtro de aire', 'filtros', 12000, 24, 'Filtro viscoso: no se limpia, se sustituye.'),
      t('Bujía', 'motor', 12000, 24),
      t('Holgura de válvulas', 'motor', 12000, null),
      t('Líquido refrigerante', 'liquidos', null, 36),
      ...scooterCommon,
    ],
  },
  {
    id: 'moto-chain',
    label: 'Moto bicilíndrica con cadena (Macbor Montana XR5 510 y similares)',
    items: [
      t('Engrase de cadena', 'transmision', 500, null, 'Y siempre después de lluvia o lavado. En offroad, más a menudo.'),
      t('Tensión y limpieza de cadena', 'transmision', 1000, null),
      t('Kit de arrastre (cadena, piñón, corona)', 'transmision', 25000, null),
      t('Aceite motor y filtro', 'motor', 6000, 12, 'Revisión inicial a los 1.000 km. Comprueba el intervalo en el libro de Macbor.'),
      t('Filtro de aire', 'filtros', 12000, 24, 'Limpiar antes si usas pistas de tierra.'),
      t('Bujías', 'motor', 12000, 24),
      t('Holgura de válvulas', 'motor', 12000, null),
      t('Aceite de horquilla', 'chasis', 20000, 24),
      t('Engrase de cables, caballete y bieletas', 'chasis', 6000, 12),
      t('Líquido refrigerante', 'liquidos', null, 24),
      t('Líquido de frenos', 'liquidos', null, 24),
      t('Revisión pastillas de freno', 'frenos', 6000, 12),
      t('Neumáticos: desgaste, presión y fecha', 'neumaticos', 3000, 6),
      t('Batería', 'electrico', null, 48, 'Mantenedor si pasa semanas parada.'),
    ],
  },
  {
    id: 'scooter',
    label: 'Scooter con variador (genérico)',
    items: [
      t('Aceite motor', 'motor', 4000, 12),
      t('Aceite de transmisión final', 'transmision', 10000, 24),
      t('Correa de transmisión (CVT)', 'transmision', 20000, 36),
      t('Rodillos del variador', 'transmision', 15000, null),
      t('Filtro de aire', 'filtros', 10000, 24),
      t('Bujía', 'motor', 10000, 24),
      ...scooterCommon,
    ],
  },
];

export const templateById = (id: string) => TEMPLATES.find((x) => x.id === id);

export interface Preset {
  id: string;
  label: string;
  kind: VehicleKind;
  make: string;
  model: string;
  engine?: string;
  itvCategory: ItvCategory;
  templateId: string;
}

export const PRESETS: Preset[] = [
  { id: 'berlingo-xl-bluehdi', label: 'Citroën Berlingo XL · 1.5 BlueHDi (diésel)', kind: 'car', make: 'Citroën', model: 'Berlingo XL', engine: '1.5 BlueHDi', itvCategory: 'M1', templateId: 'psa-bluehdi' },
  { id: 'berlingo-xl-puretech', label: 'Citroën Berlingo XL · 1.2 PureTech (gasolina)', kind: 'car', make: 'Citroën', model: 'Berlingo XL', engine: '1.2 PureTech', itvCategory: 'M1', templateId: 'psa-puretech' },
  { id: 'honda-pcx125-2018', label: 'Honda PCX 125 (2018–2020)', kind: 'scooter', make: 'Honda', model: 'PCX 125', engine: '125 cc eSP', itvCategory: 'L', templateId: 'honda-pcx125' },
  { id: 'macbor-montana-xr5-510', label: 'Macbor Montana XR5 510', kind: 'motorcycle', make: 'Macbor', model: 'Montana XR5 510', engine: 'Bicilíndrico ~500 cc', itvCategory: 'L', templateId: 'moto-chain' },
  { id: 'generic-car-gasoline', label: 'Otro coche (gasolina)', kind: 'car', make: '', model: '', itvCategory: 'M1', templateId: 'car-gasoline' },
  { id: 'generic-car-diesel', label: 'Otro coche (diésel)', kind: 'car', make: '', model: '', itvCategory: 'M1', templateId: 'car-diesel' },
  { id: 'generic-moto-chain', label: 'Otra moto con cadena', kind: 'motorcycle', make: '', model: '', itvCategory: 'L', templateId: 'moto-chain' },
  { id: 'generic-scooter', label: 'Otro scooter', kind: 'scooter', make: '', model: '', itvCategory: 'L', templateId: 'scooter' },
];

export const KIND_ICON: Record<VehicleKind, string> = { car: '🚗', motorcycle: '🏍️', scooter: '🛵' };
export const KIND_LABEL: Record<VehicleKind, string> = { car: 'Coche', motorcycle: 'Moto', scooter: 'Scooter' };

export const CATEGORY_LABEL: Record<TaskCategory, string> = {
  motor: 'Motor',
  transmision: 'Transmisión',
  frenos: 'Frenos',
  neumaticos: 'Neumáticos',
  filtros: 'Filtros',
  liquidos: 'Líquidos',
  electrico: 'Eléctrico',
  chasis: 'Chasis',
  otros: 'Otros',
};
