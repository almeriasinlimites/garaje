# Hoja de ruta

## v0.1 (hecho)
Garaje, planes de mantenimiento, intervalos dobles, predicción por ritmo de uso, historial con fotos, vencimientos (ITV/seguro/IVTM), avisos al abrir, .ics, copia JSON, CSV.

## v0.2: cuentas y sincronización (Supabase)
- Login con email (enlace mágico) o Google.
- Sincronización *local-first*: IndexedDB sigue siendo la fuente local y se envían o reciben cambios por `updated_at` (gana el último). Los borrados son lógicos (`deleted_at`).
- Fotos en Supabase Storage (bucket privado por usuario).
- Compartir un vehículo con otra persona (`vehicle_members`), por ejemplo con la familia.
- Push real con la app cerrada: Edge Function diaria + Web Push.

## v0.3
- Repostajes y consumo (l/100 km), coste por km.
- Estadísticas de gasto por año y categoría.
- Multiplicador de uso (lluvia, circuito, offroad) que acorta los intervalos.
- Informe PDF del historial para vender el vehículo.
- Leer el ticket con foto (OCR o IA) para rellenar coste y piezas.
