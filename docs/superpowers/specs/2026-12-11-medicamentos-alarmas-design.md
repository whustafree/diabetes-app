# Medicamentos: horarios fijos y alarmas del sistema — diseño (2026-12-11)

> Decisión del usuario: «elije tu siempre». Se adopta la opción C.

## Intento

Querer registrar medicamentos con cantidad y hora, y **no olvidarlos**. Hoy la lista permite agregar varios, dosis, primera hora y frecuencia cada X horas, pero la alarma es un `setInterval` que solo funciona con la app abierta.

## Goals

- Elegir por medicamento: «cada X horas» o **horarios fijos** (p. ej. 08:00, 14:00, 20:00).
- Guardar la **cantidad** (dosis + unidad) tal como la carga el usuario.
- Alarmas que suenen **con la app cerrada** en Android.
- Mostrar en cada medicamento sus próximas tomas.
- Que el PWA siga funcionando con avisos dentro de la app cuando no hay plugin nativo.

## Non-goals

- Sugerir dosis, horarios ni cambios de tratamiento: la app solo repite lo que carga la persona.
- Modificar el modelo de sincronización con Firebase.
- Agregar registro de «tomada/omitida» (no pedido).

## Anti-goals

- Recordatorios que dejen de funcionar al cerrar la app.
- Notificaciones duplicadas al reabrir.

## Constraints

- Capacitor 8.4 → `@capacitor/local-notifications@^8.3.1`.
- Claves `diabetes-app-*` de localStorage se conservan; los campos nuevos son opcionales (datos viejos siguen válidos).
- Tests con Vitest ya configurado; `npm run build`, `npm test` y `npm run check:android` deben pasar.
- Icono de notificaciones: `/icon-192x192.png`.

## Approaches

1. **A — solo alarmas nativas**: resuelve el olvido, pero mantiene la única forma de horario («cada X horas»).
2. **B — solo pulir las actuales**: barato, pero no sirve con la app cerrada. Descartado.
3. **C — alarmas nativas + horarios fijos (elegido)**: cubre los dos pedidos. El modo intervalo se mantiene por compatibilidad.

## Decisiones

- `Medication` gana `scheduleMode?: 'interval' | 'fixed'` y `times?: string[]` (HH:mm, máx. 6); si faltan, se interpreta `interval`.
- `getUpcomingDoses(medication, count)` reemplaza la lógica de «próxima dosis» en la lista y en las alarmas; expone fechas para horarios fijos e intervalos.
- `src/utils/medicationAlarms.ts`: pide permiso, programa hasta 7 días por adelantado con IDs numéricos estables derivados del id del medicamento + timestamp, cancela las pendientes del medicamento antes de reprogramar, y usa la Notification API como fallback web.
- Se reprograma al guardar/borrar medicamentos y al volver al primer plano.
- Los IDs se derivan con un hash simple (no gustan strings en `LocalNotifications.schedule`).
- Se corrige el icono `/vite.svg` en `Medications.tsx` y `notificationScheduler.ts`.
