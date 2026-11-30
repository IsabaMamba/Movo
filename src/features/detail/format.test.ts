import { describe, expect, it } from 'vitest';

import {
  avatarTint,
  dayLabel,
  detailInitials,
  durationLine,
  isFull,
  levelText,
  scaleLine,
  spotsLeft,
  whenTitle,
} from './format';

describe('when', () => {
  it('writes the day and the hours in Costa Rica time', () => {
    expect(dayLabel('2026-11-10T18:00:00-06:00')).toBe('Mar 10 nov');
    expect(whenTitle('2026-11-10T18:00:00-06:00', '2026-11-10T19:00:00-06:00')).toBe(
      'Mar 10 nov · 18:00 a 19:00',
    );
  });
  it('keeps the Costa Rica day when UTC is already the next day', () => {
    expect(whenTitle('2026-11-11T05:30:00Z', '2026-11-11T06:30:00Z')).toBe(
      'Mar 10 nov · 23:30 a 00:30',
    );
  });
  it('says the length, rounded to the minute', () => {
    expect(durationLine('2026-11-10T18:00:00-06:00', '2026-11-10T19:30:00-06:00')).toBe(
      'Dura 90 min.',
    );
    expect(durationLine('2026-11-10T18:00:00-06:00', '2026-11-10T18:59:40-06:00')).toBe(
      'Dura 60 min.',
    );
  });
});
describe('levelText', () => {
  it('prefers the difficulty band, then the skill, then all levels', () => {
    expect(levelText('Exigente', 'beginner')).toBe('Exigente');
    expect(levelText(null, 'beginner')).toBe('Principiante');
    expect(levelText(null, 'intermediate')).toBe('Intermedio');
    expect(levelText(null, 'advanced')).toBe('Avanzado');
    expect(levelText(null, 'any')).toBe('Todos los niveles');
  });
});
describe('capacity', () => {
  it('counts the places left and never below zero', () => {
    expect(spotsLeft(null, 3)).toBeNull();
    expect(spotsLeft(12, 9)).toBe(3);
    expect(spotsLeft(12, 14)).toBe(0);
  });
  it('is full at or over the cap, never without one', () => {
    expect(isFull(12, 12)).toBe(true);
    expect(isFull(12, 14)).toBe(true);
    expect(isFull(12, 11)).toBe(false);
    expect(isFull(null, 500)).toBe(false);
  });
  it('explains the bar', () => {
    expect(scaleLine(null)).toBe('Sin cupo · la barra se llena a las 25 personas');
    expect(scaleLine(12)).toBe('Cupo de 12');
  });
});
describe('avatars', () => {
  it('cycles four tints', () => {
    expect([0, 1, 2, 3, 4].map(avatarTint)).toEqual([
      '#FFC56B',
      '#FF9F45',
      '#F3E6D2',
      '#F0644F',
      '#FFC56B',
    ]);
  });
  it('takes the first letter of the first two words, as the screen always did', () => {
    expect(detailInitials('Andrea Molina')).toBe('AM');
    expect(detailInitials('Ana María de la Cruz')).toBe('AM');
    expect(detailInitials('aguita')).toBe('A');
    expect(detailInitials(' Ana')).toBe('A');
    expect(detailInitials('')).toBe('');
  });
});
