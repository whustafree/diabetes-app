# Glucora — Rediseño y APK (2026-12-11)

> Diseño aprobado por el usuario: «hace tus recomendaciones». Renombrar `diabetes-app` a **Glucora**, mejorar la experiencia de registro con metas de glucosa configurables y generar el APK.

## Intent

El usuario quiere una app propia de seguimiento de diabetes que pueda instalar y usar en su celular. La app actual funciona y compila, pero no tiene identidad (nombre genérico, íconos por defecto), no explica cómo usarla, y decide si una glucosa está "bien" con umbrales fijos (70/140) que no se pueden ajustar.

## Goals

- Nombre **Glucora** en todo lo visible: título, manifiesto PWA, PDF, notificaciones, app Android (`com.glucora.app`), README.
- Metas de glucosa configurables por la persona (ayuno y post-comida) con valores por defecto 80–130 y ≤180 mg/dL.
- El dashboard muestra el estado contra esas metas, con aviso explícito de que es una ayuda de registro, no un diagnóstico.
- Onboarding utilizable sin Firebase (modo demo ya existe).
- APK debug generado por CI e instalado en el celular del usuario.
- Build y tests pasando; README que explique instalación, modo demo, sync y privacidad.

## Non-goals

- No diagnosticar, dosificar insulina ni dar recomendaciones médicas.
- No migrar la stack (React 19 + Vite 6 + Tailwind + Capacitor 8 se mantiene).
- No cambiar las claves de `localStorage` (`diabetes-app-*`): se conservan para no perder datos de quien ya usó la app.
- No reestructurar los componentes grandes (solo se tocan los necesarios).

## Anti-goals

- Que la app parezca un dispositivo médico certificado: siempre debe aclarar que no sustituye la consulta profesional.
- Que un valor límite dispare una alarma que induzca a actuar sin criterio clínico: se muestra información, nunca indicaciones de tratamiento.

## Constraints

- Valores en **mg/dL**; la app ya usa esa unidad.
- Defaults: ayuno 80–130 mg/dL, post-comida ≤180 mg/dL; hipoglucemia <70 mg/dL y "muy alta" >250 mg/dL como marcadores informativos.
- `appId` Android: `com.glucora.app`; `versionCode` 2, `versionName` 1.1.0.
- Los storage keys existentes no se renombran.
- Sin dependencias nuevas de UI; solo Vitest como devDependency para tests de la lógica pura.
- Todo cambio debe pasar `npm run build` y `npm test`.

## Approaches

1. **Rebrand + metas configurables + limpieza (elegido).** Aprovecha la app existente; el cambio visible es grande y el riesgo bajo. Las metas viven en `localStorage` con validación y defaults; el dashboard consume la misma función pura que los tests.
2. **Solo rebrand.** Rápido, pero no mejora la utilidad real: el usuario seguiría viendo umbrales fijos.
3. **Reescritura de la app.** Descartada: la app tiene 10k líneas y funciones de sync/PDF/notificaciones que ya funcionan; reescribirla retrasa el APK sin beneficio claro.

## Decisiones del constructor

- Librería de tests: Vitest, configurado en `vite.config.ts` (ya existe Vite, sin config extra).
- La lógica de metas va en `src/utils/glucoseTargets.ts` como funciones puras + persistencia en `localStorage` bajo `glucora-glucose-targets`.
- La configuración se expone como una pestaña **Salud** en `SettingsPage` (no una pantalla nueva), con descargo médico.
- El dashboard ofrece un botón «Ajustar metas» que navega a `settings` usando el `onNavigate` que ya recibe.
- Iconos PWA existentes (`icon-192x192.png`, `icon-512x512.png`) se reutilizan; se elimina la referencia a `/vite.svg`.
- Se mantiene `maximum-scale` eliminado para permitir zoom (accesibilidad).
- APK: workflow actual de GitHub Actions; se sube rama, se mergea a `main`, se baja el artifact y se instala por `adb`.
