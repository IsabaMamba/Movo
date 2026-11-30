/**
 * Every word the session detail screen chooses from state, as pure functions:
 * the day and hours in Costa Rica time, the length, the level, the places
 * left, the avatar letters, and what the main button and the note under it
 * say. They take plain values and return the text the person reads, so tests
 * can pin it without rendering the screen.
 */

import { UNCAPPED_REFERENCE } from '../../theme';
import type { SkillLevel } from '../../types/database';

const TZ = 'America/Costa_Rica';
const DAY = new Intl.DateTimeFormat('es-CR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: TZ,
});
const CLOCK = new Intl.DateTimeFormat('es-CR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: TZ,
});
const SKILL: Record<string, string> = {
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
};
const AVATAR_TINTS = ['#FFC56B', '#FF9F45', '#F3E6D2', '#F0644F'];
const ALL_LEVELS = 'Todos los niveles';

/** «Dom 11 oct», in Costa Rica time whatever the device's timezone. */
export function dayLabel(iso: string): string {
  const text = DAY.format(new Date(iso)).replace(/[.,]/g, '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** «Mar 10 nov · 18:00 a 19:00», in Costa Rica time. */
export function whenTitle(startsAt: string, endsAt: string): string {
  return `${dayLabel(startsAt)} · ${CLOCK.format(new Date(startsAt))} a ${CLOCK.format(new Date(endsAt))}`;
}

/** «Dura 60 min.», rounded to the minute. */
export function durationLine(startsAt: string, endsAt: string): string {
  const ms = new Date(endsAt).getTime() - new Date(startsAt).getTime();
  return `Dura ${Math.round(ms / 60000)} min.`;
}

/**
 * The difficulty band wins, then the skill, then «Todos los niveles». The
 * inner fallback cannot run for a typed SkillLevel; it is there so a value
 * the database might send outside the union reads as all levels, not blank.
 */
export function levelText(bandLabel: string | null, skill: SkillLevel): string {
  return bandLabel ?? (skill !== 'any' ? (SKILL[skill] ?? ALL_LEVELS) : ALL_LEVELS);
}

/** Places left, never below zero; null when the session has no cap. */
export function spotsLeft(max: number | null, joined: number): number | null {
  return max === null ? null : Math.max(0, max - joined);
}

/** Full at or over the cap; a session without a cap is never full. */
export function isFull(max: number | null, joined: number): boolean {
  return max !== null && joined >= max;
}

/** The line under the occupancy bar. */
export function scaleLine(max: number | null): string {
  return max === null
    ? `Sin cupo · la barra se llena a las ${UNCAPPED_REFERENCE} personas`
    : `Cupo de ${max}`;
}

/** Avatar background by position, cycling AVATAR_TINTS. */
export function avatarTint(index: number): string {
  return AVATAR_TINTS[index % AVATAR_TINTS.length] ?? '#FFC56B';
}

/**
 * First letter of the first two words: «Ana María de la Cruz» → «AM». A
 * leading space counts as an empty first word (« Ana María» → «A»).
 *
 * Deliberately not `initials()` from lib/profile, which takes the first and
 * last word («AC») and gives «·» for an empty name: using it would change
 * what this screen shows. Unify the two once the product picks one.
 */
export function detailInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/**
 * What the main button, its hint and the note under it decide from. `full`
 * and `left` are expected to come from `isFull` and `spotsLeft` on the same
 * session, so `full` means `left === 0`.
 */
export interface ActionState {
  /** Only the label reads it. */
  signedIn: boolean;
  /** A join or leave request is in flight. Only the label reads it. */
  busy: boolean;
  going: boolean;
  waiting: boolean;
  /** A series taken whole only (0053): joined from the series page. */
  wholeOnly: boolean;
  full: boolean;
  /** Places left; null when the session has no cap. Only the note reads it. */
  left: number | null;
}

/** The main button's label. The order of the checks is the precedence. */
export function actionLabel(state: ActionState): string {
  return !state.signedIn
    ? 'Inicia sesión para unirte'
    : state.busy
      ? 'Un momento…'
      : state.going
        ? 'Ya no voy'
        : state.waiting
          ? 'Salir de la lista'
          : state.wholeOnly
            ? 'Unirme a toda la serie'
            : state.full
              ? 'Entrar a la lista de espera'
              : 'Unirme';
}

/**
 * The label names the button; the hint names what the tap costs, because the
 * label does not say it and the confirmation only arrives after the tap.
 * Leaving frees a place somebody else can take, leaving the waitlist loses
 * your position, a full session hands you a waitlist position rather than a
 * spot, and a whole-series session is joined from the series page.
 *
 * The hint ignores `signedIn` and `busy`: a signed-out visitor still hears
 * what joining would mean.
 */
export function actionHint(state: ActionState): string | undefined {
  return state.wholeOnly && !state.going && !state.waiting
    ? 'Esta serie se toma completa. Abre la serie para unirte a todas las fechas.'
    : state.going
      ? 'Dejas la sesión y tu lugar queda libre para otra persona.'
      : state.waiting
        ? 'Sales de la lista de espera y pierdes tu puesto.'
        : state.full
          ? 'La sesión está llena. Entras a la lista de espera y ocupas el lugar automáticamente si alguien cancela.'
          : undefined;
}

/** The note under the bottom bar buttons. */
export function actionNote(state: ActionState): string {
  const { left } = state;
  return state.going || state.waiting
    ? 'Puedes cancelar hasta la hora de salida.'
    : state.full
      ? 'Está llena: entras a la lista de espera.'
      : left !== null
        ? `Quedan ${left} ${left === 1 ? 'lugar' : 'lugares'}.`
        : 'Sin cupo: puede ir quien quiera.';
}
