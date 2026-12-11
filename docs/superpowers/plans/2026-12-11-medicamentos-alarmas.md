# Medicamentos: horarios fijos y alarmas del sistema Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir horarios fijos por medicamento y alarmas que funcionen con la app cerrada.

**Architecture:** La lógica de próximas dosis es pura y testeable en `src/types/index.ts`; la UI de Medicamentos escribe los campos nuevos; un módulo de alarmas programa notificaciones nativas con Capacitor y usa la Notification API como fallback web.

**Tech Stack:** React 19, TS, Vitest, `@capacitor/local-notifications@^8.3.1`.

**Spec:** `docs/superpowers/specs/2026-12-11-medicamentos-alarmas-design.md`

## Global Constraints

- Campos nuevos opcionales; compatibilidad con datos guardados sin `scheduleMode`.
- Máximo 6 horarios fijos por medicamento; formato HH:mm.
- Sin sugerencias de dosis ni consejos médicos.
- `npm run build`, `npm test`, `npm run check:android` deben pasar.

## Review Focus

- Horarios inválidos (`''`, `25:99`) → se ignoran, nunca producen `Invalid Date`. Test en Task 1.
- Medicamento viejo sin `scheduleMode` → sigue con intervalo. Test en Task 1.
- Horarios fijos pasados → próxima dosis es la del día siguiente. Test en Task 1.
- Permiso denegado → la app sigue funcionando y no lanza. Task 3.
- Reprogramar tras borrar/editar → no quedan alarmas huérfanas. Task 3.

---

### Task 1: Modelo y próximas dosis

**Files:** `src/types/index.ts`, `src/types/medicationDoses.test.ts`

**Interfaces:**
- `Medication.scheduleMode?: 'interval' | 'fixed'`, `times?: string[]`
- `getUpcomingDoses(medication: Medication, count?: number, fromDate?: Date): Date[]`

- [ ] **Step 1: tests fallidos** con `describe('getUpcomingDoses')`:
  - intervalo: `startTime 08:00`, `frequencyHours 8`, desde 07:00 → `[08:00, 16:00, 00:00(next)]`.
  - fijos: `times ['08:00','20:00']`, desde 07:00 → `[08:00, 20:00, 08:00(next)]`.
  - fijos con valor inválido `''` → no produce `Invalid Date`.
  - sin `scheduleMode` → usa intervalo.
- [ ] **Step 2: correr `npm test` → FAIL**.
- [ ] **Step 3: implementar** `getUpcomingDoses` con `count=7`, ordenando y descartando fechas pasadas/ inválidas.
- [ ] **Step 4: `npm test` → PASS**.
- [ ] **Step 5: commit** `feat: horarios fijos y próximas dosis testeadas`.

### Task 2: UI de Medicamentos

**Files:** `src/components/Medications.tsx`

- [ ] **Step 1:** reemplazar frecuencia por selector «Cada X horas» / «Horarios fijos»; en modo fijo mostrar lista de `<input type="time">` con botones «+ Agregar horario» y «Quitar» (máx. 6), y un cuadro por horario con la cantidad guardada (`dosage`).
- [ ] **Step 2:** `handleAdd` guarda `scheduleMode` y `times` normalizados (recortar, HH:mm válido).
- [ ] **Step 3:** en cada tarjeta mostrar «Próximas tomas: 08:00 · 20:00» usando `getUpcomingDoses(med, 2)`, en vez de solo la primera.
- [ ] **Step 4:** cambiar `icon: '/vite.svg'` por `icon: '/icon-192x192.png'`.
- [ ] **Step 5:** `npm run build` → PASS; commit `feat: horarios fijos en formulario de medicamentos`.

### Task 3: Alarmas nativas

**Files:** `src/utils/medicationAlarms.ts` (crear), `src/components/Medications.tsx`, `src/main.tsx`, `package.json`

**Interfaces:**
- `export async function scheduleMedicationAlarms(medications: Medication[]): Promise<void>`
- `export async function requestMedicationAlarmPermission(): Promise<boolean>`

- [ ] **Step 1:** instalar `npm i @capacitor/local-notifications@^8.3.1`; verificar build.
- [ ] **Step 2:** implementar permiso con `LocalNotifications.checkPermissions()/requestPermissions()`; en web usar `Notification.requestPermission()`.
- [ ] **Step 3:** implementar programación: cancelar IDs previos, por cada medicación activa tomar `getUpcomingDoses(med, 28)` (7 días × 4 tomas/día), id numérico estable `hash(med.id) + timestampMinutos`, `title: '💊 ' + med.name`, `body: 'Toma ' + med.dosage`, `schedule: { at: fecha }`. En web, fallback con `setTimeout` + Notification para la próxima dosis.
- [ ] **Step 4:** invocar `scheduleMedicationAlarms(updated)` en `handleAdd`, `handleDelete`, `handleToggle` y cloud refresh; pedir permiso en el botón «Activar».
- [ ] **Step 5:** reprogramar al evento `resume`/`visibilitychange` en `main.tsx` (o en Medications al montar).
- [ ] **Step 6:** `npm run build`, `npm test` → PASS; commit `feat: alarmas nativas de medicamentos`.

### Task 4: Verificación y APK

- [ ] **Step 1:** correr `npm run check:android`, `npm test`, `npm run build` → PASS.
- [ ] **Step 2:** rama nueva desde `main`, push, PR, merge.
- [ ] **Step 3:** esperar build de APK, bajar artifact, verificar que el dex contenga `LocalNotifications` y que no haya `ClassNotFoundException`.
- [ ] **Step 4:** instalar en el celular, abrir Medicamentos, cargar un medicamento con dos horarios fijos y cantidad, verificar que se guarda y que no crashea.
