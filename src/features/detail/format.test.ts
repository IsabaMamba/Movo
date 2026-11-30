import { describe, expect, it } from 'vitest';

import {
  actionHint,
  actionLabel,
  actionNote,
  type ActionState,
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
  it('takes the first letter of the first two words', () => {
    expect(detailInitials('Andrea Molina')).toBe('AM');
    expect(detailInitials('Ana María de la Cruz')).toBe('AM');
    expect(detailInitials('aguita')).toBe('A');
    expect(detailInitials('')).toBe('');
  });
  it('counts a leading space as an empty first word', () => {
    expect(detailInitials(' Ana')).toBe('A');
    expect(detailInitials(' Ana María')).toBe('A');
  });
});

const BASE: ActionState = {
  signedIn: true,
  busy: false,
  going: false,
  waiting: false,
  wholeOnly: false,
  full: false,
  left: 5,
};
const state = (over: Partial<ActionState>): ActionState => ({ ...BASE, ...over });

describe('actionLabel', () => {
  it('asks to sign in first, even when busy', () => {
    expect(actionLabel(state({ signedIn: false }))).toBe('Inicia sesión para unirte');
    expect(actionLabel(state({ signedIn: false, busy: true }))).toBe('Inicia sesión para unirte');
  });
  it('says a moment while busy, even while going or waiting', () => {
    expect(actionLabel(state({ busy: true }))).toBe('Un momento…');
    expect(actionLabel(state({ busy: true, going: true }))).toBe('Un momento…');
    expect(actionLabel(state({ busy: true, waiting: true }))).toBe('Un momento…');
  });
  it('lets going win over the whole series and full', () => {
    expect(actionLabel(state({ going: true, wholeOnly: true, full: true }))).toBe('Ya no voy');
  });
  it('leaves the waitlist when waiting, even on a whole-series session', () => {
    expect(actionLabel(state({ waiting: true }))).toBe('Salir de la lista');
    expect(actionLabel(state({ waiting: true, wholeOnly: true, full: true }))).toBe(
      'Salir de la lista',
    );
  });
  it('joins the whole series before the waitlist', () => {
    expect(actionLabel(state({ wholeOnly: true, full: true }))).toBe('Unirme a toda la serie');
  });
  it('enters the waitlist when full', () => {
    expect(actionLabel(state({ full: true }))).toBe('Entrar a la lista de espera');
  });
  it('just joins otherwise', () => {
    expect(actionLabel(BASE)).toBe('Unirme');
  });
});
describe('actionHint', () => {
  it('explains a whole-series session, even when it is full', () => {
    expect(actionHint(state({ wholeOnly: true }))).toBe(
      'Esta serie se toma completa. Abre la serie para unirte a todas las fechas.',
    );
    expect(actionHint(state({ wholeOnly: true, full: true }))).toBe(
      'Esta serie se toma completa. Abre la serie para unirte a todas las fechas.',
    );
  });
  it('says what leaving costs', () => {
    expect(actionHint(state({ going: true }))).toBe(
      'Dejas la sesión y tu lugar queda libre para otra persona.',
    );
    expect(actionHint(state({ going: true, wholeOnly: true }))).toBe(
      'Dejas la sesión y tu lugar queda libre para otra persona.',
    );
    expect(actionHint(state({ waiting: true }))).toBe(
      'Sales de la lista de espera y pierdes tu puesto.',
    );
    expect(actionHint(state({ waiting: true, wholeOnly: true }))).toBe(
      'Sales de la lista de espera y pierdes tu puesto.',
    );
  });
  it('says what a full session gives', () => {
    expect(actionHint(state({ full: true }))).toBe(
      'La sesión está llena. Entras a la lista de espera y ocupas el lugar automáticamente si alguien cancela.',
    );
  });
  it('has no hint in the base state', () => {
    expect(actionHint(BASE)).toBeUndefined();
  });
  it('does not change when signed out', () => {
    expect(actionHint(state({ signedIn: false, full: true }))).toBe(
      'La sesión está llena. Entras a la lista de espera y ocupas el lugar automáticamente si alguien cancela.',
    );
  });
});
describe('actionNote', () => {
  it('reminds the cancel window when going or waiting', () => {
    expect(actionNote(state({ going: true }))).toBe('Puedes cancelar hasta la hora de salida.');
    expect(actionNote(state({ waiting: true }))).toBe('Puedes cancelar hasta la hora de salida.');
  });
  it('says the session is full', () => {
    expect(actionNote(state({ full: true, left: 0 }))).toBe(
      'Está llena: entras a la lista de espera.',
    );
  });
  it('keeps the cancel reminder when going or waiting on a full session', () => {
    expect(actionNote(state({ going: true, full: true }))).toBe(
      'Puedes cancelar hasta la hora de salida.',
    );
    expect(actionNote(state({ waiting: true, full: true, left: 0 }))).toBe(
      'Puedes cancelar hasta la hora de salida.',
    );
  });
  it('lets full win over the count, even in a state the screen cannot build', () => {
    expect(actionNote(state({ full: true, left: 3 }))).toBe(
      'Está llena: entras a la lista de espera.',
    );
  });
  it('counts the places, singular and plural', () => {
    expect(actionNote(state({ left: 3 }))).toBe('Quedan 3 lugares.');
    expect(actionNote(state({ left: 1 }))).toBe('Quedan 1 lugar.');
    // Unreachable from the screen (left 0 means full), pinned as the contract.
    expect(actionNote(state({ left: 0 }))).toBe('Quedan 0 lugares.');
  });
  it('says anyone can go without a cap', () => {
    expect(actionNote(state({ left: null }))).toBe('Sin cupo: puede ir quien quiera.');
  });
});
