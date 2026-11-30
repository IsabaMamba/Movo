/**
 * What the session detail screen says about a session, as pure functions.
 *
 * These decisions used to live inline in SessionDetailScreen.tsx, where the
 * only way to check them was to render the screen. Here they take plain
 * values and return the text the person reads, so the day in Costa Rica time,
 * the level, the places left and the avatar letters are pinned by tests.
 */

import { UNCAPPED_REFERENCE } from '../../theme';
import type { SkillLevel } from '../../types/database';

export const TZ = 'America/Costa_Rica';
export const DAY = new Intl.DateTimeFormat('es-CR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: TZ,
});
export const CLOCK = new Intl.DateTimeFormat('es-CR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: TZ,
});
export const SKILL: Record<string, string> = {
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
};
export const AVATAR_TINTS = ['#FFC56B', '#FF9F45', '#F3E6D2', '#F0644F'];
const ALL_LEVELS = 'Todos los niveles';

/** «Dom 11 oct». */
export function dayLabel(iso: string): string {
  const text = DAY.format(new Date(iso)).replace(/[.,]/g, '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** «Mar 10 nov · 18:00 a 19:00». */
export function whenTitle(startsAt: string, endsAt: string): string {
  return `${dayLabel(startsAt)} · ${CLOCK.format(new Date(startsAt))} a ${CLOCK.format(new Date(endsAt))}`;
}

/** «Dura 60 min.», rounded to the minute. */
export function durationLine(startsAt: string, endsAt: string): string {
  const ms = new Date(endsAt).getTime() - new Date(startsAt).getTime();
  return `Dura ${Math.round(ms / 60000)} min.`;
}

/** The difficulty band wins, then the skill, then «Todos los niveles». */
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

/** Avatar background, cycling four tints. */
export function avatarTint(index: number): string {
  return AVATAR_TINTS[index % 4] ?? AVATAR_TINTS[0] ?? '#FFC56B';
}

/** Initials stand in until avatars are uploaded; there is no storage bucket yet. */
export function detailInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
