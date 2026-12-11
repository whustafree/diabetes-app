/**
 * Metas de glucosa configurables por la persona.
 * Valores en mg/dL. Solo información: no constituye una indicación médica.
 */

export interface GlucoseTargets {
  fastingMin: number;
  fastingMax: number;
  afterMealMax: number;
}

export type GlucoseStatus =
  | 'critical-low'
  | 'low'
  | 'in-range'
  | 'high'
  | 'very-high'
  | 'unknown';

export const DEFAULT_TARGETS: GlucoseTargets = {
  fastingMin: 80,
  fastingMax: 130,
  afterMealMax: 180,
};

export const TARGETS_STORAGE_KEY = 'glucora-glucose-targets';

function bounded(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** Normaliza, acota y ordena los valores recibidos. */
export function normalizeTargets(input: Partial<GlucoseTargets>): GlucoseTargets {
  const fastingMin = bounded(input.fastingMin, DEFAULT_TARGETS.fastingMin, 40, 120);
  const fastingMax = bounded(input.fastingMax, DEFAULT_TARGETS.fastingMax, 90, 250);
  const afterMealMax = bounded(input.afterMealMax, DEFAULT_TARGETS.afterMealMax, 100, 400);

  return {
    fastingMin: Math.min(fastingMin, fastingMax - 1),
    fastingMax,
    afterMealMax,
  };
}

/** Lee las metas guardadas; ante datos inválidos devuelve los defaults sin lanzar. */
export function loadTargets(): GlucoseTargets {
  try {
    const raw = localStorage.getItem(TARGETS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TARGETS };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_TARGETS };
    return normalizeTargets(parsed as Partial<GlucoseTargets>);
  } catch {
    return { ...DEFAULT_TARGETS };
  }
}

/** Guarda las metas ya normalizadas. Nunca lanza (modo privado / almacenamiento lleno). */
export function saveTargets(targets: GlucoseTargets): void {
  try {
    localStorage.setItem(TARGETS_STORAGE_KEY, JSON.stringify(normalizeTargets(targets)));
  } catch {
    /* almacenamiento no disponible: se mantienen los defaults en memoria */
  }
}

/**
 * Clasifica una medición contra las metas. <54 y >250 son marcadores
 * informativos, no umbrales de tratamiento.
 */
export function classifyGlucose(
  value: number,
  targets: GlucoseTargets,
  context: 'fasting' | 'after-meal',
): GlucoseStatus {
  if (!Number.isFinite(value) || value <= 0) return 'unknown';
  const t = normalizeTargets(targets);
  if (value < 54) return 'critical-low';
  if (value < t.fastingMin) return 'low';

  const max = context === 'after-meal' ? t.afterMealMax : t.fastingMax;
  if (value <= max) return 'in-range';
  if (value <= 250) return 'high';
  return 'very-high';
}
