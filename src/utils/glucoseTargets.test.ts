import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_TARGETS,
  TARGETS_STORAGE_KEY,
  classifyGlucose,
  loadTargets,
  normalizeTargets,
  saveTargets,
} from './glucoseTargets';

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    },
  });
});

describe('normalizeTargets', () => {
  it('usa los defaults cuando no recibe valores', () => {
    expect(normalizeTargets({})).toEqual(DEFAULT_TARGETS);
  });

  it('acota valores fuera de rango y descarta NaN', () => {
    expect(normalizeTargets({ fastingMin: 5, fastingMax: 999, afterMealMax: NaN })).toEqual({
      fastingMin: 40,
      fastingMax: 250,
      afterMealMax: 180,
    });
  });

  it('garantiza que fastingMin sea menor que fastingMax', () => {
    const result = normalizeTargets({ fastingMin: 140, fastingMax: 100 });
    expect(result.fastingMin).toBeLessThan(result.fastingMax);
  });
});

describe('loadTargets / saveTargets', () => {
  it('devuelve defaults si no hay nada guardado', () => {
    expect(loadTargets()).toEqual(DEFAULT_TARGETS);
  });

  it('devuelve defaults si el JSON está corrupto', () => {
    store.set(TARGETS_STORAGE_KEY, '{');
    expect(loadTargets()).toEqual(DEFAULT_TARGETS);
  });

  it('recupera metas guardadas y normalizadas', () => {
    saveTargets({ fastingMin: 90, fastingMax: 140, afterMealMax: 200 });
    expect(loadTargets()).toEqual({ fastingMin: 90, fastingMax: 140, afterMealMax: 200 });
  });
});

describe('classifyGlucose', () => {
  it('marca crítico por debajo de 54', () => {
    expect(classifyGlucose(53, DEFAULT_TARGETS, 'fasting')).toBe('critical-low');
  });

  it('marca bajo por debajo del mínimo configurado', () => {
    expect(classifyGlucose(79, DEFAULT_TARGETS, 'fasting')).toBe('low');
  });

  it('marca en objetivo en los límites', () => {
    expect(classifyGlucose(130, DEFAULT_TARGETS, 'fasting')).toBe('in-range');
    expect(classifyGlucose(180, DEFAULT_TARGETS, 'after-meal')).toBe('in-range');
  });

  it('usa el máximo post-comida cuando corresponde', () => {
    expect(classifyGlucose(190, DEFAULT_TARGETS, 'after-meal')).toBe('high');
    expect(classifyGlucose(190, DEFAULT_TARGETS, 'fasting')).toBe('high');
  });

  it('marca muy alto por encima de 250', () => {
    expect(classifyGlucose(251, DEFAULT_TARGETS, 'fasting')).toBe('very-high');
  });

  it('devuelve unknown para valores inválidos', () => {
    expect(classifyGlucose(NaN, DEFAULT_TARGETS, 'fasting')).toBe('unknown');
    expect(classifyGlucose(0, DEFAULT_TARGETS, 'fasting')).toBe('unknown');
    expect(classifyGlucose(Infinity, DEFAULT_TARGETS, 'fasting')).toBe('unknown');
  });
});
