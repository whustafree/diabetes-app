import { describe, expect, it } from 'vitest';
import { getUpcomingDoses, type Medication } from './index';

function med(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'm1',
    name: 'Prueba',
    dosage: '500 mg',
    frequencyHours: 8,
    startTime: '08:00',
    enabled: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('getUpcomingDoses', () => {
  it('calcula dosis por intervalo desde la primera hora', () => {
    const from = new Date(2026, 11, 11, 7, 0, 0);
    const doses = getUpcomingDoses(med(), 3, from);
    expect(doses.map(d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`))
      .toEqual(['08:00', '16:00', '00:00']);
    expect(doses[2].getDate()).toBe(12);
  });

  it('usa horarios fijos y pasa al día siguiente', () => {
    const from = new Date(2026, 11, 11, 7, 0, 0);
    const doses = getUpcomingDoses(med({ scheduleMode: 'fixed', times: ['08:00', '20:00'] }), 3, from);
    expect(doses.map(d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`))
      .toEqual(['08:00', '20:00', '08:00']);
    expect(doses[2].getDate()).toBe(12);
  });

  it('ignora horarios inválidos', () => {
    const doses = getUpcomingDoses(med({ scheduleMode: 'fixed', times: ['', '25:99', '08:00'] }), 2, new Date(2026, 11, 11, 7));
    expect(doses).toHaveLength(2);
    expect(doses.every(d => !Number.isNaN(d.getTime()))).toBe(true);
  });

  it('trata medicamentos viejos como intervalo', () => {
    const doses = getUpcomingDoses(med(), 1, new Date(2026, 11, 11, 7));
    expect(doses[0].getHours()).toBe(8);
  });

  it('respeta el límite de dosis solicitado', () => {
    expect(getUpcomingDoses(med({ times: ['08:00'] }), 2, new Date(2026, 11, 11, 7))).toHaveLength(2);
  });
});
