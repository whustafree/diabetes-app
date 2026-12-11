# Glucora — Rediseño y APK Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Renombrar diabetes-app a Glucora, agregar metas de glucosa configurables con descargo médico y generar/instalar el APK.

**Architecture:** Se mantiene React 19 + Vite 6 + Tailwind + Capacitor 8. La lógica de metas es un módulo puro con persistencia en `localStorage`; el dashboard y la pestaña de ajustes consumen ese mismo módulo. El APK se genera con el workflow de GitHub Actions ya existente.

**Tech Stack:** React 19, TypeScript 5.6, Vite 6, Vitest (nuevo, solo tests), Capacitor 8, Tailwind 3.

**Spec:** `docs/superpowers/specs/2026-12-11-glucora-redesign-design.md`

## Global Constraints

- Nombre visible: **Glucora**. paquete Android: `com.glucora.app`. Versión: 1.1.0 (`versionCode 2`).
- Unidades: mg/dL. Defaults: ayuno min 80, max 130; post-comida max 180.
- Marcadores informativos: hipoglucemia <70, crítico <54, muy alta >250.
- No renombrar las claves `diabetes-app-*` de `localStorage` (compatibilidad de datos).
- Nueva clave: `glucora-glucose-targets`.
- Todo texto de la app debe aclarar que no sustituye la consulta médica.
- `npm run build` y `npm test` deben pasar al final de cada task que los toque.

## Review Focus

- `localStorage` con JSON inválido o valores fuera de rango → `loadTargets()` devuelve defaults sin lanzar. Test en Task 2.
- Glucosa `NaN`, `0` o vacía → `classifyGlucose` no devuelve un estado engañoso. Test en Task 2.
- Metas con `min >= max` o bounds invertidos → `normalizeTargets` corrige el orden. Test en Task 2.
- Usuario con datos previos (`diabetes-app-entries`, etc.) → claves intactas y datos visibles. Verificación en Task 1.
- Sin Firebase (modo demo, APK offline) → la app abre y permite registrar. Verificación en Task 6.
- Renombrar el paquete Android cuando el celular tuviera la app vieja instalada → desinstalar antes de instalar. Task 7.

---

### Task 1: Rebrand visible a Glucora

**Files:**
- Modify: `capacitor.config.ts`, `android/app/build.gradle`, `android/app/src/main/res/values/strings.xml`, `index.html`, `vite.config.ts`, `src/utils/pdfExport.ts`, `src/utils/notificationScheduler.ts`
- Create: `README.md`

**Interfaces:**
- Produces: mismo código con nombre nuevo; claves `diabetes-app-*` sin cambios.

- [ ] **Step 1: Renombrar Android**
  En `capacitor.config.ts`: `appId: 'com.glucora.app'`, `appName: 'Glucora'`.
  En `android/app/build.gradle`: `namespace`/`applicationId` = `com.glucora.app`, `versionCode 2`, `versionName "1.1.0"`.
  En `strings.xml`: `app_name`, `title_activity_main`, `package_name`, `custom_url_scheme` acordes.

- [ ] **Step 2: Renombrar web y PWA**
  En `index.html`: `<title>Glucora — Registro de glucosa y bienestar</title>`, `apple-mobile-web-app-title` = `Glucora`, description actualizada, `favicon`/`apple-touch-icon` apuntando a `/icon-192x192.png`, y viewport sin `maximum-scale` ni `user-scalable=no`.
  En `vite.config.ts`: manifest `name: 'Glucora — Registro de glucosa y bienestar'`, `short_name: 'Glucora'`, description nueva; quitar la entrada `/vite.svg` de `icons` y de `includeAssets`.

- [ ] **Step 3: Renombrar textos generados**
  En `pdfExport.ts`: título `Glucora` y pie de página `Glucora - Página X de Y`; agregar línea de descargo: «Registro personal. No sustituye la consulta con un profesional de la salud.».
  En `notificationScheduler.ts`: cuerpo por defecto `Recordatorio de Glucora`.

- [ ] **Step 4: Escribir README**
  `README.md` con: qué es, demo sin Firebase, `npm ci && npm run dev`, build, script de APK, estructura breve, sync/opciones de Firebase, privacidad (datos en el dispositivo), descargo médico.

- [ ] **Step 5: Verificar y commitear**
  Run: `grep -RIn "Diabetes Control\|DiabetesApp\|DiabetesCtrl\|com.diabetes.app" src index.html vite.config.ts android/app/src/main/res/values/strings.xml capacitor.config.ts || true`
  Expected: solo apariciones en claves `diabetes-app-*`; ningún nombre visible.
  Run: `npm run build` → PASS.
  Commit: `git commit -am "feat: renombrar proyecto a Glucora"`

### Task 2: Módulo de metas de glucosa + tests

**Files:**
- Create: `src/utils/glucoseTargets.ts`, `src/utils/glucoseTargets.test.ts`
- Modify: `package.json`, `vite.config.ts`

**Interfaces:**
- Consumes: nada.
- Produces:
  - `interface GlucoseTargets { fastingMin: number; fastingMax: number; afterMealMax: number }`
  - `const DEFAULT_TARGETS: GlucoseTargets` = `{ fastingMin: 80, fastingMax: 130, afterMealMax: 180 }`
  - `const TARGETS_STORAGE_KEY = 'glucora-glucose-targets'`
  - `normalizeTargets(input: Partial<GlucoseTargets>): GlucoseTargets` — numérico finito, clamp fastingMin 40–120, fastingMax 90–250, afterMealMax 100–400, y asegura `fastingMin < fastingMax`.
  - `loadTargets(): GlucoseTargets` — lee localStorage, aplica normalize, fallback a DEFAULT_TARGETS si falta/JSON inválido; nunca lanza.
  - `saveTargets(targets: GlucoseTargets): void`
  - `classifyGlucose(value: number, targets: GlucoseTargets, context: 'fasting' | 'after-meal'): 'critical-low' | 'low' | 'in-range' | 'high' | 'very-high'`
    - `<54` → `critical-low`; `< fastingMin` → `low`; `<= max` → `in-range`; `<=250` → `high`; `>250` → `very-high`. `max` = `fastingMax` o `afterMealMax` según contexto.
    - Valor no finito → `in-range`? **No**: devolver `unknown` se agrega al tipo: `'unknown' | ...`; `NaN`, `Infinity` o `<=0` → `'unknown'`.

- [ ] **Step 1: Agregar Vitest**
  `npm i -D vitest@^3` (compatible con Vite 6). En `package.json`: `"test": "vitest run"`.
  En `vite.config.ts` agregar `/// <reference types="vitest/config" />` arriba y `test: { include: ['src/**/*.test.ts'] }`.

- [ ] **Step 2: Tests fallidos**
  `glucoseTargets.test.ts` con asserts:
  - `normalizeTargets({})` → DEFAULT_TARGETS.
  - `normalizeTargets({ fastingMin: 5, fastingMax: 999, afterMealMax: NaN })` → `{40, 250, 180}` tras clamp y fallback de NaN.
  - `normalizeTargets({ fastingMin: 140, fastingMax: 100 })` → `fastingMin < fastingMax`.
  - `classifyGlucose(53, DEFAULT_TARGETS, 'fasting')` → `'critical-low'`.
  - `classifyGlucose(79, DEFAULT_TARGETS, 'fasting')` → `'low'`.
  - `classifyGlucose(130, DEFAULT_TARGETS, 'fasting')` → `'in-range'`.
  - `classifyGlucose(170, DEFAULT_TARGETS, 'fasting')` → `'high'`.
  - `classifyGlucose(190, DEFAULT_TARGETS, 'after-meal')` → `'in-range'`.
  - `classifyGlucose(251, DEFAULT_TARGETS, 'fasting')` → `'very-high'`.
  - `classifyGlucose(NaN, DEFAULT_TARGETS, 'fasting')` → `'unknown'`.
  - `loadTargets()` con localStorage que devuelve `'{'` → DEFAULT_TARGETS y no lanza.

- [ ] **Step 3: Correr tests (deben fallar)**
  Run: `npm test` → FAIL (módulo no existe).

- [ ] **Step 4: Implementar y pasar tests**
  Implementar las funciones con las firmas y valores de Interfaces.
  Run: `npm test` → PASS.

- [ ] **Step 5: Commit**
  `git add src/utils/glucoseTargets.ts src/utils/glucoseTargets.test.ts package.json package-lock.json vite.config.ts && git commit -m "feat: metas de glucosa configurables con tests"`

### Task 3: Pestaña «Salud» en ajustes

**Files:**
- Modify: `src/components/SettingsPage.tsx`

**Interfaces:**
- Consumes: `loadTargets`, `saveTargets`, `normalizeTargets`, `DEFAULT_TARGETS` de Task 2.
- Produces: UI para editar `fastingMin`, `fastingMax`, `afterMealMax`; guardado local.

- [ ] **Step 1: Agregar cuarta pestaña**
  `type SettingsTab = 'account' | 'security' | 'activity' | 'health'`; agregar `{ id: 'health' as SettingsTab, label: 'Salud', icon: Droplets }` a la lista de tabs (importar `Droplets` de `lucide-react`).

- [ ] **Step 2: Renderizar formulario de metas**
  En `activeTab === 'health'`, un panel con tres `<input type="number">` (min/max ayuno, max post-comida), valores iniciales de `loadTargets()`, botón «Guardar metas» que llama `saveTargets(normalizeTargets({...}))` y muestra «Guardado»; botón «Restablecer valores» que guarda `DEFAULT_TARGETS`. Texto: «Valores por defecto: 80–130 mg/dL en ayuno y hasta 180 mg/dL tras las comidas. Ajustalos según lo que acordaste con tu médico.»

- [ ] **Step 3: Agregar descargo médico**
  Debajo del formulario: «Glucora es una herramienta de registro personal. No diagnostica ni indica tratamientos. Ante síntomas o valores inusuales, consultá a un profesional de la salud.»

- [ ] **Step 4: Verificar y commit**
  Run: `npm run build` → PASS; `npm test` → PASS.
  Commit: `git commit -am "feat: ajustes de metas de glucosa en configuración"`

### Task 4: Dashboard con estado según metas

**Files:**
- Modify: `src/components/Dashboard.tsx`

**Interfaces:**
- Consumes: `loadTargets`, `classifyGlucose` (Task 2); prop existente `onNavigate`.
- Produces: widget de glucosa con color/texto según metas y acceso a ajustes.

- [ ] **Step 1: Reemplazar umbrales fijos**
  Importar `loadTargets`, `classifyGlucose`. Reemplazar las comparaciones `liveGlucose < 70`, `<= 100`, `<= 140`, `<= 200` del widget (líneas ~185–235) por un `status = classifyGlucose(liveGlucose, targets, 'fasting')` y un mapa `status → {barColor, bgColor, textColor, animate}`. Usar `useMemo` para `targets` si ya hay hooks en el componente.

- [ ] **Step 2: Mostrar estado y acceso**
  Agregar una línea bajo el número: `Objetivo: {targets.fastingMin}–{targets.fastingMax} mg/dL · {etiqueta del status}`; etiquetas: critical-low `'Muy bajo'`, low `'Bajo'`, in-range `'En objetivo'`, high `'Alto'`, very-high `'Muy alto'`, unknown `'Sin dato'`. Agregar botón pequeño «Ajustar metas» que llame `onNavigate('settings')`.

- [ ] **Step 3: Verificar y commit**
  Run: `npm run build` → PASS. Verificar con grep que no queden `liveGlucose < 70` ni `<= 140` en el archivo.
  Commit: `git commit -am "feat: glucosa del dashboard contra metas configurables"`

### Task 5: Bundle, versión y verificación final

**Files:**
- Modify: `vite.config.ts`, `package.json`

- [ ] **Step 1: Dividir chunks grandes**
  En `build.rollupOptions.output.manualChunks`: separar `firebase`, `recharts`, `jspdf`+`html2canvas`, y `react`/`react-dom`. Run: `npm run build` → PASS, sin warning de chunk >500 kB (o reduzco el `chunkSizeWarningLimit` solo si es inevitable).

- [ ] **Step 2: Versión y build final**
  `package.json` version `1.1.0`. Run: `npm run build` y `npm test` → PASS.

- [ ] **Step 3: Commit**
  `git commit -am "chore: dividir bundle y fijar versión 1.1.0"`

### Task 6: Generar e instalar APK

**Files:**
- (ninguno; operación de CI)

- [ ] **Step 1: Subir rama y PR**
  `git checkout -b feat/glucora-rebrand`, push con token, abrir PR a `main`.

- [ ] **Step 2: Verificar CI local antes de merge**
  Run: `npm run build && npm test` → PASS.

- [ ] **Step 3: Merge y build APK**
  Mergear PR; esperar el workflow `Build Android APK` en `main` (run nuevo); bajar artifact con `curl -L` y token; extraer APK debug.

- [ ] **Step 4: Instalar en el celular**
  `adb devices` → esperar `device`. Si está instalado el paquete viejo `com.diabetes.app`, desinstalarlo. `adb install -r <apk>`; verificar `adb shell dumpsys package com.glucora.app | grep versionName` → `1.1.0`. Abrir con `am start` y confirmar que muestra Glucora.
