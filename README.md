# Garaje 🔧

App para controlar el mantenimiento de coches y motos. Se instala en el móvil (PWA), funciona sin conexión y guarda los datos en el propio dispositivo.

## Qué hace

- **Garaje**: varios vehículos (coche, moto, scooter) con foto, matrícula, bastidor y km.
- **Planes de mantenimiento de partida**: Citroën Berlingo XL (1.5 BlueHDi / 1.2 PureTech), Honda PCX 125 (2018–2020) y Macbor Montana XR5 510, además de plantillas genéricas. Todos los intervalos se pueden editar.
- **Intervalos dobles**: "cada X km **o** cada Y meses, lo que llegue antes". Cada tarea aparece como *al día*, *pronto*, *vencido* o *sin datos*.
- **Predicción**: calcula tu ritmo de km/día con las lecturas y estima en qué fecha llegarás a los km del próximo mantenimiento.
- **"Poner al día"**: al crear un vehículo indicas cuándo se hizo cada tarea por última vez, sin tener que reconstruir el historial.
- **Historial** con coste, taller o "lo hice yo", piezas y referencias, y fotos del ticket. Muestra el gasto del año y el total.
- **Vencimientos**: ITV (fecha sugerida según el RD 920/2017 y la fecha de matriculación), seguro e impuesto de circulación. Al marcarlos como renovados, el importe pasa al historial.
- **Avisos** al abrir la app y **exportación al calendario (.ics)**, con alarma 7 días antes.
- **Copia de seguridad** en JSON (incluye fotos) y **historial a CSV** para Excel.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # lógica de vencimientos, ITV y exportación
npm run build    # genera dist/ (PWA)
npm run icons    # regenera los PNG desde public/icon.svg (necesita Playwright)
```

Stack: React + TypeScript + Vite, Dexie (IndexedDB) y vite-plugin-pwa. Usa rutas con hash y `base: './'`, así que funciona en GitHub Pages o en cualquier hosting estático.

### Despliegue

El workflow `.github/workflows/deploy.yml` publica en GitHub Pages con cada push a `main`. Antes hay que activarlo en *Settings → Pages → Source: GitHub Actions*.

## Estructura

```
src/
  types.ts            modelo de datos (preparado para sincronizar: uuid, updatedAt, deletedAt)
  db.ts               IndexedDB (Dexie)
  data/templates.ts   planes de mantenimiento y modelos predefinidos
  data/repo.ts        operaciones de escritura
  lib/due.ts          cálculo de vencimientos (núcleo)
  lib/itv.ts          calendario ITV España
  lib/io.ts           copia JSON, CSV, ICS
  pages/, components/ interfaz
supabase/schema.sql   esquema propuesto para la fase de cuentas y sincronización
docs/                 análisis de mercado y hoja de ruta
```

> Los intervalos incluidos son orientativos y no sustituyen al libro de mantenimiento del fabricante.
